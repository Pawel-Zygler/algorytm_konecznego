/*
 * Algorytm Konecznego 3.0 — widok odpowiedzi v3 w dashboardzie (wariant A, wybór Pawła 2026-12-16).
 *
 * Makieta: https://claude.ai/artifact/3wxDMV9sN3MfnyniGusABD (A · Dwa panele obok siebie).
 * Pod werdyktem („Cywilizacja”, content.js) stoją obok siebie:
 *   - ścieżka diagramu przepływu: węzły rys. 1 (Q1–Q8) i kroki rys. 2, przy każdym koraliki jego pytań;
 *     węzły, przez które przeszedł klasyfikator (result.path), są podświetlone;
 *   - cztery szuflady odpowiedzi: prawda, mieszanka, fałsz, nieznane; klik w krok zawęża je do tego kroku;
 *   - pod szufladami szczegóły pytania: cytat za i przeciw, wzorzec, wiersz tablicy (7 cywilizacji i weta),
 *     krok diagramu, źródło i znacznik reguły spoza Konecznego.
 * Widok nie liczy werdyktu: pokazuje odpowiedzi tekstu na 131 stwierdzeń (decyzja Pawła 2026-12-10).
 *
 * Przewagi cywilizacji w działach (prośba Pawła 2026-12-16, makieta https://claude.ai/artifact/XjqSZqChCBE1Ev9RqBA5E7,
 * plansza „Po poprawkach ze screena”):
 *   - u góry tabela działy × 7 cywilizacji: zgodność odpowiedzi z kolumną macierzy w obrębie działu
 *     (ta sama miara co S-06 w konecznyModelV3.similarity, tylko z filtrem działu); klik w wiersz zawęża szuflady;
 *   - węzły rys. 2 mają przewagę działu i mały wykres 7 słupków; etykiety węzłów najwyżej w 2 liniach;
 *   - nad szufladami karta przewag działu ostatnio klikniętego (krok, wiersz albo pytanie);
 *   - szuflady mają stałą wysokość i przycisk „Rozwiń”.
 * To miara aplikacji, nie Konecznego (M10; PD s. 119). Dział z mniej niż 3 odpowiedziami: „za mało danych”.
 *
 * Czysty moduł bez zależności (UMD):
 *  - content script → globalThis.ResultViewV3
 *  - strona testowa (integracja Playwright) → window.ResultViewV3
 *  - Node (testy jednostkowe) → module.exports
 */
