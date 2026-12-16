/*
 * Algorytm Konecznego 3.0 — widok odpowiedzi v3 w dashboardzie (wariant A, wybór Pawła 2026-12-16).
 *
 * Makieta: https://claude.ai/artifact/3wxDMV9sN3MfnyniGusABD (A · Dwa panele obok siebie).
 * Pod sekcją „Cywilizacja” z v2 stoją obok siebie:
 *   - ścieżka diagramu przepływu: węzły rys. 1 (Q1–Q8) i kroki rys. 2, przy każdym koraliki jego pytań;
 *     węzły, przez które przeszedł klasyfikator (result.path), są podświetlone;
 *   - cztery szuflady odpowiedzi: prawda, mieszanka, fałsz, nieznane; klik w krok zawęża je do tego kroku;
 *   - pod szufladami szczegóły pytania: cytat za i przeciw, wzorzec, wiersz tablicy (7 cywilizacji i weta),
 *     krok diagramu, źródło i znacznik reguły spoza Konecznego.
 * Widok nie liczy werdyktu: pokazuje odpowiedzi tekstu na 131 stwierdzeń (decyzja Pawła 2026-12-10).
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
  const CIV_SHORT = { latin: 'Łac', byzantine: 'Biz', turanian: 'Tur', jewish: 'Żyd', brahmin: 'Bram', arab: 'Arab', chinese: 'Chiń' };
  const ANSWERS = ['T', 'P', 'F', '?'];
  const ANSWER_PL = { T: 'Prawda', P: 'Mieszanka', F: 'Fałsz', '?': 'Nieznane' };
  const ANSWER_GLYPH = { T: '✓', P: '', F: '✕', '?': '?' };
  const VALUE_PL = { T: 'tak', F: 'nie', P: 'częśc.', '?': '?' };
  /** Reguły spoza Konecznego (docs/v3/reguly/uzupelnienia.md; te same napisy co w resultCardV3.js). */
  const RULE_ORIGIN = { 'ET-19': 'poprawka Pawła', 'QX-07': 'etyka katolicka', 'SD-08': 'reguła Pawła' };

  /**
   * Węzły rys. 1 w kolejności diagramu (docs/v3/diagram/przeplyw.md; te same id co w konecznyModelV3.figure1),
   * potem kroki rys. 2 (konecznyModelV3.dominance) i pytania bez własnego kroku (sprawdzane tylko jako weta, W0).
   */
  const FIG1 = [
    { node: 'Q1', ids: ['QX-13'], label: 'Jedna metoda we wszystkich działach?' },
    { node: 'Q2', ids: ['SD-11', 'PP-08'], label: 'Prawo religijne obejmuje całe życie?' },
    { node: 'Q2a', ids: ['PP-18'], label: 'Autonomia kast?' },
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
    { node: 'W0', step: null, label: 'Quincunx (tylko weta)', f: (id) => id.startsWith('QX-') },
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

  // ───────────── HTML ─────────────
  const CSS = `
.kv3{container-type:inline-size;font-family:Inter,system-ui,-apple-system,sans-serif;color:#e2e8f0;--T:#10b981;--F:#cbd5e1;--veto:#f43f5e;--acc:#818cf8;--sky:#38bdf8;--line:rgba(255,255,255,.1)}
.kv3 *{box-sizing:border-box;min-width:0}
.kv3 button{font-family:inherit;color:inherit}
.kv3 :focus-visible{outline:2px solid var(--sky);outline-offset:2px}
.kv3-ga{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:12px}
@container (max-width:720px){.kv3-ga{grid-template-columns:minmax(0,1fr)}}
.kv3-sec{background:#0f172a;border:1px solid var(--line);border-radius:12px;padding:14px}
.kv3-lab{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#94a3b8;display:flex;align-items:center;gap:8px;margin:0 0 10px}
.kv3-lab .r{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:500;color:#64748b}
.kv3-tally{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;margin:0 0 10px}
.kv3-sw{display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:-1px;margin-right:5px}
.kv3-sw.T{background:var(--T)}.kv3-sw.F{background:var(--F)}.kv3-sw.P{background:linear-gradient(135deg,var(--T) 50%,var(--F) 50%)}.kv3-sw.Q{border:1.5px dashed #94a3b8}
.kv3-vt{font-size:11px;font-weight:700;color:var(--veto);border:1px solid var(--veto);border-radius:4px;padding:0 5px;white-space:nowrap}
.kv3-ro{font-size:11px;font-weight:700;color:#1c1300;background:#f59e0b;border-radius:4px;padding:0 6px;white-space:nowrap}
.kv3-id{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#94a3b8;white-space:nowrap}
.kv3-a{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;white-space:nowrap;padding:2px 9px 2px 3px;border-radius:20px;border:1.5px solid transparent}
.kv3-a i{font-style:normal;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;font-size:10px;flex:none}
.kv3-a.T{color:var(--T);border-color:var(--T)}.kv3-a.T i{background:var(--T);color:#04261b}
.kv3-a.F{color:var(--F);border-color:var(--F)}.kv3-a.F i{background:var(--F);color:#0f172a}
.kv3-a.P{color:#e2e8f0;border-color:var(--T)}.kv3-a.P i{background:linear-gradient(135deg,var(--T) 50%,var(--F) 50%)}
.kv3-a.Q{color:#94a3b8;border:1.5px dashed #475569}.kv3-a.Q i{border:1.5px dashed #94a3b8}
.kv3-path{position:relative;padding-left:40px}
.kv3-path:before{content:"";position:absolute;left:15px;top:14px;bottom:14px;width:2px;background:rgba(255,255,255,.12)}
.kv3-fig{font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin:10px 0 4px -40px}
.kv3-node{position:relative;padding:6px 6px 8px;border-radius:8px;margin-bottom:3px;cursor:pointer;border:1px solid transparent}
.kv3-node:hover{background:rgba(255,255,255,.04)}
.kv3-node[aria-pressed=true]{border-color:var(--acc);background:rgba(129,140,248,.08)}
.kv3-dm{position:absolute;left:-40px;top:4px;width:32px;height:32px;display:grid;place-items:center}
.kv3-dm b{width:22px;height:22px;transform:rotate(45deg);border:2px solid #94a3b8;background:#0f172a;display:block}
.kv3-dm.k b{transform:none;border-radius:5px}
.kv3-node.on .kv3-dm b{border-color:var(--sky);background:#0c4a6e}
.kv3-dm em{position:absolute;font-style:normal;font-size:9px;font-weight:700}
.kv3-nt{font-size:13px;font-weight:600}
.kv3-nt small{color:#64748b;font-weight:500}
.kv3-nt .on{color:var(--sky);font-weight:700}
.kv3-beads{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.kv3-bead{min-width:28px;height:26px;border-radius:13px;padding:0 6px;display:grid;place-items:center;font-size:10px;font-weight:700;cursor:pointer;border:1.5px dashed #475569;background:none;color:#94a3b8;font-family:ui-monospace,monospace}
.kv3-bead.T{background:var(--T);border:1.5px solid var(--T);color:#04261b}
.kv3-bead.F{background:var(--F);border:1.5px solid var(--F);color:#0f172a}
.kv3-bead.P{background:linear-gradient(135deg,var(--T) 50%,var(--F) 50%);border:1.5px solid var(--T);color:#04261b}
.kv3-bead.v{box-shadow:0 0 0 2px #0f172a,0 0 0 3.5px var(--veto)}
.kv3-bead[aria-pressed=true]{outline:2px solid var(--sky);outline-offset:3px}
.kv3-dw{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@container (max-width:420px){.kv3-dw{grid-template-columns:minmax(0,1fr)}}
.kv3-drw{background:#162033;border-radius:10px;padding:10px;border-top:3px solid var(--line)}
.kv3-drw.T{border-top-color:var(--T)}.kv3-drw.F{border-top-color:var(--F)}.kv3-drw.P{border-top-color:#64d5b0}.kv3-drw.Q{border-top:3px dashed #475569}
.kv3-drw h4{margin:0;font-size:14px;display:flex;align-items:center;gap:7px}
.kv3-drw h4 b{margin-left:auto;font-size:18px;font-variant-numeric:tabular-nums}
.kv3-qc{display:block;width:100%;text-align:left;background:#0f172a;border:1px solid var(--line);border-radius:8px;padding:8px;margin-top:8px;cursor:pointer;font-size:13px;line-height:1.4}
.kv3-qc:hover{border-color:var(--acc)}
.kv3-qc.v{border-left:3px solid var(--veto)}
.kv3-qc[aria-pressed=true],.kv3-qchip[aria-pressed=true]{border-color:var(--sky);box-shadow:0 0 0 1px var(--sky)}
.kv3-qc .m{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}
.kv3-qchips{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.kv3-qchip{font-family:ui-monospace,monospace;font-size:11px;padding:3px 6px;min-height:26px;border-radius:4px;border:1px dashed #475569;background:none;cursor:pointer;color:#94a3b8}
.kv3-qchip.v{border:1px solid var(--veto);color:#fda4af}
.kv3-empty{font-size:12px;color:#64748b;margin:8px 0 0}
.kv3-det{background:#0f172a;border:1px solid var(--acc);border-radius:12px;padding:14px;margin-top:12px}
.kv3-det h4{font-size:16px;margin:4px 0 6px;line-height:1.25}
.kv3-det .dl{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#94a3b8;margin:12px 0 3px}
.kv3-det p{margin:0;font-size:13.5px;line-height:1.5}
.kv3-zp{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:4px}
.kv3-q{border:1px solid rgba(16,185,129,.45);border-radius:8px;padding:8px 10px;font-size:13.5px}
.kv3-q.c{border-color:rgba(203,213,225,.4)}
.kv3-q small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--T);margin-bottom:3px}
.kv3-q.c small{color:var(--F)}
.kv3-q span{color:#94a3b8}
.kv3-cv{width:100%;border-collapse:collapse;font-size:12px}
.kv3-cv th,.kv3-cv td{border:1px solid var(--line);padding:4px 2px;text-align:center}
.kv3-cv th{color:#94a3b8;font-weight:600}
.kv3-cv td.vx{background:rgba(244,63,94,.12);color:#fda4af;font-weight:700}
.kv3-rail{display:flex;flex-wrap:wrap;gap:3px}
.kv3-rail span{font-size:11px;padding:2px 6px;border:1px solid var(--line);border-radius:4px;color:#64748b}
.kv3-rail span.on{background:var(--acc);border-color:var(--acc);color:#0b1120;font-weight:700}
.kv3-src{font-size:12px;color:#a5b4fc}
.kv3-nav{display:flex;gap:8px;margin-top:12px}
.kv3-nav button{min-height:36px;padding:4px 14px;border-radius:8px;border:1px solid var(--line);background:#162033;cursor:pointer;font-size:13px}
.kv3-nav button.pri{background:#6366f1;border-color:#6366f1;color:#fff}
.kv3-nav button:disabled{opacity:.4;cursor:default}
.kv3-all{font-family:inherit;font-size:11px;padding:2px 8px;border-radius:6px;border:1px solid var(--line);background:#162033;cursor:pointer;color:#e2e8f0}
`;

  const badge = (odp) => `<span class="kv3-a ${odp === '?' ? 'Q' : odp}" data-answer="${esc(odp)}"><i>${ANSWER_GLYPH[odp]}</i>${ANSWER_PL[odp]}</span>`;
  const vetoTag = (s) => (hasVeto(s) ? `<span class="kv3-vt">weto ${esc(vetoCivs(s).map((c) => CIV_SHORT[c]).join(' '))}</span>` : '');
  const originTag = (id) => (RULE_ORIGIN[id] ? `<span class="kv3-ro v3-rule-origin">${esc(RULE_ORIGIN[id])}</span>` : '');
  const shortTitle = (t) => String(t || '').replace(/\s*\([^)]*\)/g, '').split(/[:;]| — | – /)[0].trim().replace(/\.$/, '');

  function pathHtml(steps, byId, answers, state, vis) {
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
      return `${head}<div class="kv3-node${on ? ' on' : ''}" data-step="${esc(st.key)}" data-node="${esc(st.node)}" data-visited="${on}" role="button" tabindex="0" aria-pressed="${state.step === st.key}"><span class="kv3-dm${st.fig === 1 ? '' : ' k'}"><b></b><em>${esc(st.node)}</em></span><div class="kv3-nt">${esc(st.label)} <small>· ${answered}/${st.ids.length}</small>${on ? ' <span class="on">· ścieżka tekstu</span>' : ''}</div><div class="kv3-beads">${beads}</div></div>`;
    }).join('')}</div>`;
  }

  function drawersHtml(ids, byId, answers, state) {
    const d = drawers(ids, answers);
    return `<div class="kv3-dw">${ANSWERS.map((a) => {
      const list = d[a];
      let body;
      if (!list.length) body = '<p class="kv3-empty">Brak.</p>';
      else if (a === '?') body = `<div class="kv3-qchips">${list.map((id) => `<button type="button" class="kv3-qchip${hasVeto(byId[id]) ? ' v' : ''}" data-id="${esc(id)}" aria-pressed="${state.sel === id}" title="${esc(byId[id] && byId[id].pytanie_do_tekstu)}">${esc(id)}</button>`).join('')}</div>`;
      else body = list.map((id) => `<button type="button" class="kv3-qc${hasVeto(byId[id]) ? ' v' : ''}" data-id="${esc(id)}" aria-pressed="${state.sel === id}"><span class="kv3-id">${esc(id)}</span> ${esc(byId[id] && byId[id].pytanie_do_tekstu)}<span class="m">${vetoTag(byId[id])}${originTag(id)}</span></button>`).join('');
      return `<div class="kv3-drw ${a === '?' ? 'Q' : a}" data-drawer="${esc(a)}"><h4><span class="kv3-sw ${a === '?' ? 'Q' : a}"></span>${ANSWER_PL[a]}<b>${list.length}</b></h4>${body}</div>`;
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
      <p class="dl">Krok diagramu</p><div class="kv3-rail">${[...new Set(steps.map((x) => x.node))].map((n) => `<span class="${st && st.node === n ? 'on' : ''}">${esc(n)}</span>`).join('')}</div>${st ? `<p style="font-size:12px;color:#94a3b8;margin-top:4px">${esc(st.label)}</p>` : ''}
      <p class="dl">Źródło</p><p class="kv3-src">${esc(s.zrodlo)}</p>
      ${s.uwaga ? `<p class="dl">Uwaga</p><p style="font-size:12.5px;color:#cbd5e1">${esc(s.uwaga)}</p>` : ''}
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
    const state = { step: null, sel: (opts && opts.selected && byId[opts.selected]) ? opts.selected : (firstAnswered || null) };
    const t = tally(stmts, ans);
    const doc = container.ownerDocument;

    function draw() {
      const stepObj = steps.find((s) => s.key === state.step);
      const ids = stepObj ? stepObj.ids : order;
      container.innerHTML = `<style>${CSS}</style><div class="kv3" data-v3-view data-answered="${order.length - t['?']}">
        <div class="kv3-ga">
          <section class="kv3-sec" data-section="sciezka" aria-label="Ścieżka diagramu"><p class="kv3-lab">Ścieżka diagramu przepływu <span class="r">kliknij krok lub koralik</span></p>${pathHtml(steps, byId, ans, state, vis)}</section>
          <div>
            <section class="kv3-sec" data-section="szuflady" aria-label="Odpowiedzi tekstu">
              <p class="kv3-lab">Odpowiedzi tekstu${stepObj ? ` · ${esc(stepObj.node)} ${esc(stepObj.label)}` : ''}<span class="r">${stepObj ? '<button type="button" class="kv3-all" data-step="">pokaż wszystkie</button>' : `wszystkie ${order.length}`}</span></p>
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
      const q = tEl.closest('[data-id]');
      if (q) { state.sel = q.dataset.id; draw(); focusDetail(); return; }
      const st = tEl.closest('[data-step]');
      if (st) {
        const key = st.dataset.step || null;
        state.step = state.step === key ? null : key;
        draw();
      }
    };
    container.onkeydown = (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('.kv3-node')) {
        ev.preventDefault();
        const key = ev.target.dataset.step;
        state.step = state.step === key ? null : key;
        draw();
      }
    };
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

  const api = { CIVS, ANSWERS, RULE_ORIGIN, FIG1, answerOf, buildSteps, drawers, tally, visited, render };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ResultViewV3 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
