/*
 * Algorytm Konecznego 3.0 — karta wyniku v3 (dashboard).
 *
 * Kontrakt: docs/v3/KONTRAKT.md, część 6. Sekcje wybrane przez Pawła 2026-12-09
 * (makiety: https://claude.ai/artifact/78DZ3RiSH8y85Ex46WQThF):
 *   1B  Werdykt i macierz wet (cywilizacje × wyznaczniki) + diagram przepływu pod przyciskiem ⓘ
 *   2B  Trójprawo: trzy filary (rodzina, własność, dziedziczenie) i spójność
 *   3B  Współmierność 5 działów quincunxa w układzie piątki, Dobro w środku
 *   4C  Pytania kluczowe po jednym, z dowodami za i przeciw
 *   5B  Odpowiedzi na 131 stwierdzeń jako mapa klikalnych kwadratów
 *
 * Moduł tylko wyświetla. Werdykt, weta i ścieżkę liczy klasyfikator v3 (konecznyModelV3.js,
 * PLAN-MIGRACJI.md PR05–PR07); odpowiedzi z cytatami daje etap LLM (PR08).
 *
 * Czysty moduł bez zależności (UMD):
 *  - content script wtyczki → globalThis.ResultCardV3
 *  - strona testowa (testy integracyjne Playwright) → window.ResultCardV3
 *  - Node (testy jednostkowe) → module.exports
 */