(function (root) {
  'use strict';

  const CIVS = ['latin', 'byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese'];
  const CIV_PL = { latin: 'łacińska', byzantine: 'bizantyńska', turanian: 'turańska', jewish: 'żydowska', brahmin: 'bramińska', arab: 'arabska', chinese: 'chińska' };
  /** Skróty pod słupkami małego wykresu (B = Biz/Bram, więc dwie litery). */
  const CIV_LETTER = { latin: 'Ł', byzantine: 'Bi', turanian: 'Tu', jewish: 'Ży', brahmin: 'Br', arab: 'Ar', chinese: 'Ch' };
  const CIV_SHORT = { latin: 'Łac', byzantine: 'Biz', turanian: 'Tur', jewish: 'Żyd', brahmin: 'Bram', arab: 'Arab', chinese: 'Chiń' };
  const ANSWERS = ['T', 'P', 'F', '?'];
  const ANSWER_PL = { T: 'Prawda', P: 'Mieszanka', F: 'Fałsz', '?': 'Nieznane' };
  const ANSWER_GLYPH = { T: '✓', P: '', F: '✕', '?': '?' };
  const VALUE_PL = { T: 'tak', F: 'nie', P: 'częśc.', '?': '?' };
  /** Reguły spoza Konecznego (docs/v3/reguly/uzupelnienia.md; te same napisy co w resultCardV3.js). */
  const RULE_ORIGIN = { 'ET-19': 'poprawka Pawła', 'QX-07': 'etyka katolicka', 'SD-08': 'reguła Pawła' };
  /** Kolory cywilizacji (te same w całej wtyczce). */
  const CIV_COLOR = { latin: '#6366f1', byzantine: '#0ea5e9', turanian: '#14b8a6', jewish: '#a855f7', brahmin: '#f59e0b', arab: '#22c55e', chinese: '#eab308' };
  /** Działy (wyznaczniki macierzy) w kolejności rys. 2, potem działy sprawdzane tylko jako weta. */
  const SECTIONS = [
    { key: 'TP', name: 'Trójprawo' },
    { key: 'ET', name: 'Etyka w życiu publicznym' },
    { key: 'SD', name: 'Siły duchowe i religia' },
    { key: 'US', name: 'Ustrój zbiorowości' },
    { key: 'CZ', name: 'Stosunek do czasu' },
    { key: 'PP', name: 'Prawo publiczne i prywatne' },
    { key: 'QX', name: 'Pięciomian' },
  ];
  /** Najmniej odpowiedzi w dziale, by wskazać jego przewagę (założenie makiety 2026-12-16). */
  const MIN_SECTION_ANSWERS = 3;
  /** Krok rys. 2 (result.dominance_step.step) → dział, który go liczy; krok 4 przechodzi przez kilka działów. */
  const STEP_SECTION = { 1: 'TP', 2: 'SD', 3: 'ET' };
  const NUM = { T: 1, P: 0.5, F: 0 };
  const DRAWER_LIMIT = { list: 5, chips: 24 };
  const DIAGRAM_README = 'https://github.com/Pawel-Zygler/algorytm_konecznego/blob/main/docs/v3/diagram/przeplyw.md';

  /**
   * Węzły rys. 1 w kolejności diagramu (docs/v3/diagram/przeplyw.md; te same id co w konecznyModelV3.figure1),
   * potem kroki rys. 2 (konecznyModelV3.dominance) i pytania bez własnego kroku (sprawdzane tylko jako weta, W0).
   */
  const FIG1 = [
    { node: 'Q1', ids: ['QX-13'], label: 'Jedna metoda we wszystkich działach?' },
    { node: 'Q2', ids: ['SD-11', 'PP-08'], label: 'Prawo religijne obejmuje całe życie?' },
    { node: 'Q2a', ids: ['PP-18', 'US-18'], label: 'Kasty?' },
    { node: 'Q2b', ids: ['SD-12'], label: 'Półsakralna: prawo z Koranu?' },
    { node: 'Q3', ids: ['SD-01', 'SD-02'], label: 'Siły duchowe wyemancypowane i nadrzędne?' },
    { node: 'Q4', ids: ['PP-03'], label: 'Państwo pochłania prawo prywatne?' },
    { node: 'Q4a', ids: ['US-01', 'US-04'], label: 'Obóz i władca-właściciel?' },
    { node: 'Q5', ids: ['PP-02'], label: 'Prawo publiczne = prywatne prawo władcy?' },
    { node: 'Q6', ids: ['PP-17', 'PP-04'], label: 'Ustrój obozowy, wódz jedynym źródłem prawa?' },
    { node: 'Q7', ids: ['SD-13', 'TP-04'], label: 'Areligijna, półpoligamia?' },
    { node: 'Q8', ids: ['PP-19', 'TP-03'], label: 'Prawo z Koranu szkoły lub poligamia?' },
  ];
  const FIG2 = [
    { node: 'K1', step: 1, label: 'Trójprawo (PD s. 221–222)', f: (id) => id.startsWith('TP-') },
    { node: 'K2', step: 2, label: 'Praktyka przed deklaracją (OWC s. 222–223)', f: (id) => id === 'SD-04' || id === 'SD-08' },
    { node: 'K3', step: 3, label: 'Etyka w życiu publicznym (PPL s. 50–51)', f: (id) => id.startsWith('ET-') },
    { node: 'K4', step: 4, label: 'Sakralność i siły (OWC s. 219, 234)', f: (id) => id.startsWith('SD-') },
    { node: 'K4', step: 4, label: 'Ustrój', f: (id) => id.startsWith('US-') },
    { node: 'K4', step: 4, label: 'Czas', f: (id) => id.startsWith('CZ-') },
    { node: 'W0', step: null, label: 'Prawo publiczne i prywatne (tylko weta)', f: (id) => id.startsWith('PP-') },
    { node: 'W0', step: null, label: 'Pięciomian (tylko weta)', f: (id) => id.startsWith('QX-') },
  ];

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const num = (id) => parseInt(String(id).split('-')[1], 10) || 0;

  /** Odpowiedź tekstu: napis „T” albo obiekt { odp, cytat, strona, cytat_przeciw, strona_przeciw, uwaga }. */
  function answerOf(answers, id) {
    const raw = answers && Object.prototype.hasOwnProperty.call(answers, id) ? answers[id] : undefined;
    const obj = typeof raw === 'string' ? { odp: raw } : (raw && typeof raw === 'object' ? raw : {});
    const odp = ANSWERS.includes(obj.odp) ? obj.odp : '?';
    return {
      odp,
      cytat: obj.cytat || '',
      strona: obj.strona || '',
      cytat_przeciw: obj.cytat_przeciw || '',
      strona_przeciw: obj.strona_przeciw || '',
      uwaga: obj.uwaga || '',
    };
  }

  const hasVeto = (s) => !!(s && s.veto && CIVS.some((c) => s.veto[c]));
  const vetoCivs = (s) => CIVS.filter((c) => s && s.veto && s.veto[c]);
  const vetoDir = (kind) => (String(kind).startsWith('brak') ? 'brak wyklucza' : 'obecność wyklucza');

  /**
   * Kroki ścieżki z przypisanymi stwierdzeniami. Każde stwierdzenie trafia do dokładnie jednego kroku:
   * najpierw węzły rys. 1, potem pierwszy pasujący krok rys. 2. Kolejność wewnątrz kroku: numer w id.
   * @returns {Array<{key, node, fig, step, label, ids}>}
   */
  function buildSteps(statements) {
    const known = new Set((statements || []).map((s) => s.id));
    const used = new Set();
    const steps = [];
    FIG1.forEach((n) => {
      const ids = n.ids.filter((id) => known.has(id) && !used.has(id));
      ids.forEach((id) => used.add(id));
      steps.push({ key: n.node, node: n.node, fig: 1, step: null, label: n.label, ids });
    });
    FIG2.forEach((n, i) => {
      const ids = [...known].filter((id) => !used.has(id) && n.f(id)).sort((a, b) => num(a) - num(b));
      ids.forEach((id) => used.add(id));
      steps.push({ key: `${n.node}-${i}`, node: n.node, fig: n.node === 'W0' ? 0 : 2, step: n.step, label: n.label, ids });
    });
    const rest = [...known].filter((id) => !used.has(id)).sort();
    if (rest.length) steps.push({ key: 'REST', node: '—', fig: 0, step: null, label: 'Pozostałe', ids: rest });
    return steps.filter((s) => s.ids.length);
  }

  /** Podział listy id na cztery szuflady według odpowiedzi tekstu, w kolejności listy. */
  function drawers(ids, answers) {
    const out = { T: [], P: [], F: [], '?': [] };
    (ids || []).forEach((id) => out[answerOf(answers, id).odp].push(id));
    return out;
  }

  /** Liczby odpowiedzi i wet z odpowiedzią (pytanie z wetem, na które tekst odpowiedział). */
  function tally(statements, answers) {
    const c = { T: 0, P: 0, F: 0, '?': 0, vetoAnswered: 0, vetoAll: 0 };
    (statements || []).forEach((s) => {
      const a = answerOf(answers, s.id).odp;
      c[a]++;
      if (hasVeto(s)) {
        c.vetoAll++;
        if (a !== '?') c.vetoAnswered++;
      }
    });
    return c;
  }

  /** Węzły odwiedzone przez klasyfikator (rys. 1) i krok przewagi (rys. 2), jeśli był. */
  function visited(result) {
    const nodes = new Set();
    (result && Array.isArray(result.path) ? result.path : []).forEach((p) => p && p.node && nodes.add(p.node));
    const step = result && result.dominance_step && result.dominance_step.step;
    return { nodes, step: typeof step === 'number' ? step : null };
  }

  const prefixOf = (id) => String(id || '').split('-')[0];

  /**
   * Przewagi cywilizacji w jednym dziale albo w całym tekście (prefix = null).
   * Zgodność jak S-06: 1 − |odp − wartość| (T=1, P=0,5, F=0), tylko pary bez „?”; wynik 0–1 albo null bez porównań.
   * @returns {{key, total, answered, ok, civs: Array<{civ, score, n}>, lead: string[]}}
   */
  function sectionAdvantage(statements, answers, prefix) {
    const list = (statements || []).filter((s) => !prefix || prefixOf(s.id) === prefix);
    const answered = list.filter((s) => answerOf(answers, s.id).odp !== '?').length;
    const civs = CIVS.map((civ) => {
      let sum = 0;
      let n = 0;
      list.forEach((s) => {
        const x = answerOf(answers, s.id).odp;
        const y = s.wartosci && s.wartosci[civ];
        if (x === '?' || y == null || y === '?' || NUM[y] == null) return;
        sum += 1 - Math.abs(NUM[x] - NUM[y]);
        n++;
      });
      return { civ, score: n ? sum / n : null, n };
    });
    const ok = answered >= MIN_SECTION_ANSWERS;
    const scored = civs.filter((c) => c.score != null);
    const top = scored.length ? Math.max(...scored.map((c) => c.score)) : null;
    const lead = ok && top != null ? scored.filter((c) => Math.abs(c.score - top) < 1e-9).map((c) => c.civ) : [];
    return { key: prefix || 'ALL', total: list.length, answered, ok, civs, lead };
  }

  /** Cały tekst + 7 działów (kolejność SECTIONS). `decides` = dział kroku rys. 2, który wskazał przewagę. */
  function sectionAdvantages(statements, answers, result) {
    const step = result && result.dominance_step && result.dominance_step.step;
    const decides = STEP_SECTION[step] || null;
    const all = { ...sectionAdvantage(statements, answers, null), name: 'Cały tekst', decides: false };
    const sections = SECTIONS.map((sec) => ({ ...sectionAdvantage(statements, answers, sec.key), name: sec.name, decides: sec.key === decides }))
      .filter((s) => s.total > 0);
    return { all, sections };
  }

  /** Jeden dział, do którego należą wszystkie id kroku (kroki rys. 2), albo null (węzły rys. 1 mieszają działy). */
  function stepSection(step) {
    if (!step || !step.ids.length) return null;
    const p = prefixOf(step.ids[0]);
    return step.ids.every((id) => prefixOf(id) === p) ? p : null;
  }

  // ───────────── HTML ─────────────
  const CSS = `
.kv3{container-type:inline-size;font-family:Inter,system-ui,-apple-system,sans-serif;color:#e4e4e7;--T:#10b981;--F:#d4d4d8;--veto:#f43f5e;--acc:var(--kz-acc,#fbbf24);--sky:var(--kz-acc,#fbbf24);--line:rgba(255,255,255,.1)}
.kv3 *{box-sizing:border-box;min-width:0}
.kv3 button{font-family:inherit;color:inherit}
.kv3 :focus-visible{outline:2px solid var(--sky);outline-offset:2px}
.kv3-ga{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
@container (max-width:900px){.kv3-ga{grid-template-columns:minmax(0,1fr)}}
.kv3-sec{background:var(--kz-s1,#151517);border:1px solid var(--line);border-radius:12px;padding:14px}
.kv3-lab{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--kz-muted,#a1a1aa);display:flex;align-items:center;gap:8px;margin:0 0 10px}
.kv3-lab .r{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:500;color:var(--kz-muted2,#8b8b94)}
.kv3-tally{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;margin:0 0 10px}
.kv3-sw{display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:-1px;margin-right:5px}
.kv3-sw.T{background:var(--T)}.kv3-sw.F{background:var(--F)}.kv3-sw.P{background:linear-gradient(135deg,var(--T) 50%,var(--F) 50%)}.kv3-sw.Q{border:1.5px dashed var(--kz-muted,#a1a1aa)}
.kv3-vt{font-size:11px;font-weight:700;color:var(--veto);border:1px solid var(--veto);border-radius:4px;padding:0 5px;white-space:nowrap}
.kv3-ro{font-size:11px;font-weight:700;color:#1c1300;background:#f59e0b;border-radius:4px;padding:0 6px;white-space:nowrap}
.kv3-id{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--kz-muted,#a1a1aa);white-space:nowrap}
.kv3-a{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;white-space:nowrap;padding:2px 9px 2px 3px;border-radius:20px;border:1.5px solid transparent}
.kv3-a i{font-style:normal;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;font-size:10px;flex:none}
.kv3-a.T{color:var(--T);border-color:var(--T)}.kv3-a.T i{background:var(--T);color:#04261b}
.kv3-a.F{color:var(--F);border-color:var(--F)}.kv3-a.F i{background:var(--F);color:var(--kz-s1,#151517)}
.kv3-a.P{color:#e4e4e7;border-color:var(--T)}.kv3-a.P i{background:linear-gradient(135deg,var(--T) 50%,var(--F) 50%)}
.kv3-a.Q{color:var(--kz-muted,#a1a1aa);border:1.5px dashed #52525b}.kv3-a.Q i{border:1.5px dashed var(--kz-muted,#a1a1aa)}
.kv3-path{position:relative;padding-left:40px}
.kv3-path:before{content:"";position:absolute;left:15px;top:14px;bottom:14px;width:2px;background:rgba(255,255,255,.12)}
.kv3-fig{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--kz-muted2,#8b8b94);margin:10px 0 4px -40px}
.kv3-node{position:relative;padding:6px 6px 8px;border-radius:8px;margin-bottom:3px;cursor:pointer;border:1px solid transparent}
.kv3-node:hover{background:rgba(255,255,255,.04)}
.kv3-node[aria-pressed=true]{border-color:var(--acc);background:rgba(var(--kz-acc-rgb,251,191,36),.08)}
.kv3-dm{position:absolute;left:-40px;top:4px;width:32px;height:32px;display:grid;place-items:center}
.kv3-dm b{width:22px;height:22px;transform:rotate(45deg);border:2px solid var(--kz-muted,#a1a1aa);background:var(--kz-s1,#151517);display:block}
.kv3-dm.k b{transform:none;border-radius:5px}
.kv3-node.on .kv3-dm b{border-color:var(--sky);background:var(--kz-accbg,#3a2f0c)}
.kv3-dm em{position:absolute;font-style:normal;font-size:9px;font-weight:700}
.kv3-nt{font-size:14.5px;font-weight:600;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kv3-nt small{color:var(--kz-muted2,#8b8b94);font-weight:500}
.kv3-nt .on{color:var(--sky);font-weight:700}
.kv3-beads{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.kv3-beads[hidden]{display:none}
.kv3-bead{min-width:32px;height:28px;border-radius:14px;padding:0 7px;display:grid;place-items:center;font-size:11.5px;font-weight:700;cursor:pointer;border:1.5px dashed #52525b;background:none;color:var(--kz-muted,#a1a1aa);font-family:ui-monospace,monospace}
.kv3-bead.T{background:var(--T);border:1.5px solid var(--T);color:#04261b}
.kv3-bead.F{background:var(--F);border:1.5px solid var(--F);color:var(--kz-s1,#151517)}
.kv3-bead.P{background:linear-gradient(135deg,var(--T) 50%,var(--F) 50%);border:1.5px solid var(--T);color:#04261b}
.kv3-bead.v{box-shadow:0 0 0 2px var(--kz-s1,#151517),0 0 0 3.5px var(--veto)}
.kv3-bead[aria-pressed=true]{outline:2px solid var(--sky);outline-offset:3px}
.kv3-dw{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@container (max-width:420px){.kv3-dw{grid-template-columns:minmax(0,1fr)}}
.kv3-drw{background:var(--kz-s2,#1d1d20);border-radius:10px;padding:10px;border-top:3px solid var(--line)}
.kv3-drw.T{border-top-color:var(--T)}.kv3-drw.F{border-top-color:var(--F)}.kv3-drw.P{border-top-color:#64d5b0}.kv3-drw.Q{border-top:3px dashed #52525b}
.kv3-drw h4{margin:0;font-size:14px;display:flex;align-items:center;gap:7px}
.kv3-drw h4 b{margin-left:auto;font-size:18px;font-variant-numeric:tabular-nums}
.kv3-qc{display:block;width:100%;text-align:left;background:var(--kz-s1,#151517);border:1px solid var(--line);border-radius:6px;padding:5px 7px;margin-top:4px;cursor:pointer;font-size:13.5px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kv3-qc .kv3-id{display:inline-block;min-width:44px}
.kv3-box{max-height:176px;overflow:hidden}
.kv3-box.open{max-height:none}
.kv3-more{display:block;width:100%;margin-top:8px;min-height:30px;border-radius:6px;border:1px solid var(--line);background:var(--kz-s1,#151517);color:var(--kz-acc3,#fde68a);font-size:12px;cursor:pointer}
.kv3-map{width:100%;border-collapse:separate;border-spacing:2px;font-size:13px}
.kv3-map th{font-size:12px;font-weight:600;color:#d4d4d8;padding:2px}
.kv3-map th:first-child,.kv3-map th:last-child{text-align:left;color:var(--kz-muted,#a1a1aa)}
.kv3-map td{text-align:center;border-radius:5px;height:30px;font-variant-numeric:tabular-nums;color:#d4d4d8}
.kv3-map td.hi{color:#fafafa}
.kv3-map td.lead{outline:2px solid #fafafa;outline-offset:-2px;font-weight:800}
.kv3-map td.nm{padding:0;background:var(--kz-s2,#1d1d20);text-align:left}
.kv3-map tr.few{opacity:.55}
.kv3-map tr[aria-selected=true] td.nm{background:rgba(var(--kz-acc-rgb,251,191,36),.14);box-shadow:inset 3px 0 0 var(--acc)}
.kv3-map td.ld{text-align:left;padding:0 8px;white-space:nowrap}
.kv3-row{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:baseline;gap:6px;width:100%;padding:4px 6px;min-height:30px}
.kv3-row:focus-visible{outline:2px solid var(--sky)}
.kv3-row small{color:var(--kz-muted,#a1a1aa);font-size:11px}
.kv3-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:0}
.kv3-sq{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:3px}
.kv3-flag{color:var(--kz-acc2,#fcd34d);font-size:11px}
.kv3-mini{display:flex;align-items:flex-end;gap:8px;margin-top:4px;font-size:13px;flex-wrap:wrap}
.kv3-mini .lb{flex:1 1 120px;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:4px;align-self:center}
.kv3-mini .ld{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kv3-bars{display:flex;gap:2px;flex:none}
.kv3-col{width:32px;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:10.5px;line-height:1.15;color:var(--kz-muted,#a1a1aa);font-variant-numeric:tabular-nums}
.kv3-col i{display:flex;align-items:flex-end;height:24px}
.kv3-col i b{display:block;width:11px;border-radius:2px 2px 0 0}
.kv3-col.lead{color:#fafafa;font-weight:700}
.kv3-exp{font-family:inherit;font-size:12px;min-height:28px;padding:1px 8px;border-radius:6px;border:1px solid var(--line);background:var(--kz-s2,#1d1d20);color:var(--kz-acc3,#fde68a);cursor:pointer}
.kv3-card{background:var(--kz-s2,#1d1d20);border-radius:10px;padding:10px 12px;margin:0 0 10px;border:1px solid transparent}
.kv3-card.dec{border-color:var(--sky)}
.kv3-card .hd{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:12px}
.kv3-card .hd b:first-child{font-size:13px}
.kv3-card .hd .r{margin-left:auto}
.kv3-cbars{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px 18px;margin-top:6px}
@container (max-width:420px){.kv3-cbars{grid-template-columns:minmax(0,1fr)}}
.kv3-cb{display:grid;grid-template-columns:90px minmax(0,1fr) 40px;align-items:center;gap:6px;font-size:12.5px;color:var(--kz-muted,#a1a1aa)}
.kv3-cb.lead{color:#fafafa;font-weight:700}
.kv3-cb i{height:7px;background:rgba(255,255,255,.06);border-radius:4px;overflow:hidden;display:block}
.kv3-cb i b{display:block;height:100%}
.kv3-cb em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
.kv3-note{font-size:12px;color:var(--kz-muted,#a1a1aa);margin:6px 0 0}
.kv3-readme{margin-left:auto;font-size:11.5px;text-transform:none;letter-spacing:0;font-weight:500;color:var(--kz-acc2,#fcd34d)}
.kv3-qc:hover{border-color:var(--acc)}
.kv3-qc.v{border-left:3px solid var(--veto)}
.kv3-qc[aria-pressed=true],.kv3-qchip[aria-pressed=true]{border-color:var(--sky);box-shadow:0 0 0 1px var(--sky)}
.kv3-qc .m{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}
.kv3-qchips{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.kv3-qchip{font-family:ui-monospace,monospace;font-size:11px;padding:3px 6px;min-height:26px;border-radius:4px;border:1px dashed #52525b;background:none;cursor:pointer;color:var(--kz-muted,#a1a1aa)}
.kv3-qchip.v{border:1px solid var(--veto);color:#fda4af}
.kv3-empty{font-size:12px;color:var(--kz-muted2,#8b8b94);margin:8px 0 0}
.kv3-det{background:var(--kz-s1,#151517);border:1px solid var(--acc);border-radius:12px;padding:14px;margin-top:12px}
.kv3-det h4{font-size:16px;margin:4px 0 6px;line-height:1.25}
.kv3-det .dl{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--kz-muted,#a1a1aa);margin:12px 0 3px}
.kv3-det p{margin:0;font-size:13.5px;line-height:1.5}
.kv3-zp{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:4px}
.kv3-q{border:1px solid rgba(16,185,129,.45);border-radius:8px;padding:8px 10px;font-size:13.5px}
.kv3-q.c{border-color:rgba(203,213,225,.4)}
.kv3-q small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--T);margin-bottom:3px}
.kv3-q.c small{color:var(--F)}
.kv3-q span{color:var(--kz-muted,#a1a1aa)}
.kv3-cv{width:100%;border-collapse:collapse;font-size:12px}
.kv3-cv th,.kv3-cv td{border:1px solid var(--line);padding:4px 2px;text-align:center}
.kv3-cv th{color:var(--kz-muted,#a1a1aa);font-weight:600}
.kv3-cv td.vx{background:rgba(244,63,94,.12);color:#fda4af;font-weight:700}
.kv3-rail{display:flex;flex-wrap:wrap;gap:3px}
.kv3-rail span{font-size:11px;padding:2px 6px;border:1px solid var(--line);border-radius:4px;color:var(--kz-muted2,#8b8b94)}
.kv3-rail span.on{background:var(--acc);border-color:var(--acc);color:#111111;font-weight:700}
.kv3-src{font-size:12px;color:var(--kz-acc2,#fcd34d)}
.kv3-nav{display:flex;gap:8px;margin-top:12px}
.kv3-nav button{min-height:36px;padding:4px 14px;border-radius:8px;border:1px solid var(--line);background:var(--kz-s2,#1d1d20);cursor:pointer;font-size:13px}
.kv3-nav button.pri{background:var(--kz-acc,#fbbf24);border-color:var(--kz-acc,#fbbf24);color:#111111}
.kv3-nav button:disabled{opacity:.4;cursor:default}
.kv3-all{font-family:inherit;font-size:11px;padding:2px 8px;border-radius:6px;border:1px solid var(--line);background:var(--kz-s2,#1d1d20);cursor:pointer;color:#e4e4e7}
`;

  const badge = (odp) => `<span class="kv3-a ${odp === '?' ? 'Q' : odp}" data-answer="${esc(odp)}"><i>${ANSWER_GLYPH[odp]}</i>${ANSWER_PL[odp]}</span>`;
  const vetoTag = (s) => (hasVeto(s) ? `<span class="kv3-vt">weto ${esc(vetoCivs(s).map((c) => CIV_SHORT[c]).join(' '))}</span>` : '');
  const originTag = (id) => (RULE_ORIGIN[id] ? `<span class="kv3-ro v3-rule-origin">${esc(RULE_ORIGIN[id])}</span>` : '');
  const shortTitle = (t) => String(t || '').replace(/\s*\([^)]*\)/g, '').split(/[:;]| — | – /)[0].trim().replace(/\.$/, '');

  const pct = (score) => (score == null ? '—' : `${Math.round(score * 100)}%`);
  const leadText = (sec) => {
    if (!sec.ok) return '<span class="kv3-dot" style="background:#52525b"></span><b>za mało danych</b>';
    if (!sec.lead.length) return '<b>brak porównań</b>';
    const top = sec.civs.find((c) => c.civ === sec.lead[0]);
    if (sec.lead.length > 1) return `<b>remis: ${esc(sec.lead.map((c) => CIV_PL[c]).join(', '))}</b> <span style="color:var(--kz-muted,#a1a1aa)">${pct(top.score)}</span>`;
    return `<span class="kv3-dot" style="background:${CIV_COLOR[sec.lead[0]]}"></span><b>${esc(CIV_PL[sec.lead[0]])}</b> <span style="color:#d4d4d8">${pct(top.score)}</span>`;
  };
  const shade = (score) => (score == null ? 'rgba(255,255,255,.03)' : `rgba(var(--kz-acc-rgb,251,191,36),${(0.05 + 0.37 * score).toFixed(2)})`);

  /** Tabela u góry: działy × 7 cywilizacji. */
  function mapHtml(adv, state) {
    const row = (sec) => {
      const isAll = sec.key === 'ALL';
      const sel = isAll ? !state.section && !state.step : state.section === sec.key;
      const cells = sec.civs.map((c) => {
        const lead = sec.lead.length === 1 && sec.lead[0] === c.civ;
        return `<td class="${c.score != null && c.score >= 0.6 ? 'hi' : ''}${lead ? ' lead' : ''}" style="background:${shade(c.score)}" data-civ="${c.civ}" title="${esc(CIV_PL[c.civ])}: ${pct(c.score)} (${c.n} porównań)">${pct(c.score)}</td>`;
      }).join('');
      return `<tr class="${sec.ok ? '' : 'few'}" data-section-row="${esc(sec.key)}" aria-selected="${sel}"><td class="nm"><button type="button" class="kv3-row" data-sec="${isAll ? '' : esc(sec.key)}"><b>${esc(sec.name)}</b><small>${sec.answered}/${sec.total}</small></button></td>${cells}<td class="ld" data-lead="${esc(sec.lead.join(','))}">${leadText(sec)}${sec.decides ? ' <span class="kv3-flag">rozstrzyga przewagę</span>' : ''}</td></tr>`;
    };
    return `<section class="kv3-sec" data-section-map aria-label="Przewagi cywilizacji w działach" style="margin-bottom:12px">
      <p class="kv3-lab">Przewagi cywilizacji w działach <span style="text-transform:none;letter-spacing:0;font-weight:500;color:var(--kz-muted,#a1a1aa)">klik w wiersz zawęża szuflady</span><span class="r">zgodność z kolumną macierzy · miara aplikacji (S-06), nie Konecznego</span></p>
      <div style="overflow-x:auto"><table class="kv3-map"><thead><tr><th>Dział</th>${CIVS.map((c) => `<th><span class="kv3-sq" style="background:${CIV_COLOR[c]}"></span>${CIV_SHORT[c]}</th>`).join('')}<th>Przewaga</th></tr></thead>
      <tbody>${[adv.all, ...adv.sections].map(row).join('')}</tbody></table></div>
      <p class="kv3-note">Liczby się nie sumują. Dział z mniej niż ${MIN_SECTION_ANSWERS} odpowiedziami jest wyszarzony.</p>
    </section>`;
  }

  /** Mały wykres 7 słupków przy węźle rys. 2. */
  function miniHtml(sec, extra) {
    const bars = sec.civs.map((c) => {
      const lead = sec.lead.includes(c.civ);
      return `<span class="kv3-col${lead ? ' lead' : ''}" data-civ="${c.civ}" title="${esc(CIV_PL[c.civ])}: ${pct(c.score)}"><i><b style="height:${Math.max(2, Math.round((c.score || 0) * 24))}px;background:${CIV_COLOR[c.civ]};opacity:${lead ? 1 : 0.45}"></b></i><span>${CIV_LETTER[c.civ]}</span><span>${c.score == null ? '—' : Math.round(c.score * 100) + '%'}</span></span>`;
    }).join('');
    return `<div class="kv3-mini" data-mini="${esc(sec.key)}"><span class="lb"><span class="ld">${leadText(sec)}</span>${extra || ''}</span><span class="kv3-bars">${bars}</span></div>`;
  }

  /** Karta przewag jednego działu nad szufladami. */
  function cardHtml(sec) {
    if (!sec) return '';
    const bars = sec.civs.map((c) => {
      const lead = sec.lead.includes(c.civ);
      return `<div class="kv3-cb${lead ? ' lead' : ''}" data-civ="${c.civ}"><span>${esc(CIV_PL[c.civ])}</span><i><b style="width:${Math.round((c.score || 0) * 100)}%;background:${CIV_COLOR[c.civ]};opacity:${lead || !sec.ok ? 1 : 0.55}"></b></i><em>${pct(c.score)}</em></div>`;
    }).join('');
    const note = !sec.ok
      ? `Za mało odpowiedzi (mniej niż ${MIN_SECTION_ANSWERS}), by wskazać przewagę w tym dziale.`
      : (sec.decides ? 'Ten dział rozstrzygnął przewagę mieszanki (rys. 2).' : 'Zgodność odpowiedzi z kolumną macierzy w tym dziale. Liczby się nie sumują.');
    return `<div class="kv3-card${sec.decides ? ' dec' : ''}" data-section-card="${esc(sec.key)}"><div class="hd"><b>Przewagi w dziale: ${esc(sec.name)}</b><span style="color:var(--kz-muted,#a1a1aa)">${sec.answered}/${sec.total} odp.</span><span class="r">przewaga: ${leadText(sec)}</span></div><div class="kv3-cbars">${bars}</div><p class="kv3-note">${note}</p></div>`;
  }

  function pathHtml(steps, byId, answers, state, vis, adv) {
    let lastFig = null;
    return `<div class="kv3-path">${steps.map((st) => {
      let head = '';
      if (st.fig !== lastFig) {
        lastFig = st.fig;
        head = `<div class="kv3-fig">${st.fig === 1 ? 'Rysunek 1 · kandydat' : st.fig === 2 ? 'Rysunek 2 · weta i przewaga' : 'Bez kroku na diagramie · sprawdzane jako weta (W0)'}</div>`;
      }
      const answered = st.ids.filter((id) => answerOf(answers, id).odp !== '?').length;
      const on = st.fig === 1 ? vis.nodes.has(st.node) : (st.fig === 2 && vis.step === st.step);
      const beads = st.ids.map((id) => {
        const a = answerOf(answers, id).odp;
        const label = id.charAt(0) + id.split('-')[1];
        return `<button type="button" class="kv3-bead ${a === '?' ? '' : a}${hasVeto(byId[id]) ? ' v' : ''}" data-id="${esc(id)}" data-answer="${esc(a)}" aria-pressed="${state.sel === id}" title="${esc(id)}: ${esc(byId[id] && byId[id].pytanie_do_tekstu)}" aria-label="${esc(id)} ${ANSWER_PL[a]}">${esc(label)}</button>`;
      }).join('');
      const secKey = st.fig === 1 ? null : stepSection(st);
      const sec = secKey ? adv.sections.find((x) => x.key === secKey) : null;
      // Węzły działów (rys. 2, W0) są zwinięte jak na makiecie: koraliki są w DOM, ale ukryte do „Rozwiń”, po kliknięciu kroku albo gdy zawierają wybrane pytanie.
      const open = !sec || nodeOpen(st, state);
      const exp = sec ? `<button type="button" class="kv3-exp" data-exp="${esc(st.key)}" aria-expanded="${open}">${open ? 'Zwiń pytania' : `Rozwiń pytania (${st.ids.length})`}</button>` : '';
      return `${head}<div class="kv3-node${on ? ' on' : ''}" data-step="${esc(st.key)}" data-node="${esc(st.node)}" data-visited="${on}" data-open="${open}" role="button" tabindex="0" aria-pressed="${state.step === st.key}"><span class="kv3-dm${st.fig === 1 ? '' : ' k'}"><b></b><em>${esc(st.node)}</em></span><div class="kv3-nt" title="${esc(st.label)}">${esc(st.label)} <small>· ${answered}/${st.ids.length}</small>${on ? ' <span class="on">· ścieżka tekstu</span>' : ''}</div>${sec ? miniHtml(sec, exp) : ''}<div class="kv3-beads"${open ? '' : ' hidden'}>${beads}</div></div>`;
    }).join('')}</div>`;
  }

  /** Czy węzeł działu pokazuje koraliki: ręcznie rozwinięty, wybrany krok albo zawiera otwarte pytanie (o ile nie zwinięty ręcznie). */
  function nodeOpen(st, state) {
    const manual = state.exp && state.exp[st.key];
    if (manual === false) return false;
    return manual === true || state.step === st.key || st.ids.includes(state.sel);
  }

  /** Ile pozycji szuflady widać przed „Rozwiń”: lista pytań 5, znaczniki „nieznane” 24. */
  function drawerLimit(answer) {
    return answer === '?' ? DRAWER_LIMIT.chips : DRAWER_LIMIT.list;
  }

  function drawersHtml(ids, byId, answers, state) {
    const d = drawers(ids, answers);
    return `<div class="kv3-dw">${ANSWERS.map((a) => {
      const all = d[a];
      const open = !!(state.open && state.open[a]);
      const lim = drawerLimit(a);
      const list = open ? all : all.slice(0, lim);
      let body;
      if (!all.length) body = '<p class="kv3-empty">Brak.</p>';
      else if (a === '?') body = `<div class="kv3-qchips">${list.map((id) => `<button type="button" class="kv3-qchip${hasVeto(byId[id]) ? ' v' : ''}" data-id="${esc(id)}" aria-pressed="${state.sel === id}" title="${esc(byId[id] && byId[id].pytanie_do_tekstu)}">${esc(id)}</button>`).join('')}</div>`;
      else body = list.map((id) => `<button type="button" class="kv3-qc${hasVeto(byId[id]) ? ' v' : ''}" data-id="${esc(id)}" aria-pressed="${state.sel === id}" title="${esc(byId[id] && byId[id].pytanie_do_tekstu)}"><span class="kv3-id">${esc(id)}</span> ${esc(byId[id] && byId[id].pytanie_do_tekstu)}</button>`).join('');
      const more = all.length > lim
        ? `<button type="button" class="kv3-more" data-more="${esc(a)}" aria-expanded="${open}">${open ? 'Zwiń' : `Rozwiń, jeszcze ${all.length - lim}`}</button>` : '';
      return `<div class="kv3-drw ${a === '?' ? 'Q' : a}" data-drawer="${esc(a)}"><h4><span class="kv3-sw ${a === '?' ? 'Q' : a}"></span>${ANSWER_PL[a]}<b>${all.length}</b></h4><div class="kv3-box${open ? ' open' : ''}">${body}</div>${more}</div>`;
    }).join('')}</div>`;
  }

  function detailHtml(s, ans, steps, order) {
    if (!s) return '<div class="kv3-det" data-detail="none"><p class="kv3-empty" style="margin:0">Kliknij koralik na ścieżce albo pytanie w szufladzie, żeby zobaczyć cytat, wzorzec, weta i źródło.</p></div>';
    const st = steps.find((x) => x.ids.includes(s.id));
    const i = order.indexOf(s.id);
    const vc = vetoCivs(s);
    const quotes = ans.cytat
      ? `<div class="kv3-zp"><div class="kv3-q"><small>Za</small>„${esc(ans.cytat)}”${ans.strona ? ` <span>(s. ${esc(ans.strona)})</span>` : ''}</div>${ans.cytat_przeciw ? `<div class="kv3-q c"><small>Przeciw</small>„${esc(ans.cytat_przeciw)}”${ans.strona_przeciw ? ` <span>(s. ${esc(ans.strona_przeciw)})</span>` : ''}</div>` : ''}</div>`
      : `<p class="kv3-empty">${esc(ans.uwaga || 'Tekst o tym nie mówi.')}</p>`;
    return `<div class="kv3-det" data-detail="${esc(s.id)}">
      <span class="kv3-id">${esc(s.id)} · ${esc(s.wyznacznik)} · ${i + 1} z ${order.length}</span>
      <h4>${esc(shortTitle(s.stwierdzenie))}</h4>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${badge(ans.odp)}${vetoTag(s)}${originTag(s.id)}</div>
      <p class="dl">Pytanie do tekstu</p><p>${esc(s.pytanie_do_tekstu)}</p>
      <p class="dl">Odpowiedź tekstu</p>${quotes}${ans.cytat && ans.uwaga ? `<p class="kv3-empty">${esc(ans.uwaga)}</p>` : ''}
      <p class="dl">Wzorzec</p><p>${esc(s.stwierdzenie)}</p>
      <p class="dl">Wiersz w tablicy</p><div style="overflow-x:auto"><table class="kv3-cv"><tr>${CIVS.map((c) => `<th>${CIV_SHORT[c]}</th>`).join('')}</tr><tr>${CIVS.map((c) => `<td class="${s.veto && s.veto[c] ? 'vx' : ''}" data-civ="${c}">${esc(VALUE_PL[(s.wartosci || {})[c]] || '?')}</td>`).join('')}</tr></table></div>
      ${vc.length ? `<p style="font-size:12px;margin-top:4px;color:#fda4af">${vc.map((c) => `${CIV_PL[c]}: ${vetoDir(s.veto[c])}`).join(' · ')}</p>` : ''}
      <p class="dl">Krok diagramu</p><div class="kv3-rail">${[...new Set(steps.map((x) => x.node))].map((n) => `<span class="${st && st.node === n ? 'on' : ''}">${esc(n)}</span>`).join('')}</div>${st ? `<p style="font-size:12px;color:var(--kz-muted,#a1a1aa);margin-top:4px">${esc(st.label)}</p>` : ''}
      <p class="dl">Źródło</p><p class="kv3-src">${esc(s.zrodlo)}</p>
      ${s.uwaga ? `<p class="dl">Uwaga</p><p style="font-size:12.5px;color:#d4d4d8">${esc(s.uwaga)}</p>` : ''}
      <div class="kv3-nav"><button type="button" data-go="${esc(order[i - 1] || '')}" ${i <= 0 ? 'disabled' : ''} aria-label="Poprzednie pytanie">←</button><button type="button" class="pri" data-go="${esc(order[i + 1] || '')}" ${i < 0 || i >= order.length - 1 ? 'disabled' : ''}>${esc(order[i + 1] || 'koniec')} →</button></div>
    </div>`;
  }

  /**
   * @param {Element} container
   * @param {object} result      wynik KonecznyModelV3.classify (użyte tylko: path, dominance_step)
   * @param {Array} statements   tablica `stwierdzenia` (docs/v3/dane/stwierdzenia.json)
   * @param {object} [answers]   odpowiedzi tekstu z cytatami (format tests/fixtures/v3/partie.json → odpowiedzi)
   * @param {object} [opts]      { selected: id pytania otwartego na starcie }
   */
  function render(container, result, statements, answers, opts) {
    if (!container) return null;
    const stmts = Array.isArray(statements) ? statements : [];
    const ans = answers || {};
    const byId = Object.fromEntries(stmts.map((s) => [s.id, s]));
    const steps = buildSteps(stmts);
    const order = steps.flatMap((s) => s.ids);
    const vis = visited(result);
    const firstAnswered = order.find((id) => answerOf(ans, id).odp !== '?');
    const state = { step: null, section: null, open: {}, exp: {}, sel: (opts && opts.selected && byId[opts.selected]) ? opts.selected : (firstAnswered || null) };
    const adv = sectionAdvantages(stmts, ans, result);
    state.card = state.sel ? prefixOf(state.sel) : (adv.sections[0] && adv.sections[0].key) || null;
    const t = tally(stmts, ans);
    const doc = container.ownerDocument;

    function draw() {
      const stepObj = steps.find((s) => s.key === state.step);
      const secObj = state.section ? adv.sections.find((x) => x.key === state.section) : null;
      const ids = stepObj ? stepObj.ids : (secObj ? order.filter((id) => prefixOf(id) === secObj.key) : order);
      const scope = stepObj ? ` · ${esc(stepObj.node)} ${esc(stepObj.label)}` : (secObj ? ` · ${esc(secObj.name)}` : '');
      const card = adv.sections.find((x) => x.key === state.card) || null;
      container.innerHTML = `<style>${CSS}</style><div class="kv3" data-v3-view data-answered="${order.length - t['?']}">
        ${mapHtml(adv, state)}
        <div class="kv3-ga">
          <section class="kv3-sec" data-section="sciezka" aria-label="Ścieżka diagramu"><p class="kv3-lab">Ścieżka diagramu przepływu <a class="kv3-readme" href="${DIAGRAM_README}" target="_blank" rel="noopener noreferrer" title="Kliknij krok lub koralik, by zawęzić odpowiedzi">Opis diagramu (GitHub) ↗</a></p>${pathHtml(steps, byId, ans, state, vis, adv)}</section>
          <div>
            <section class="kv3-sec" data-section="szuflady" aria-label="Odpowiedzi tekstu">
              <p class="kv3-lab">Odpowiedzi tekstu${scope}<span class="r">${stepObj || secObj ? '<button type="button" class="kv3-all" data-step="">pokaż wszystkie</button>' : `wszystkie ${order.length}`}</span></p>
              ${cardHtml(card)}
              <div class="kv3-tally">${ANSWERS.map((a) => `<span data-count="${esc(a)}"><span class="kv3-sw ${a === '?' ? 'Q' : a}"></span><b>${t[a]}</b> ${ANSWER_PL[a].toLowerCase()}</span>`).join('')}<span data-count="veto"><span class="kv3-vt">weto</span> <b>${t.vetoAnswered}</b> z ${t.vetoAll} z odpowiedzią</span></div>
              ${drawersHtml(ids, byId, ans, state)}
            </section>
            <div class="kv3-detail-slot" aria-live="polite">${detailHtml(byId[state.sel], answerOf(ans, state.sel), steps, order)}</div>
          </div>
        </div>
      </div>`;
    }
    draw();

    container.onclick = (ev) => {
      const tEl = ev.target;
      const go = tEl.closest('[data-go]');
      if (go) {
        if (go.dataset.go) { state.sel = go.dataset.go; draw(); focusDetail(); }
        return;
      }
      const ex = tEl.closest('[data-exp]');
      if (ex) {
        const k = ex.dataset.exp;
        const st0 = steps.find((s) => s.key === k);
        state.exp = { ...state.exp, [k]: !nodeOpen(st0, state) };
        draw();
        return;
      }
      const more = tEl.closest('[data-more]');
      if (more) {
        const a = more.dataset.more;
        state.open = { ...state.open, [a]: !state.open[a] };
        draw();
        return;
      }
      const q = tEl.closest('[data-id]');
      if (q) { state.sel = q.dataset.id; state.card = prefixOf(q.dataset.id); draw(); focusDetail(); return; }
      const sec = tEl.closest('[data-sec]');
      if (sec) {
        const key = sec.dataset.sec || null;
        state.section = key && state.section !== key ? key : null;
        state.step = null;
        state.open = {};
        if (key) state.card = key;
        draw();
        return;
      }
      const st = tEl.closest('[data-step]');
      if (st) toggleStep(st.dataset.step || null);
    };
    container.onkeydown = (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('.kv3-node')) {
        ev.preventDefault();
        toggleStep(ev.target.dataset.step);
      }
    };
    function toggleStep(key) {
      state.step = key && state.step !== key ? key : null;
      state.section = null;
      state.open = {};
      const stepObj = steps.find((s) => s.key === state.step);
      const p = stepSection(stepObj);
      if (p) state.card = p;
      draw();
    }
    function focusDetail() {
      const d = container.querySelector('.kv3-det');
      if (d && d.scrollIntoView && doc && doc.defaultView) {
        const r = d.getBoundingClientRect();
        const h = doc.defaultView.innerHeight || 0;
        if (r.top > h - 60 || r.bottom < 0) d.scrollIntoView({ block: 'nearest' });
      }
    }
    return container.querySelector('[data-v3-view]');
  }

  const api = { CIVS, CIV_LETTER, ANSWERS, RULE_ORIGIN, FIG1, SECTIONS, MIN_SECTION_ANSWERS, DRAWER_LIMIT, answerOf, buildSteps, drawers, drawerLimit, tally, visited, sectionAdvantage, sectionAdvantages, stepSection, render };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ResultViewV3 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
