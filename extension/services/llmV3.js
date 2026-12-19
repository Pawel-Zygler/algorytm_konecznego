/*
 * Algorytm Konecznego 3.0 — etap LLM: pytania do tekstu (PLAN-MIGRACJI.md, PR08).
 *
 * Model odpowiada na 131 stwierdzeń (pole `pytanie_do_tekstu`) w skali T/F/P/? z dosłownym cytatem
 * i stroną, w porcjach po wyznaczniku. Potem odpowiedzi przechodzą weryfikację cytatów (S-01):
 * odpowiedź bez cytatu, którego brzmienie występuje w tekście, zamienia się na „?”.
 * Semantyka: docs/v3/reguly/uzupelnienia.md, część B.
 *
 * Czysty moduł bez sieci (UMD): service worker → globalThis.LlmV3; Node (testy) → module.exports.
 * Wywołanie modelu robi background.js (geminiClient.js).
 */
(function (root) {
  'use strict';

  let DATA = root && root.STWIERDZENIA_V3;
  if (typeof module === 'object' && module.exports && typeof require === 'function') {
    DATA = require('./stwierdzeniaV3.js');
  }
  const STATEMENTS = (DATA && DATA.stwierdzenia) || [];
  const BY_ID = Object.fromEntries(STATEMENTS.map((s) => [s.id, s]));
  const ANSWERS = ['T', 'F', 'P', '?'];

  /** Klucze schematu bez myślnika (TP-01 → TP_01), żeby nazwy pól były bezpieczne w JSON Schema. */
  const toKey = (id) => id.replace('-', '_');
  const fromKey = (k) => k.replace('_', '-');

  const SYSTEM = `Jesteś asystentem badawczym. Czytasz badany tekst i odpowiadasz na pytania o to, co TEN TEKST mówi.
Nie oceniasz cywilizacji ani ludzi; metoda prof. Feliksa Konecznego opisuje różne rodzaje metod życia zbiorowego, bez hierarchii.

Skala odpowiedzi (dotyczy wyłącznie treści badanego tekstu):
- T: tekst potwierdza cechę. Podaj dosłowny cytat z tekstu i stronę.
- F: tekst przeczy cesze albo postuluje jej przeciwieństwo. Podaj dosłowny cytat i stronę.
- P: tekst częściowo potwierdza, częściowo przeczy (zastrzeżenie, wyjątek, napięcie). Podaj cytat „za” (cytat) i cytat „przeciw” (cytat_przeciw).
- ?: tekst o tym nie mówi. Wtedy nie podawaj cytatu.

Zasady:
1. Cytat musi być DOSŁOWNY: skopiuj fragment tekstu bez zmian (najlepiej 5–25 słów). Nie parafrazuj, nie łącz zdań z różnych miejsc. Odpowiedź bez dosłownego cytatu zostanie zamieniona na „?”.
2. Nie korzystaj z wiedzy spoza tekstu (o autorze, partii, kraju). Liczy się tylko to, co jest w tekście.
3. Gdy masz wątpliwość, czy tekst o czymś mówi, wybierz „?”.
4. Deklaracje religijne to nie prawo sakralne: prawo religijne obejmuje całe życie tylko wtedy, gdy tekst każe wywodzić z przepisu religijnego wszystkie kategorie prawa (rodzinę, własność, sądy, gospodarkę, państwo).
5. Kościół a władza: niezależność Kościoła (władza nie mianuje hierarchów, Kościół może ją krytykować) to co innego niż „rozdział” rozumiany jako zakaz wpływu etyki na władzę; samo odłączenie (konkordat, fundusze) niczego nie rozstrzyga.
6. Strona: numer strony dokumentu, z której pochodzi cytat; gdy tekst nie ma stron, wpisz „—”.`;

  function groups() {
    const out = [];
    for (const s of STATEMENTS) {
      let g = out.find((x) => x.name === s.wyznacznik);
      if (!g) out.push((g = { name: s.wyznacznik, prefix: s.id.split('-')[0], items: [] }));
      g.items.push(s);
    }
    return out;
  }

  function schemaFor(items) {
    const answer = {
      type: 'OBJECT',
      properties: {
        odp: { type: 'STRING', enum: ANSWERS },
        cytat: { type: 'STRING' },
        strona: { type: 'STRING' },
        cytat_przeciw: { type: 'STRING' },
        strona_przeciw: { type: 'STRING' },
      },
      required: ['odp'],
    };
    const properties = {};
    for (const s of items) properties[toKey(s.id)] = answer;
    return { type: 'OBJECT', properties, required: items.map((s) => toKey(s.id)) };
  }

  function questionList(items) {
    return items.map((s) => `${toKey(s.id)}: ${s.pytanie_do_tekstu}`).join('\n');
  }

  /**
   * Tekst NA POCZĄTKU zapytania, pytania wyznacznika za nim (Paweł 2026-12-19): wszystkie zapytania zaczynają się
   * tym samym tekstem, więc Gemini bierze go z pamięci podręcznej (implicit caching) zamiast liczyć od nowa.
   * PDF jest już na początku (część pliku przed promptem w geminiClient).
   */
  function withText(text, isPdf, head) {
    return isPdf ? head : `=== TEKST DO ANALIZY ===
${text || ''}
=== KONIEC TEKSTU ===

${head}`;
  }

  /** Zadania dla geminiClient.runTasksWithConcurrency: po jednym na wyznacznik (7 zadań). */
  function buildTasks(text, isPdf) {
    return groups().map((g) => {
      const head = `Wyznacznik: ${g.name}. Odpowiedz na każde pytanie o ${isPdf ? 'załączony dokument PDF' : 'powyższy tekst'} (klucz pytania → obiekt odpowiedzi).

Pytania:
${questionList(g.items)}`;
      return {
        indexId: `v3:${g.prefix}`,
        systemInstruction: SYSTEM,
        prompt: withText(text, isPdf, head),
        responseSchema: schemaFor(g.items),
      };
    });
  }

  /** Dopytanie o przewagę sił, gdy SD-01 = P, a SD-02 = „?” (S-08). */
  function buildFollowUpTask(text, isPdf, id) {
    const s = BY_ID[id];
    const head = `Tekst opisuje siły duchowe i fizyczne jako przemieszane. Rozstrzygnij, które przeważają. Odpowiedz na jedno pytanie o ${isPdf ? 'załączony dokument PDF' : 'powyższy tekst'}.

Pytanie:
${toKey(s.id)}: ${s.pytanie_do_tekstu}`;
    return {
      indexId: `v3:${id}`,
      systemInstruction: SYSTEM,
      prompt: withText(text, isPdf, head),
      responseSchema: schemaFor([s]),
    };
  }

  /** Normalizacja do porównania cytatu z tekstem: wielkość liter, cudzysłowy, myślniki, białe znaki, dzielenie wyrazów. */
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/­/g, '')
      .replace(/-\s*\n\s*/g, '')
      .replace(/[„”“"«»‟]/g, '"')
      .replace(/[‘’‚‛`´]/g, "'")
      .replace(/[‐‑‒–—―]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** S-01: czy cytat występuje w tekście. Wielokropek dzieli cytat na fragmenty; każdy musi wystąpić. */
  function quoteInText(quote, text) {
    const q = norm(quote).replace(/^["'\s]+|["'\s]+$/g, '');
    if (q.length < 3) return false;
    const t = norm(text);
    const parts = q.split(/\s*(?:…|\.\.\.|\[\.\.\.\]|\[…\]|\(…\))\s*/).map((p) => p.trim()).filter(Boolean);
    if (!parts.length) return false;
    return parts.every((p) => p.length >= 3 && t.includes(p));
  }

  /**
   * Odpowiedzi modelu → odpowiedzi tekstu po weryfikacji (format tests/fixtures/v3/partie.json → odpowiedzi).
   * Przy PDF tekstu nie ma w przeglądarce, więc cytatów nie da się sprawdzić: zostają z `zweryfikowany: false`.
   * Zwraca { answers: {id: {...}}, plain: {id: 'T'|…}, downgraded: [{id, odp, powod}] }.
   */
  function verify(raw, text, opts) {
    const isPdf = Boolean(opts && opts.isPdf);
    const answers = {};
    const plain = {};
    const downgraded = [];
    for (const [k, v] of Object.entries(raw || {})) {
      const id = fromKey(k);
      if (!BY_ID[id] || !v || typeof v !== 'object') continue;
      let odp = ANSWERS.includes(v.odp) ? v.odp : '?';
      const rec = { odp };
      if (odp !== '?') {
        const pro = (v.cytat || '').trim();
        const con = (v.cytat_przeciw || '').trim();
        const okPro = pro && (isPdf || quoteInText(pro, text));
        const okCon = con && (isPdf || quoteInText(con, text));
        let reason = null;
        if (odp === 'P') {
          if (!okPro || !okCon) reason = !pro || !con ? 'P bez cytatu po obu stronach' : 'cytatu nie ma w tekście';
        } else if (!okPro) {
          reason = pro ? 'cytatu nie ma w tekście' : 'brak cytatu';
        }
        if (reason) {
          downgraded.push({ id, odp, powod: reason, cytat: pro || undefined });
          odp = '?';
          rec.odp = '?';
        } else {
          rec.cytat = pro;
          rec.strona = (v.strona || '—').trim() || '—';
          if (odp === 'P') {
            rec.cytat_przeciw = con;
            rec.strona_przeciw = (v.strona_przeciw || '—').trim() || '—';
          }
          rec.zweryfikowany = !isPdf;
        }
      }
      answers[id] = rec;
      plain[id] = odp;
    }
    return { answers, plain, downgraded };
  }

  // ── Źródła per dział (Paweł 2026-12-19, makieta G) ──
  // Jedno zapytanie = jeden dział: najpierw ta strona (ŹRÓDŁO 0), potem źródła dodane do działu, na końcu pytania.
  // Ta strona jest zawsze na początku i wygląda tak samo w zapytaniu każdego działu, więc Gemini bierze ją
  // z pamięci podręcznej (implicit caching); źródła działu i pytania idą po niej.

  /** Prefiksy działów w kolejności z macierzy (TP, PP, QX, ET, SD, US, CZ). */
  function sectionPrefixes() {
    return groups().map((g) => g.prefix);
  }

  /** Nagłówek bloku tekstu źródła n (0 = ta strona). */
  function sourceOpen(n, label, kind) {
    const what = n === 0 ? 'TA STRONA' : String(label || `źródło ${n}`);
    return `=== ŹRÓDŁO ${n}: ${what}${kind === 'pdf' ? ' (dokument PDF poniżej)' : ''} ===`;
  }

  function sourceTextBlock(n, label, text) {
    return `${sourceOpen(n, label, 'text')}
${text || ''}
=== KONIEC ŹRÓDŁA ${n} ===`;
  }

  /**
   * Pytania jednego działu do kilku źródeł. labels[0] = ta strona, labels[1..] = źródła dodane do działu.
   * Gdy źródło jest jedno (sama strona), pytania są takie jak w buildTasks, tylko bez pola „zrodlo”.
   */
  function sectionHead(prefix, labels, id = null) {
    const g = groups().find((x) => x.prefix === prefix);
    if (!g) throw new Error(`Nieznany dział: ${prefix}`);
    const items = id ? [BY_ID[id]] : g.items;
    const many = labels.length > 1;
    const legend = many
      ? `Źródła powyżej: ${labels.map((l, i) => `${i} = ${i === 0 ? 'ta strona' : l}`).join('; ')}. W polu „zrodlo” podaj numer źródła, z którego pochodzi cytat (0, 1, 2…). Cytat musi pochodzić z jednego źródła. „Tekst” w pytaniach oznacza te źródła razem.

`
      : '';
    const intro = id
      ? `Tekst opisuje siły duchowe i fizyczne jako przemieszane. Rozstrzygnij, które przeważają. Odpowiedz na jedno pytanie o ${many ? 'powyższe źródła' : 'powyższy tekst'}.`
      : `Wyznacznik: ${g.name}. Odpowiedz na każde pytanie o ${many ? 'powyższe źródła' : 'powyższy tekst'} (klucz pytania → obiekt odpowiedzi).`;
    return `${legend}${intro}

${id ? 'Pytanie' : 'Pytania'}:
${questionList(items)}`;
  }

  function sectionSchema(prefix, labels, id = null) {
    const g = groups().find((x) => x.prefix === prefix);
    const schema = schemaFor(id ? [BY_ID[id]] : g.items);
    if (labels.length > 1) {
      for (const k of Object.keys(schema.properties)) {
        schema.properties[k] = { ...schema.properties[k], properties: { ...schema.properties[k].properties, zrodlo: { type: 'INTEGER' } } };
      }
    }
    return schema;
  }

  /**
   * S-01 dla działu z kilkoma źródłami. sources[i] = { label, text } (text = null dla PDF, którego nie da się sprawdzić).
   * Cytat znaleziony w tekście któregoś źródła = sprawdzony i przypisany do tego źródła. Cytat spoza tekstów:
   * jeśli jest źródło PDF, zostaje niesprawdzony (zweryfikowany: false, źródło wg modelu), inaczej „?”.
   */
  function verifySection(raw, sources) {
    const texts = sources.map((s) => (typeof s.text === 'string' ? s.text : null));
    const hasPdf = texts.some((x) => x === null);
    const joined = texts.filter((x) => x !== null).join('\n\n');
    const allPdf = texts.every((x) => x === null);
    const answers = {};
    const plain = {};
    const downgraded = [];
    const found = (q) => Boolean(q) && texts.some((x) => x !== null && quoteInText(q, x));
    for (const [k, v] of Object.entries(raw || {})) {
      const id = fromKey(k);
      if (!BY_ID[id] || !v || typeof v !== 'object') continue;
      let odp = ANSWERS.includes(v.odp) ? v.odp : '?';
      const rec = { odp };
      if (odp !== '?') {
        const pro = (v.cytat || '').trim();
        const con = (v.cytat_przeciw || '').trim();
        const inPro = found(pro);
        const inCon = found(con);
        const okPro = Boolean(pro) && (allPdf || inPro || hasPdf);
        const okCon = Boolean(con) && (allPdf || inCon || hasPdf);
        let reason = null;
        if (odp === 'P') {
          if (!okPro || !okCon) reason = !pro || !con ? 'P bez cytatu po obu stronach' : 'cytatu nie ma w tekście';
        } else if (!okPro) {
          reason = pro ? 'cytatu nie ma w tekście' : 'brak cytatu';
        }
        if (reason) {
          downgraded.push({ id, odp, powod: reason, cytat: pro || undefined });
          odp = '?';
          rec.odp = '?';
        } else {
          rec.cytat = pro;
          rec.strona = (v.strona || '—').trim() || '—';
          if (odp === 'P') {
            rec.cytat_przeciw = con;
            rec.strona_przeciw = (v.strona_przeciw || '—').trim() || '—';
          }
          rec.zweryfikowany = inPro && (odp !== 'P' || inCon);
          // źródło: to, w którego tekście jest cytat; przy PDF numer od modelu
          let n = texts.findIndex((x) => x !== null && quoteInText(pro, x));
          if (n < 0) {
            const m = Number(v.zrodlo);
            n = Number.isInteger(m) && m >= 0 && m < sources.length && texts[m] === null ? m : texts.findIndex((x) => x === null);
          }
          rec.zrodlo = n <= 0 ? 'ta strona' : String(sources[n].label || `źródło ${n}`);
        }
      }
      answers[id] = rec;
      plain[id] = odp;
    }
    return { answers, plain, downgraded, joinedChars: joined.length, hasPdf };
  }

  const api = {
    buildTasks, buildFollowUpTask, verify, quoteInText, norm, toKey, fromKey, SYSTEM,
    sectionPrefixes, sourceOpen, sourceTextBlock, sectionHead, sectionSchema, verifySection,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LlmV3 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
