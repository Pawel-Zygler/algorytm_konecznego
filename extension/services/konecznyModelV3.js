/*
 * Algorytm Konecznego 3.0 — klasyfikator.
 *
 * Kontrakt: docs/v3/KONTRAKT.md (wejście, wyjście, niezmienniki).
 * Logika: docs/v3/diagram/przeplyw.md (rys. 1 kandydat, rys. 2 weta i przewaga),
 *         docs/v3/reguly/uzupelnienia.md część B (semantyka T/F/P/?, S-01…S-13).
 * Dane: docs/v3/dane/stwierdzenia.json → extension/services/stwierdzeniaV3.js (generowany).
 *
 * Czysty moduł bez zależności od przeglądarki (UMD):
 *  - content script / service worker → globalThis.KonecznyModelV3 (wymaga wcześniej stwierdzeniaV3.js)
 *  - Node (testy jednostkowe) → module.exports
 *
 * Liczby (zgodność kolumn, S-06) to miara aplikacji, nie Konecznego (M10; PD s. 119).
 */
(function (root) {
  'use strict';

  let DATA = root && root.STWIERDZENIA_V3;
  if (typeof module === 'object' && module.exports && typeof require === 'function') {
    DATA = require('./stwierdzeniaV3.js');
  }

  const CIVS = ['latin', 'byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese'];
  const ANSWERS = new Set(['T', 'F', 'P', '?']);
  const NUM = { T: 1, P: 0.5, F: 0 };
  const MIN_COMPARISONS = 6; // S-05, S-06

  const STATEMENTS = (DATA && DATA.stwierdzenia) || [];
  const BY_ID = Object.fromEntries(STATEMENTS.map((s) => [s.id, s]));
  const VERSION = (DATA && DATA.wersja) || '3.0.0';

  class V3Error extends Error {
    constructor(code, message) {
      super(`${code}: ${message}`);
      this.code = code;
    }
  }

  /** Wejście: brakujący klucz = '?'; nieznany klucz albo wartość = wyjątek (KONTRAKT §2). */
  function normalize(answers) {
    const out = {};
    for (const s of STATEMENTS) out[s.id] = '?';
    for (const [id, val] of Object.entries(answers || {})) {
      if (!BY_ID[id]) throw new V3Error('nieznane_stwierdzenie', `nieznane id „${id}”`);
      if (!ANSWERS.has(val)) throw new V3Error('nieznana_odpowiedz', `„${id}” = „${val}”, dozwolone T/F/P/?`);
      out[id] = val;
    }
    return out;
  }

  /** S-08: siły duchowe, fizyczne albo mieszane ze wskazaną przewagą. */
  function forcesOf(a) {
    const sd01 = a['SD-01'];
    if (sd01 === 'T') return 'spiritual';
    if (sd01 === 'F') return 'physical';
    if (sd01 === 'P') {
      if (a['SD-02'] === 'F') return 'mixed_spiritual';
      if (a['SD-02'] === 'T' || a['SD-02'] === 'P') return 'mixed_physical';
      throw new V3Error('brak_przewagi_sil', 'SD-01 = P wymaga odpowiedzi na SD-02 (S-08); etap LLM musi dopytać');
    }
    return null;
  }

  /** S-02, S-03, S-04, S-08: czy odpowiedź łamie weto danej cywilizacji. */
  function breaksVeto(id, civ, kind, answer, forces) {
    if (answer === '?') return false; // S-04
    if (id === 'SD-17') return answer === 'F'; // S-03
    if (id === 'SD-01' && answer === 'P') {
      // S-08: siły mieszane same nie są wetem; przewaga decyduje, czyje weto łamią
      if (kind === 'brak→wyklucza') return forces === 'mixed_physical';
      return forces === 'mixed_spiritual';
    }
    return kind === 'brak→wyklucza' ? answer === 'F' || answer === 'P' : answer === 'T' || answer === 'P';
  }

  function vetoesOf(civ) {
    return STATEMENTS.filter((s) => s.veto[civ]).map((s) => ({ id: s.id, kind: s.veto[civ] }));
  }

  function brokenFor(civ, a, forces) {
    return vetoesOf(civ)
      .filter((v) => breaksVeto(v.id, civ, v.kind, a[v.id], forces))
      .map((v) => ({ id: v.id, kind: v.kind, answer: a[v.id] }));
  }

  /** S-06: zgodność odpowiedzi tekstu z kolumną cywilizacji, tylko pary bez „?”. */
  function similarity(a, civ, filter) {
    let sum = 0;
    let n = 0;
    for (const s of STATEMENTS) {
      if (filter && !filter(s)) continue;
      const x = a[s.id];
      const y = s.wartosci[civ];
      if (x === '?' || y === '?' || y == null) continue;
      sum += 1 - Math.abs(NUM[x] - NUM[y]);
      n++;
    }
    return { score: n ? sum / n : 0, n };
  }

  /** Jedyna cywilizacja z najwyższą zgodnością wśród `civs` (albo lista remisujących). */
  function best(a, civs, filter, minN) {
    const scored = civs.map((c) => ({ civ: c, ...similarity(a, c, filter) })).filter((x) => x.n >= (minN || 1));
    if (!scored.length) return { civ: null, tied: civs.slice() };
    const top = Math.max(...scored.map((x) => x.score));
    const tied = scored.filter((x) => Math.abs(x.score - top) < 1e-9).map((x) => x.civ);
    return { civ: tied.length === 1 ? tied[0] : null, tied, scores: scored };
  }

  // Wartość węzła z kilkoma stwierdzeniami.
  const any = (a, ids) => {
    const v = ids.map((i) => a[i]);
    if (v.includes('T')) return 'T';
    if (v.includes('P')) return 'P';
    if (v.every((x) => x === 'F')) return 'F';
    if (v.includes('F') && v.every((x) => x === 'F' || x === '?')) return 'F';
    return '?';
  };
  const all = (a, ids) => {
    const v = ids.map((i) => a[i]);
    if (v.every((x) => x === 'T')) return 'T';
    if (v.includes('F')) return 'F';
    if (v.includes('?')) return '?';
    return 'P';
  };
  const yes = (x) => x === 'T' || x === 'P';

  /**
   * Rys. 1: kandydat. Zwraca { candidate, mixture, foreign, path, fallback }.
   * mixture: null | 'quincunx' | 'turanian_background' | 'turanian_component' | 'no_monism'.
   */
  function figure1(a, forces) {
    const path = [];
    const step = (node, ids, answer, source, label) => path.push({ node, ids, answer, source, label });
    const done = (candidate, extra) => ({ candidate, mixture: null, foreign: [], path, fallback: false, ...extra });
    const undecided = () => {
      // S-06: węzeł z „?” nie rozstrzyga → zgodność kolumn macierzy
      const b = best(a, CIVS, null, MIN_COMPARISONS);
      step('S-06', [], b.civ ? 'T' : '?', 'uzupelnienia.md S-06 (miara aplikacji, PD s. 119)',
        b.civ ? `Kandydat z największej zgodności z kolumną macierzy` : 'Remis albo mniej niż 6 porównań');
      return { candidate: b.civ, mixture: null, foreign: [], path, fallback: true };
    };

    const qx13 = a['QX-13'];
    step('Q1', ['QX-13'], qx13, 'OLH s. 8, 50; PD s. 184, 186, 259; OCL s. 141–142', 'Jedna metoda we wszystkich działach quincunxa?');
    if (qx13 === 'F' || qx13 === 'P') return { candidate: null, mixture: 'quincunx', foreign: [], path, fallback: false };

    const sacral = any(a, ['SD-11', 'PP-08']);
    step('Q2', ['SD-11', 'PP-08'], sacral, 'OWC s. 179, 208–209, 219, 234; CZ s. 67–68', 'Prawo religijne obejmuje całe życie?');
    if (sacral === 'T') {
      // ustroj R0.2: kasty to autonomia kast (PP-18) albo kastowość społeczeństwa (US-18)
      const caste = any(a, ['PP-18', 'US-18']);
      step('Q2a', ['PP-18', 'US-18'], caste, 'OWC s. 220, 224, 239; ustroj.md R0.2', 'Kasty?');
      if (caste === 'T') return done('brahmin');
      if (caste === 'F' || caste === 'P') return done('jewish');
      return undecided();
    }
    if (a['SD-12'] === 'T') {
      // ustroj R0.3: pierwszy węzeł trójwartościowy, półsakralna (prawo publiczne z Koranu) → arabska
      step('Q2b', ['SD-12'], 'T', 'OWC s. 194–195, 208; S-11; ustroj.md R0.3', 'Półsakralna: prawo z Koranu?');
      return done('arab');
    }
    if (sacral === '?') return undecided();

    const sd01 = a['SD-01'];
    step('Q3', ['SD-01', 'SD-02'], sd01, 'OWC s. 227–228, 237; S-08', 'Siły duchowe wyemancypowane i nadrzędne?');
    if (forces === 'spiritual' || forces === 'mixed_spiritual') return done('latin');
    if (sd01 === '?') return undecided();

    const pp03 = a['PP-03'];
    step('Q4', ['PP-03'], pp03, 'PD s. 86–88, 95; NOZ s. 135', 'Państwo pochłania prawo prywatne aż po rodzinę?');
    if (pp03 === '?') return undecided();
    if (yes(pp03)) {
      const camp = all(a, ['US-01', 'US-04']);
      step('Q4a', ['US-01', 'US-04'], camp, 'RMP s. 13; ustroj.md R7.6b', 'Obóz i władca-właściciel?');
      if (camp === 'T') return { candidate: null, mixture: 'turanian_background', foreign: ['turanian'], path, fallback: false };
      if (camp === '?') return undecided();
      // ustroj R7.6a: władca-właściciel bez obozu (US-04 = T, US-01 = F) → turańska składnikiem mieszanki
      if (a['US-04'] === 'T' && a['US-01'] === 'F') return { candidate: 'byzantine', mixture: 'turanian_component', foreign: ['turanian'], path, fallback: false };
      return done('byzantine');
    }

    const pp02 = a['PP-02'];
    step('Q5', ['PP-02'], pp02, 'OLH s. 43; OCL s. 182–183; ustroj.md R7.7', 'Prawo publiczne = prywatne prawo władcy?');
    if (!yes(pp02)) return { candidate: null, mixture: 'no_monism', foreign: [], path, fallback: false };

    const camp = all(a, ['PP-17', 'PP-04']);
    step('Q6', ['PP-17', 'PP-04'], camp, 'OWC s. 220, 225, 237; prawo.md R-24', 'Ustrój obozowy, wódz jedynym źródłem prawa?');
    if (camp === 'T') return done('turanian');
    if (camp === '?') return undecided();

    const chin = all(a, ['SD-13', 'TP-04']);
    step('Q7', ['SD-13', 'TP-04'], chin, 'OLH s. 25–27; OWC s. 82–83, 221', 'Areligijna, cesarz arcypatriarchą, półpoligamia?');
    if (chin === 'T') return done('chinese');
    if (chin === '?') return undecided();

    const koran = any(a, ['PP-19', 'TP-03']);
    step('Q8', ['PP-19', 'TP-03'], koran, 'OWC s. 194–195, 225; OCL s. 48–49', 'Prawo z Koranu szkoły lub poligamia?');
    if (koran === 'T') return done('arab');
    if (koran === '?') return undecided();
    return done(null);
  }

  /** Rys. 2, kroki 1–5: przewaga w mieszance. Zwraca { civ, step }. */
  function dominance(a, candidate) {
    const steps = [
      { step: 1, label: 'Czyje prawo prywatne (trójprawo) faktycznie obowiązuje (PD s. 221–222)', f: (s) => s.id.startsWith('TP-') },
      { step: 2, label: 'Praktyka przed deklaracją: mianowanie duchownych, reakcja na krytykę władzy (OWC s. 222–223)', f: (s) => s.id === 'SD-04' || s.id === 'SD-08' },
      { step: 3, label: 'Która etyka rządzi życiem publicznym (PPL s. 50–51)', f: (s) => s.id.startsWith('ET-') },
      { step: 4, label: 'Kolejność: sakralność > siły > ustrój > czas (OWC s. 219, 234)', f: (s) => s.id.startsWith('SD-') },
      { step: 4, label: 'Kolejność: sakralność > siły > ustrój > czas (OWC s. 219, 234)', f: (s) => s.id.startsWith('US-') },
      { step: 4, label: 'Kolejność: sakralność > siły > ustrój > czas (OWC s. 219, 234)', f: (s) => s.id.startsWith('CZ-') },
    ];
    let pool = CIVS.slice();
    for (const st of steps) {
      const b = best(a, pool, st.f, 1);
      if (b.civ) return { civ: b.civ, step: st.step, label: st.label };
      if (b.scores && b.tied.length) pool = b.tied;
    }
    // Krok 5: remis łacińskiej ze wschodnią — górę bierze niższa bez mieszanek (PD s. 318), nie z konieczności (PD s. 293–294)
    if (pool.length === 2 && pool.includes('latin')) {
      return { civ: pool.find((c) => c !== 'latin'), step: 5, label: 'Remis łacińskiej ze wschodnią (PD s. 318; PD s. 293–294)' };
    }
    if (candidate && pool.includes(candidate)) {
      return { civ: candidate, step: 0, label: 'Remis we wszystkich krokach: zostaje kandydat z rys. 1' };
    }
    return { civ: null, step: null, label: 'Remis we wszystkich krokach' };
  }

  function classify(input) {
    const a = normalize(input);
    const forces = forcesOf(a);
    const answered = Object.values(a).filter((x) => x !== '?').length;

    const vetoes_by_civ = {};
    for (const c of CIVS) vetoes_by_civ[c] = brokenFor(c, a, forces);

    const f1 = figure1(a, forces);
    const candidate = f1.candidate;
    const broken_vetoes = candidate ? vetoes_by_civ[candidate].map((v) => ({ id: v.id, civ: candidate, kind: v.kind, answer: v.answer })) : [];
    const unchecked_vetoes = candidate ? vetoesOf(candidate).filter((v) => a[v.id] === '?').map((v) => ({ id: v.id, civ: candidate })) : [];

    let key;
    let status;
    let dominant = null;
    let dominance_step = null;
    let foreign = f1.foreign.slice();
    const notes = [];

    const isMixture = Boolean(f1.mixture) || broken_vetoes.length > 0;
    if (isMixture && answered >= MIN_COMPARISONS) {
      const d = dominance(a, candidate);
      if (d.civ) {
        key = 'mixed';
        status = 'mixed';
        dominant = d.civ;
        dominance_step = { step: d.step, label: d.label };
        // S-07: obcy składnik = cywilizacja, której wartość w macierzy zgadza się z odpowiedzią na złamanym wecie
        for (const v of broken_vetoes) {
          for (const c of CIVS) {
            if (c !== dominant && c !== candidate && BY_ID[v.id].wartosci[c] === v.answer && !foreign.includes(c)) foreign.push(c);
          }
        }
        foreign = foreign.filter((c) => c !== dominant);
      } else {
        key = 'undetermined';
        status = 'undetermined';
        notes.push('Mieszanka bez rozstrzygniętej przewagi (remis we wszystkich krokach rys. 2).');
      }
    } else if (isMixture || !candidate) {
      key = 'undetermined';
      status = 'undetermined';
      if (isMixture) notes.push(`Za mało odpowiedzi (${answered} < ${MIN_COMPARISONS}), by orzec mieszankę (S-05).`);
    } else {
      key = candidate;
      const determined = unchecked_vetoes.length === 0 && answered >= MIN_COMPARISONS && forces !== 'mixed_spiritual' && !f1.fallback;
      status = determined ? 'determined' : 'partial';
      if (forces === 'mixed_spiritual') notes.push('Siły mieszane z przewagą duchowych: najwyżej „częściowa” (S-08).');
      if (f1.fallback) notes.push('Kandydat wskazany zgodnością kolumn, bo węzeł diagramu nie miał odpowiedzi (S-06).');
    }

    return {
      version: VERSION,
      key,
      status,
      candidate,
      dominant,
      dominance_step,
      forces,
      mixture_reason: f1.mixture,
      broken_vetoes,
      unchecked_vetoes,
      vetoes_by_civ,
      foreign,
      path: f1.path,
      answered,
      notes,
    };
  }

  const api = { classify, similarity: (answers, civ) => similarity(normalize(answers), civ), breaksVeto, CIVS, VERSION, V3Error };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.KonecznyModelV3 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