(function (root) {
  'use strict';

  const CIVS = ['latin', 'byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese'];
  const CIV_GEN = { latin: 'łacińskiej', byzantine: 'bizantyńskiej', turanian: 'turańskiej', jewish: 'żydowskiej', brahmin: 'bramińskiej', arab: 'arabskiej', chinese: 'chińskiej' };
  const CIV_PL = {
    latin: 'łacińska', byzantine: 'bizantyńska', turanian: 'turańska', jewish: 'żydowska',
    brahmin: 'bramińska', arab: 'arabska', chinese: 'chińska',
  };
  const CIV_SHORT = { latin: 'Łac', byzantine: 'Biz', turanian: 'Tur', jewish: 'Żyd', brahmin: 'Bram', arab: 'Arab', chinese: 'Chiń' };
  const STATUS_PL = { determined: 'określona', partial: 'częściowa', mixed: 'mieszanka', undetermined: 'nieokreślona' };

  /** Wyznaczniki w kolejności danych v3 (docs/v3/dane/stwierdzenia.json → wyznaczniki). */
  const GROUPS = [
    { prefix: 'TP', name: 'Trójprawo' },
    { prefix: 'PP', name: 'Prawo publ. i pryw.' },
    { prefix: 'QX', name: 'Pięciomian' },
    { prefix: 'ET', name: 'Etyka publiczna' },
    { prefix: 'SD', name: 'Siły duchowe' },
    { prefix: 'US', name: 'Ustrój' },
    { prefix: 'CZ', name: 'Czas' },
  ];

  /** Reguły spoza Konecznego (PLAN-MIGRACJI.md, zasady; reguly/uzupelnienia.md U-01…U-13). */
  const RULE_ORIGIN = { 'ET-19': 'poprawka Pawła', 'QX-07': 'etyka katolicka', 'SD-08': 'reguła Pawła' };

  /**
   * Trójprawo: przypisanie stwierdzeń TP do trzech praw (OCL s. 27; OWC s. 69).
   * TP-18 (jedno trójprawo) i TP-19 (trójprawo z przepisu religijnego) dotyczą całości.
   */
  const TP_PILLARS = [
    { key: 'rodzina', name: 'Rodzina', ids: ['TP-01', 'TP-02', 'TP-03', 'TP-04', 'TP-05', 'TP-06', 'TP-07', 'TP-08', 'TP-16', 'TP-17'] },
    { key: 'wlasnosc', name: 'Własność', ids: ['TP-09', 'TP-10', 'TP-11', 'TP-12'] },
    { key: 'dziedziczenie', name: 'Dziedziczenie', ids: ['TP-13', 'TP-14', 'TP-15'] },
  ];
  const TP_WHOLE = ['TP-18', 'TP-19'];

  /**
   * Quincunx: przypisanie stwierdzeń QX do pięciu działów (M7). Kolejność = układ piątki:
   * lewy górny, prawy górny, środek, lewy dolny, prawy dolny. Przypisanie to konstrukcja aplikacji.
   * QX-01, QX-03, QX-04, QX-13, QX-14 dotyczą wszystkich działów naraz.
   */
  const QX_AREAS = [
    { key: 'prawda', name: 'Prawda', ids: ['QX-10', 'QX-11'] },
    { key: 'zdrowie', name: 'Zdrowie', ids: ['QX-05', 'QX-06'] },
    { key: 'dobro', name: 'Dobro', ids: ['QX-02', 'QX-07', 'QX-15'] },
    { key: 'dobrobyt', name: 'Dobrobyt', ids: ['QX-08', 'QX-09', 'QX-16'] },
    { key: 'piekno', name: 'Piękno', ids: ['QX-12'] },
  ];
  const QX_WHOLE = ['QX-01', 'QX-03', 'QX-04', 'QX-13', 'QX-14'];

  const DIAGRAM_FILES = ['diagram-przeplywu-rys1.svg', 'diagram-przeplywu-rys2.svg'];

  const ANSWER_STYLE = {
    T: { fg: '#86efac', bg: '#14321f', cell: '#4ade80', label: 'T · prawda' },
    P: { fg: '#fcd34d', bg: '#3a2a14', cell: '#fbbf24', label: 'P · częściowo' },
    F: { fg: '#fca5a5', bg: '#3b1b24', cell: '#f87171', label: 'F · fałsz' },
    '?': { fg: 'var(--kz-muted,#a1a1aa)', bg: 'var(--kz-s2,#1d1d20)', cell: 'var(--kz-line2,#3f3f46)', label: '? · brak danych' },
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function indexStatements(statements) {
    const map = {};
    (Array.isArray(statements) ? statements : []).forEach(s => { if (s && s.id) map[s.id] = s; });
    return map;
  }

  /**
   * Odpowiedź tekstu na stwierdzenie. answers: { [id]: 'T'|'F'|'P'|'?' } albo
   * { [id]: { odp, cytat, strona, cytat_przeciw, strona_przeciw } } (format tests/fixtures/v3/partie.json).
   * Odpowiedź bez cytatu zostaje (S-01 egzekwuje etap LLM, nie karta).
   */
  function answerOf(answers, id) {
    const raw = answers && Object.prototype.hasOwnProperty.call(answers, id) ? answers[id] : undefined;
    const obj = typeof raw === 'string' ? { odp: raw } : (raw && typeof raw === 'object' ? raw : {});
    const odp = ['T', 'F', 'P', '?'].includes(obj.odp) ? obj.odp : '?';
    return {
      odp,
      cytat: obj.cytat || '',
      strona: obj.strona || '',
      cytat_przeciw: obj.cytat_przeciw || '',
      strona_przeciw: obj.strona_przeciw || '',
      uwaga: obj.uwaga || '',
    };
  }

  function prefixOf(id) { return String(id || '').split('-')[0]; }

  function brokenIds(result, civ) {
    const ids = new Set();
    const list = result && result.vetoes_by_civ && Array.isArray(result.vetoes_by_civ[civ]) ? result.vetoes_by_civ[civ] : [];
    list.forEach(v => v && ids.add(v.id));
    (result && Array.isArray(result.broken_vetoes) ? result.broken_vetoes : [])
      .forEach(v => { if (v && v.civ === civ) ids.add(v.id); });
    return ids;
  }

  /**
   * 1B. Macierz wet: wiersz = wyznacznik, kolumna = cywilizacja. Stan komórki:
   *  'broken'  — choć jedno weto tej cywilizacji w tym wyznaczniku złamane (z wyniku klasyfikatora),
   *  'unknown' — nic nie złamane, ale któreś weto ma odpowiedź „?” (S-04),
   *  'ok'      — wszystkie weta mają odpowiedź i żadne nie jest złamane,
   *  'none'    — cywilizacja nie ma weta w tym wyznaczniku.
   */
  function vetoMatrix(statements, result, answers) {
    const list = Array.isArray(statements) ? statements : [];
    return GROUPS.map(g => {
      const inGroup = list.filter(s => prefixOf(s.id) === g.prefix);
      const cells = CIVS.map(civ => {
        const vetoIds = inGroup.filter(s => s.veto && s.veto[civ]).map(s => s.id);
        const broken = brokenIds(result, civ);
        const brokenHere = vetoIds.filter(id => broken.has(id));
        let state = 'none';
        if (vetoIds.length) {
          if (brokenHere.length) state = 'broken';
          else if (vetoIds.some(id => answerOf(answers, id).odp === '?')) state = 'unknown';
          else state = 'ok';
        }
        return { civ, state, vetoIds, brokenIds: brokenHere };
      });
      return { prefix: g.prefix, name: g.name, cells };
    });
  }

  /** Cywilizacje, których kolumna macierzy zgadza się ze wszystkimi odpowiedziami (bez „?”) na danych stwierdzeniach. */
  function matchingCivs(byId, answers, ids) {
    const answered = ids.filter(id => byId[id] && answerOf(answers, id).odp !== '?');
    if (!answered.length) return { answered: 0, civs: null };
    const civs = CIVS.filter(civ => answered.every(id => {
      const v = byId[id].wartosci && byId[id].wartosci[civ];
      return v === '?' || v === answerOf(answers, id).odp;
    }));
    return { answered: answered.length, civs };
  }

  /**
   * 2B. Trójprawo: dla każdego prawa — z którymi cywilizacjami zgadzają się odpowiedzi;
   * spójność: TP-18 = F → sprzeczne; wspólna cywilizacja wszystkich praw z odpowiedziami → spójne;
   * brak wspólnej → sprzeczne; mniej niż dwa prawa z odpowiedziami → brak danych.
   */
  function trojprawo(statements, answers) {
    const byId = indexStatements(statements);
    const pillars = TP_PILLARS.map(p => {
      const m = matchingCivs(byId, answers, p.ids);
      const questions = p.ids.filter(id => byId[id]).map(id => ({ id, text: byId[id].stwierdzenie, ...answerOf(answers, id) }));
      return { key: p.key, name: p.name, answered: m.answered, civs: m.civs, questions };
    });
    const withData = pillars.filter(p => p.answered > 0);
    const tp18 = answerOf(answers, 'TP-18').odp;
    let coherence = 'no_data';
    let common = [];
    if (tp18 === 'F') {
      coherence = 'contradictory';
    } else if (withData.length >= 2) {
      common = CIVS.filter(c => withData.every(p => p.civs.includes(c)));
      coherence = common.length ? 'coherent' : 'contradictory';
    } else if (tp18 === 'T') {
      coherence = 'coherent';
    }
    const whole = TP_WHOLE.filter(id => byId[id]).map(id => ({ id, text: byId[id].stwierdzenie, ...answerOf(answers, id) }));
    return { pillars, coherence, common, withData: withData.length, whole };
  }

  /**
   * 3B. Współmierność: w każdym dziale dwa pytania Pawła (2026-12-08).
   *  metoda: 'several' — w dziale jest odpowiedź z dowodem za i przeciw (dwie metody naraz, OLH s. 50),
   *          'one' — są odpowiedzi i żadna nie ma dowodu przeciw, 'no_data' — brak odpowiedzi;
   *  uprawianie: 'cultivated' — choć jedna odpowiedź z cytatem, 'no_data' — tekst milczy
   *          (milczenie to nie zaniedbanie, S-04); zaniedbanie wykazuje dopiero QX-01 = F.
   * Sama różnica poziomów między działami nie jest karana (PD s. 163).
   */
  function quincunx(statements, answers) {
    const byId = indexStatements(statements);
    const areas = QX_AREAS.map(a => {
      const ans = a.ids.filter(id => byId[id]).map(id => ({ id, text: byId[id].stwierdzenie, ...answerOf(answers, id) }));
      const answered = ans.filter(x => x.odp !== '?');
      const contra = answered.filter(x => x.cytat_przeciw);
      return {
        key: a.key, name: a.name, ids: a.ids,
        method: answered.length ? (contra.length ? 'several' : 'one') : 'no_data',
        cultivation: answered.some(x => x.cytat) ? 'cultivated' : 'no_data',
        evidence: contra.length ? contra : answered,
      };
    });
    const whole = QX_WHOLE.filter(id => byId[id]).map(id => ({ id, text: byId[id].stwierdzenie, ...answerOf(answers, id) }));
    const qx13 = answerOf(answers, 'QX-13').odp;
    const qx01 = answerOf(answers, 'QX-01').odp;
    const commensurate = (qx13 === 'F' || areas.some(a => a.method === 'several')) ? 'no'
      : (qx13 === 'T' ? 'yes' : 'no_data');
    return { areas, whole, commensurate, neglected: qx01 === 'F' };
  }

  /**
   * 4C. Pytania kluczowe: węzły rys. 1 (result.path), potem złamane weta, niesprawdzone weta
   * i pozostałe weta kandydata z odpowiedzią. Bez powtórzeń.
   */
  function keyQuestions(statements, result, answers) {
    const byId = indexStatements(statements);
    const items = [];
    const seen = new Set();
    const brokenSet = new Set((result && result.broken_vetoes || []).map(v => v && v.id));
    function push(ids, kind, extra) {
      const list = (Array.isArray(ids) ? ids : [ids]).filter(id => byId[id]);
      if (!list.length) return;
      const key = list.join('+');
      if (seen.has(key)) return;
      list.forEach(id => seen.add(id));
      seen.add(key);
      const first = byId[list[0]];
      const a = answerOf(answers, list[0]);
      items.push({
        ids: list, kind, question: first.pytanie_do_tekstu || first.stwierdzenie, statement: first.stwierdzenie,
        answer: (extra && extra.answer) || a.odp, cytat: a.cytat, strona: a.strona,
        cytat_przeciw: a.cytat_przeciw, strona_przeciw: a.strona_przeciw,
        source: (extra && extra.source) || first.zrodlo || '', broken: list.some(id => brokenSet.has(id)),
        origin: RULE_ORIGIN[list[0]] || '',
      });
    }
    (result && Array.isArray(result.path) ? result.path : []).forEach(n => n && push(n.ids, 'node', { answer: n.answer, source: n.source }));
    (result && Array.isArray(result.broken_vetoes) ? result.broken_vetoes : []).forEach(v => v && push(v.id, 'broken'));
    (result && Array.isArray(result.unchecked_vetoes) ? result.unchecked_vetoes : []).forEach(v => v && push(v.id, 'unchecked'));
    const cand = result && result.candidate;
    if (cand) {
      (Array.isArray(statements) ? statements : [])
        .filter(s => s.veto && s.veto[cand] && answerOf(answers, s.id).odp !== '?')
        .forEach(s => push(s.id, 'veto'));
    }
    return items;
  }

  /** 5B. Mapa odpowiedzi: wiersz = wyznacznik, kwadrat = stwierdzenie. */
  function answerGrid(statements, answers) {
    const list = Array.isArray(statements) ? statements : [];
    return GROUPS.map(g => {
      const cells = list.filter(s => prefixOf(s.id) === g.prefix).map(s => ({ id: s.id, ...answerOf(answers, s.id) }));
      return { prefix: g.prefix, name: g.name, cells, answered: cells.filter(c => c.odp !== '?').length };
    });
  }

  function countAnswered(statements, answers) {
    return (Array.isArray(statements) ? statements : []).filter(s => answerOf(answers, s.id).odp !== '?').length;
  }

  // ───────────────────────────── HTML ─────────────────────────────

  const S = {
    panel: 'background:var(--kz-s1,#151517);border:1px solid var(--kz-line,#2a2a2e);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;min-width:0;',
    h: 'font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:var(--kz-muted,#a1a1aa);font-weight:700;display:flex;align-items:center;gap:8px;',
    muted: 'font-size:12px;color:var(--kz-muted,#a1a1aa);line-height:1.45;',
    chip: 'display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;',
    btn: 'min-height:36px;padding:0 14px;border-radius:8px;border:1px solid var(--kz-line2,#3f3f46);background:var(--kz-s2,#1d1d20);color:var(--kz-fg,#f4f4f5);font:inherit;font-size:13px;cursor:pointer;',
    quote: 'background:var(--kz-bg,#0b0b0c);border-radius:8px;padding:10px;font-size:13px;line-height:1.4;color:var(--kz-fg,#f4f4f5);',
  };

  function chip(odp) {
    const st = ANSWER_STYLE[odp] || ANSWER_STYLE['?'];
    return `<span class="v3-answer" data-answer="${esc(odp)}" style="${S.chip}background:${st.bg};color:${st.fg};">${esc(st.label)}</span>`;
  }

  function quoteHtml(cytat, strona) {
    if (!cytat) return '';
    return `„${esc(cytat)}”${strona ? ` <span style="color:var(--kz-muted,#a1a1aa)">(s. ${esc(strona)})</span>` : ''}`;
  }

  function verdictHtml(result) {
    const key = result && result.key;
    const status = result && result.status;
    let main;
    if (key === 'mixed') main = `<span style="${S.chip}background:#3a2a14;color:#fcd34d;font-size:14px;">Mieszanka</span>`;
    else if (key === 'undetermined' || !CIV_PL[key]) main = `<span style="${S.chip}background:var(--kz-s2,#1d1d20);color:#d4d4d8;font-size:14px;">Nieokreślone</span>`;
    else main = `<span style="${S.chip}background:var(--kz-accbg,#3a2f0c);color:var(--kz-acc3,#fde68a);font-size:14px;">${esc(CIV_PL[key])}</span>`;
    const dom = key === 'mixed' && result.dominant && CIV_PL[result.dominant]
      ? `<span data-v3-dominant="${esc(result.dominant)}" style="font-size:14px;color:var(--kz-acc3,#fde68a);font-weight:600;">z przewagą cywilizacji ${esc(CIV_GEN[result.dominant] || CIV_PL[result.dominant])}</span>` : '';
    const st = status && key !== 'mixed' && key !== 'undetermined' && CIV_PL[key] ? `<span style="font-size:12px;color:var(--kz-muted,#a1a1aa);">· ${esc(STATUS_PL[status] || status)}</span>` : '';
    const foreign = key === 'mixed' && Array.isArray(result.foreign) && result.foreign.length
      ? `<span style="font-size:12px;color:var(--kz-muted,#a1a1aa);">· obce składniki: ${result.foreign.map(c => esc(CIV_PL[c] || c)).join(', ')}</span>` : '';
    return `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">${main}${dom}${st}${foreign}</div>`;
  }

  function matrixHtml(matrix, result) {
    const cand = result && (result.candidate || (CIV_PL[result.key] ? result.key : null));
    const CELL = {
      broken: { t: '✕', bg: '#3b1b24', fg: '#fca5a5', title: 'weto złamane' },
      unknown: { t: '?', bg: 'var(--kz-s2,#1d1d20)', fg: 'var(--kz-muted,#a1a1aa)', title: 'weto bez odpowiedzi' },
      ok: { t: '✓', bg: '#14321f', fg: '#86efac', title: 'weta spełnione' },
      none: { t: '·', bg: 'var(--kz-s2,#1d1d20)', fg: '#d4d4d8', title: 'bez weta' },
    };
    const head = CIVS.map(c => `<div style="text-align:center;font-size:11px;font-weight:700;padding:4px 0;border-radius:6px;color:${c === cand ? 'var(--kz-acc3,#fde68a)' : 'var(--kz-muted,#a1a1aa)'};background:${c === cand ? 'var(--kz-accbg,#3a2f0c)' : 'transparent'};" title="${esc(CIV_PL[c])}">${esc(CIV_SHORT[c])}</div>`).join('');
    const rows = matrix.map(r => `<div style="font-size:12px;color:#d4d4d8;padding:6px 0;">${esc(r.name)}</div>` + r.cells.map(c => {
      const st = CELL[c.state];
      const ids = c.brokenIds.length ? c.brokenIds : c.vetoIds;
      return `<div class="v3-matrix-cell" data-civ="${esc(c.civ)}" data-group="${esc(r.prefix)}" data-state="${c.state}" title="${esc(`${CIV_PL[c.civ]} · ${r.name}: ${st.title}${ids.length ? ' (' + ids.join(', ') + ')' : ''}`)}" style="height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;background:${st.bg};color:${st.fg};${c.civ === cand && c.state === 'broken' ? 'outline:2px solid #fca5a5;' : ''}">${st.t}</div>`;
    }).join('')).join('');
    return `<div class="v3-matrix" style="display:grid;grid-template-columns:118px repeat(7,minmax(0,1fr));gap:4px;"><div></div>${head}${rows}</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:11px;color:var(--kz-muted,#a1a1aa);"><span><b style="color:#fca5a5">✕</b> weto złamane</span><span><b style="color:#86efac">✓</b> spełnione</span><span><b style="color:var(--kz-muted,#a1a1aa)">?</b> brak danych</span><span><b style="color:#d4d4d8">·</b> bez weta</span></div>`;
  }

  function vetoListHtml(result, byId, answers) {
    const list = result && Array.isArray(result.broken_vetoes) ? result.broken_vetoes : [];
    if (!list.length) return '';
    return `<div style="display:flex;flex-direction:column;gap:8px;">` + list.map(v => {
      const s = byId[v.id] || {};
      const a = answerOf(answers, v.id);
      const origin = RULE_ORIGIN[v.id] ? ` <span class="v3-rule-origin" style="${S.chip}background:#2a2350;color:#d8b4fe;font-size:11px;">${esc(RULE_ORIGIN[v.id])}</span>` : '';
      const quotes = [a.cytat ? `<div>za: ${quoteHtml(a.cytat, a.strona)}</div>` : '', a.cytat_przeciw ? `<div>przeciw: ${quoteHtml(a.cytat_przeciw, a.strona_przeciw)}</div>` : ''].join('');
      return `<div class="v3-veto" data-id="${esc(v.id)}" data-civ="${esc(v.civ)}" style="background:var(--kz-bg,#0b0b0c);border:1px solid #5b2a35;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;font-size:13px;line-height:1.4;">
        <div><b style="color:#fca5a5">${esc(v.id)}</b> · ${esc(CIV_PL[v.civ] || v.civ)} · odpowiedź ${esc(v.answer || a.odp)}${origin}</div>
        <div style="color:var(--kz-fg,#f4f4f5)">${esc(s.stwierdzenie || '')}</div>
        ${quotes ? `<div style="color:#d4d4d8">${quotes}</div>` : ''}
        <div style="font-size:11px;color:var(--kz-acc2,#fcd34d)">${esc(s.zrodlo || '')}</div>
      </div>`;
    }).join('') + `</div>`;
  }

  function trojprawoHtml(tp) {
    const COH = {
      coherent: { t: `spójne${tp.common.length ? ' · ' + tp.common.map(c => CIV_PL[c]).join(', ') : ''}`, fg: '#86efac' },
      contradictory: { t: 'sprzeczne: prawa wskazują różne metody', fg: '#fca5a5' },
      no_data: { t: 'za mało odpowiedzi do porównania', fg: 'var(--kz-muted,#a1a1aa)' },
    }[tp.coherence];
    const pillars = tp.pillars.map(p => {
      const civ = p.civs === null ? 'brak danych'
        : (p.civs.length === 0 ? 'żadna kolumna' : (p.civs.length >= CIVS.length ? 'każda cywilizacja' : p.civs.map(c => CIV_PL[c]).join(', ')));
      const color = p.civs && p.civs.length && p.civs.length < CIVS.length ? 'var(--kz-acc3,#fde68a)' : 'var(--kz-muted,#a1a1aa)';
      return `<div class="v3-pillar" data-pillar="${p.key}" style="background:var(--kz-bg,#0b0b0c);border:1px solid ${p.answered ? '#5c4a12' : 'var(--kz-line,#2a2a2e)'};border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;">
        <div style="font-size:12px;color:var(--kz-muted,#a1a1aa);font-weight:600;">${esc(p.name)}</div>
        <div style="font-size:14px;font-weight:700;color:${color};">${esc(civ)}</div>
        <div style="font-size:11px;color:var(--kz-muted,#a1a1aa);">odpowiedzi: ${p.answered} z ${p.questions.length}</div>
      </div>`;
    }).join('');
    const bars = tp.pillars.map(p => `<div style="height:6px;border-radius:3px;background:${p.answered ? 'var(--kz-acc,#fbbf24)' : 'var(--kz-line,#2a2a2e)'};"></div>`).join('');
    const rows = tp.pillars.flatMap(p => p.questions.map(q => ({ p, q }))).concat(tp.whole.map(q => ({ p: { name: 'Całość' }, q })))
      .map(({ p, q }) => `<div class="v3-tp-q" data-id="${esc(q.id)}" style="display:grid;grid-template-columns:86px 1fr auto;gap:8px;align-items:start;padding:6px 0;border-bottom:1px solid var(--kz-s2,#1d1d20);">
        <span style="font-size:11px;color:var(--kz-muted,#a1a1aa);">${esc(p.name)}</span>
        <span style="font-size:12px;line-height:1.35;color:var(--kz-fg,#f4f4f5);">${esc(q.text)} <span style="color:var(--kz-acc2,#fcd34d);font-size:11px;">${esc(q.id)}</span>${q.cytat ? `<br><span style="color:var(--kz-muted,#a1a1aa)">${quoteHtml(q.cytat, q.strona)}</span>` : ''}</span>
        ${chip(q.odp)}
      </div>`).join('');
    return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">${pillars}</div>
      <div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;"><span style="color:#d4d4d8;font-weight:600;">Spójność trójprawa</span><span class="v3-tp-coherence" data-coherence="${tp.coherence}" style="color:${COH.fg};font-weight:600;text-align:right;">${esc(COH.t)}</span></div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;">${bars}</div>
      <details class="v3-tp-details"><summary style="cursor:pointer;font-size:12px;color:var(--kz-acc2,#fcd34d);min-height:28px;">Pytania szczegółowe (${tp.pillars.reduce((n, p) => n + p.questions.length, 0) + tp.whole.length})</summary>${rows}</details>`;
  }

  function quincunxHtml(qx) {
    const pos = { prawda: 1, zdrowie: 3, dobro: 5, dobrobyt: 7, piekno: 9 };
    const byPos = {};
    qx.areas.forEach(a => { byPos[pos[a.key]] = a; });
    const METHOD = { several: 'kilka metod', one: 'jedna metoda', no_data: 'metoda: brak danych' };
    const CULT = { cultivated: 'uprawiany', no_data: 'brak danych' };
    let cells = '';
    for (let i = 1; i <= 9; i++) {
      const a = byPos[i];
      if (!a) { cells += '<div aria-hidden="true"></div>'; continue; }
      const several = a.method === 'several';
      const border = several ? '2px solid #f87171' : (a.cultivation === 'no_data' ? '1px dashed var(--kz-line2,#3f3f46)' : '1px solid var(--kz-line,#2a2a2e)');
      const ev = several && a.evidence[0]
        ? `<div style="font-size:11px;color:#d4d4d8;line-height:1.35;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;">${quoteHtml(a.evidence[0].cytat, a.evidence[0].strona)}<br>vs ${quoteHtml(a.evidence[0].cytat_przeciw, a.evidence[0].strona_przeciw)}</div>` : '';
      cells += `<div class="v3-area" data-area="${a.key}" data-method="${a.method}" data-cultivation="${a.cultivation}" style="min-height:84px;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:4px;justify-content:center;background:${several ? '#2a1620' : 'var(--kz-bg,#0b0b0c)'};border:${border};${a.key === 'dobro' ? 'box-shadow:0 0 0 1px #5c4a12 inset;' : ''}">
        <div style="font-size:14px;font-weight:700;color:${several ? '#fca5a5' : 'var(--kz-fg,#f4f4f5)'};">${esc(a.name)}</div>
        <div style="font-size:11px;color:#d4d4d8;">${esc(METHOD[a.method])}</div>
        <div style="font-size:11px;color:var(--kz-muted,#a1a1aa);">${esc(CULT[a.cultivation])}</div>${ev}
      </div>`;
    }
    const verdict = { yes: ['współmierne (QX-13)', '#86efac'], no: ['niewspółmierne: kilka metod naraz', '#fca5a5'], no_data: ['współmierność: brak danych', 'var(--kz-muted,#a1a1aa)'] }[qx.commensurate];
    return `<div class="v3-quincunx" data-commensurate="${qx.commensurate}" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">${cells}</div>
      <div style="font-size:12px;font-weight:600;color:${verdict[1]};">${esc(verdict[0])}${qx.neglected ? ' · któryś dział pominięty (QX-01)' : ''}</div>
      <div style="${S.muted}">Czerwona ramka: dwie metody w dziale (OLH s. 50). Przerywana: tekst o dziale milczy. Sama różnica poziomów działów nie jest karana (PD s. 163); pominięty dział czyni cywilizację „niepełną” (MET s. 4).</div>`;
  }

  function keyQuestionHtml(items, idx) {
    if (!items.length) return `<div style="${S.muted}">Brak pytań kluczowych z odpowiedzią.</div>`;
    const it = items[Math.max(0, Math.min(idx, items.length - 1))];
    const rail = items.map((q, i) => {
      const st = ANSWER_STYLE[q.answer] || ANSWER_STYLE['?'];
      const label = q.ids[0].replace('-', '');
      return `<button type="button" class="v3-kq-dot" data-idx="${i}" aria-label="${esc(q.ids.join(', '))}: ${esc(st.label)}" aria-pressed="${i === idx}" style="min-width:0;height:30px;border-radius:6px;border:none;cursor:pointer;font:inherit;font-size:9px;font-weight:700;background:${st.bg};color:${st.fg};outline:${i === idx ? '2px solid var(--kz-fg,#f4f4f5)' : (q.broken ? '2px solid #f87171' : 'none')};">${esc(label)}</button>`;
    }).join('');
    const KIND = { node: 'węzeł diagramu (rys. 1)', broken: 'weto złamane', unchecked: 'weto bez odpowiedzi', veto: 'weto kandydata' };
    const origin = it.origin ? ` <span class="v3-rule-origin" style="${S.chip}background:#2a2350;color:#d8b4fe;font-size:11px;">${esc(it.origin)}</span>` : '';
    const za = it.cytat ? `<div style="${S.quote}border:1px solid #1f4d33;"><div style="font-size:10px;color:#86efac;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">Za</div>${quoteHtml(it.cytat, it.strona)}</div>` : '';
    const przeciw = it.cytat_przeciw ? `<div style="${S.quote}border:1px solid #5b2a35;"><div style="font-size:10px;color:#fca5a5;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">Przeciw</div>${quoteHtml(it.cytat_przeciw, it.strona_przeciw)}</div>` : '';
    const prev = idx > 0 ? items[idx - 1].ids[0] : null;
    const next = idx < items.length - 1 ? items[idx + 1].ids[0] : null;
    return `<div style="display:grid;grid-template-columns:repeat(${Math.min(items.length, 14)},minmax(0,1fr));gap:4px;">${rail}</div>
      <div class="v3-kq-current" data-id="${esc(it.ids[0])}" style="display:flex;flex-direction:column;gap:6px;">
        <div style="font-size:12px;color:var(--kz-acc2,#fcd34d);font-weight:700;">${esc(it.ids.join(', '))} · ${esc(KIND[it.kind] || '')}${origin}</div>
        <div style="font-size:16px;line-height:1.35;font-weight:600;color:var(--kz-fg,#f4f4f5);">${esc(it.question)}</div>
        <div>${chip(it.answer)}</div>
      </div>
      ${za || przeciw ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">${za}${przeciw}</div>` : `<div style="${S.muted}">Brak cytatu z tekstu.</div>`}
      <div style="${S.muted}">Wzorzec: ${esc(it.statement)} <span style="color:var(--kz-acc2,#fcd34d)">${esc(it.source)}</span></div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="v3-kq-prev" ${prev ? '' : 'disabled'} style="${S.btn}${prev ? '' : 'opacity:0.4;cursor:default;'}">← ${esc(prev || '')}</button>
        <button type="button" class="v3-kq-next" ${next ? '' : 'disabled'} style="${S.btn}background:var(--kz-accdk,#a16207);border-color:var(--kz-accdk,#a16207);${next ? '' : 'opacity:0.4;cursor:default;'}">${esc(next || '')} →</button>
      </div>`;
  }

  function gridHtml(grid) {
    const rows = grid.map(r => `<div style="display:grid;grid-template-columns:150px 1fr 54px;gap:10px;align-items:center;">
        <div style="font-size:12px;color:#d4d4d8;">${esc(r.name)}</div>
        <div style="display:flex;gap:3px;flex-wrap:wrap;">${r.cells.map(c => `<button type="button" class="v3-cell" data-id="${esc(c.id)}" data-answer="${c.odp}" aria-label="${esc(c.id)}: ${esc(ANSWER_STYLE[c.odp].label)}" style="width:20px;height:20px;padding:0;border:none;border-radius:4px;cursor:pointer;background:${ANSWER_STYLE[c.odp].cell};"></button>`).join('')}</div>
        <div style="font-size:11px;color:var(--kz-muted,#a1a1aa);text-align:right;">${r.answered} / ${r.cells.length}</div>
      </div>`).join('');
    return `<div style="display:flex;flex-direction:column;gap:6px;">${rows}</div>`;
  }

  function cellDetailHtml(s, a) {
    if (!s) return `<div style="${S.muted}">Kliknij kwadrat, żeby zobaczyć stwierdzenie, odpowiedź i dowód.</div>`;
    const origin = RULE_ORIGIN[s.id] ? ` <span class="v3-rule-origin" style="${S.chip}background:#2a2350;color:#d8b4fe;font-size:11px;">${esc(RULE_ORIGIN[s.id])}</span>` : '';
    const vetoes = CIVS.filter(c => s.veto && s.veto[c]).map(c => CIV_PL[c]);
    return `<div class="v3-cell-detail-body" data-id="${esc(s.id)}" style="display:flex;flex-direction:column;gap:6px;">
      <div style="font-size:14px;line-height:1.4;color:var(--kz-fg,#f4f4f5);"><b style="color:var(--kz-acc2,#fcd34d)">${esc(s.id)}</b> ${esc(s.stwierdzenie)}${origin}</div>
      <div>${chip(a.odp)}</div>
      ${a.cytat ? `<div style="${S.quote}">za: ${quoteHtml(a.cytat, a.strona)}</div>` : `<div style="${S.muted}">Tekst o tym milczy (brak cytatu).</div>`}
      ${a.cytat_przeciw ? `<div style="${S.quote}">przeciw: ${quoteHtml(a.cytat_przeciw, a.strona_przeciw)}</div>` : ''}
      ${vetoes.length ? `<div style="${S.muted}">Weto dla: ${esc(vetoes.join(', '))}</div>` : ''}
      <div style="font-size:11px;color:var(--kz-acc2,#fcd34d);">${esc(s.zrodlo || '')}</div>
    </div>`;
  }

  function diagramUrl(file, opts) {
    if (opts && typeof opts.assetUrl === 'function') return opts.assetUrl(file);
    try {
      if (root.chrome && root.chrome.runtime && typeof root.chrome.runtime.getURL === 'function') return root.chrome.runtime.getURL('assets/' + file);
    } catch (e) { /* poza wtyczką */ }
    return 'assets/' + file;
  }

  function infoButton() {
    return `<button type="button" class="v3-diagram-btn" aria-label="Diagram przepływu (UML): jak powstaje werdykt" title="Diagram przepływu (UML)" style="width:24px;height:24px;border-radius:50%;border:1px solid var(--kz-line2,#3f3f46);background:transparent;color:#d4d4d8;font:inherit;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">i</button>`;
  }

  function diagramModalHtml(opts) {
    const imgs = DIAGRAM_FILES.map((f, i) => `<figure style="margin:0;display:flex;flex-direction:column;gap:6px;"><figcaption style="font-size:12px;color:#475569;font-weight:600;">${i === 0 ? 'Rysunek 1. Wyznaczanie kandydata' : 'Rysunek 2. Weta i przewaga w mieszance'}</figcaption><img src="${esc(diagramUrl(f, opts))}" alt="${i === 0 ? 'Diagram przepływu, rysunek 1: drzewo wyznaczania kandydata' : 'Diagram przepływu, rysunek 2: weta i przewaga w mieszance'}" style="width:100%;height:auto;display:block;border:1px solid #e2e8f0;border-radius:8px;"></figure>`).join('');
    return `<div class="v3-diagram-modal" role="dialog" aria-modal="true" aria-label="Diagram przepływu" style="position:fixed;inset:0;z-index:2147483647;background:rgba(2,6,23,0.75);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:32px 16px;">
      <div style="background:#ffffff;color:#0f172a;border-radius:12px;max-width:1100px;width:100%;padding:20px;display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><div style="font-size:16px;font-weight:700;">Diagram przepływu: od tekstu do cywilizacji i jej przewagi</div><button type="button" class="v3-diagram-close" style="${S.btn}background:#0f172a;border-color:#0f172a;">Zamknij</button></div>
        <div style="font-size:12px;color:#475569;line-height:1.45;">Kolejność pytań wg systematyki Konecznego (OWC s. 208, 219, 227–228, 234; PD s. 86–88). Źródło: docs/v3/diagram/przeplyw.md.</div>
        ${imgs}
      </div>
    </div>`;
  }

  /**
   * Rysuje kartę v3 w kontenerze.
   * @param {Element} container
   * @param {object} result   wynik KonecznyModelV3.classify (KONTRAKT §3)
   * @param {Array} statements tablica `stwierdzenia` z docs/v3/dane/stwierdzenia.json
   * @param {object} [answers] odpowiedzi tekstu z cytatami (format tests/fixtures/v3/partie.json → odpowiedzi)
   * @param {object} [opts]    { assetUrl(file) } — adres plików diagramu
   */
  function render(container, result, statements, answers, opts) {
    if (!container) return null;
    const res = result || {};
    const stmts = Array.isArray(statements) ? statements : [];
    const ans = answers || {};
    const byId = indexStatements(stmts);
    const matrix = vetoMatrix(stmts, res, ans);
    const tp = trojprawo(stmts, ans);
    const qx = quincunx(stmts, ans);
    const kq = keyQuestions(stmts, res, ans);
    const grid = answerGrid(stmts, ans);
    const answered = typeof res.answered === 'number' ? res.answered : countAnswered(stmts, ans);
    const KEYS = new Set(CIVS.concat(['mixed', 'undetermined']));
    const STATUSES = new Set(Object.keys(STATUS_PL));
    const dataKey = KEYS.has(res.key) ? res.key : 'undetermined';
    const dataStatus = STATUSES.has(res.status) ? res.status : 'undetermined';

    container.innerHTML = `
      <div data-v3-result data-key="${dataKey}" data-status="${dataStatus}" style="font-family:Inter,system-ui,sans-serif;color:var(--kz-fg,#f4f4f5);display:flex;flex-direction:column;gap:14px;">
        <div class="v3-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px;align-items:start;">
          <section class="v3-section" data-section="1B" aria-label="Werdykt i weta" style="${S.panel}">
            <div style="${S.h}">1 · Werdykt i weta ${infoButton()}</div>
            ${verdictHtml(res)}
            <div style="${S.muted}">Odpowiedzi z cytatem: ${answered} z ${stmts.length || 131}. Status to ocena jakościowa, nie liczba (PD s. 119).</div>
            ${matrixHtml(matrix, res)}
            ${vetoListHtml(res, byId, ans)}
          </section>
          <section class="v3-section" data-section="4C" aria-label="Pytania kluczowe z dowodem" style="${S.panel}">
            <div style="${S.h}">4 · Pytania kluczowe z dowodem</div>
            <div class="v3-kq">${keyQuestionHtml(kq, 0)}</div>
          </section>
          <section class="v3-section" data-section="3B" aria-label="Współmierność 5 działów" style="${S.panel}">
            <div style="${S.h}">3 · Współmierność 5 działów</div>
            ${quincunxHtml(qx)}
          </section>
          <section class="v3-section" data-section="2B" aria-label="Trójprawo" style="${S.panel}">
            <div style="${S.h}">2 · Trójprawo</div>
            ${trojprawoHtml(tp)}
          </section>
        </div>
        <section class="v3-section" data-section="5B" aria-label="Odpowiedzi na 131 stwierdzeń" style="${S.panel}">
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:baseline;">
            <div style="${S.h}">5 · Odpowiedzi na ${stmts.length || 131} stwierdzeń Macierzy</div>
            <div style="display:flex;gap:12px;font-size:11px;"><span style="color:#86efac">■ T</span><span style="color:#fcd34d">■ P</span><span style="color:#fca5a5">■ F</span><span style="color:#a1a1aa">■ ? brak danych</span></div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;align-items:start;">
            ${gridHtml(grid)}
            <div class="v3-cell-detail" aria-live="polite" style="background:var(--kz-bg,#0b0b0c);border:1px solid var(--kz-line2,#3f3f46);border-radius:10px;padding:12px;">${cellDetailHtml(null)}</div>
          </div>
        </section>
      </div>`;

    // 4C: nawigacja po pytaniach
    const kqBox = container.querySelector('.v3-kq');
    let kqIdx = 0;
    function showKq(i) {
      kqIdx = Math.max(0, Math.min(i, kq.length - 1));
      kqBox.innerHTML = keyQuestionHtml(kq, kqIdx);
    }
    if (kqBox) {
      kqBox.addEventListener('click', ev => {
        const t = ev.target.closest('button');
        if (!t || t.disabled) return;
        if (t.classList.contains('v3-kq-prev')) showKq(kqIdx - 1);
        else if (t.classList.contains('v3-kq-next')) showKq(kqIdx + 1);
        else if (t.classList.contains('v3-kq-dot')) showKq(parseInt(t.dataset.idx, 10) || 0);
      });
    }

    // 5B: klik w kwadrat → szczegóły
    const detail = container.querySelector('.v3-cell-detail');
    container.querySelectorAll('.v3-cell').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.v3-cell').forEach(b => { b.style.outline = 'none'; b.setAttribute('aria-pressed', 'false'); });
        btn.style.outline = '2px solid var(--kz-fg,#f4f4f5)';
        btn.setAttribute('aria-pressed', 'true');
        const id = btn.dataset.id;
        detail.innerHTML = cellDetailHtml(byId[id], answerOf(ans, id));
      });
    });

    // 1B: diagram UML pod ⓘ
    const info = container.querySelector('.v3-diagram-btn');
    if (info) {
      info.addEventListener('click', () => {
        const host = container.ownerDocument.createElement('div');
        host.innerHTML = diagramModalHtml(opts);
        const modal = host.firstElementChild;
        container.appendChild(modal);
        function close() { modal.remove(); info.focus(); }
        modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('.v3-diagram-close')) close(); });
        modal.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
        const closeBtn = modal.querySelector('.v3-diagram-close');
        if (closeBtn) closeBtn.focus();
      });
    }
    return container.querySelector('[data-v3-result]');
  }

  const api = {
    CIVS, CIV_PL, GROUPS, RULE_ORIGIN, TP_PILLARS, QX_AREAS, DIAGRAM_FILES,
    answerOf, vetoMatrix, trojprawo, quincunx, keyQuestions, answerGrid, countAnswered, verdictHtml, render,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ResultCardV3 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
