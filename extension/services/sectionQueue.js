// Koneczny Civilization Analyzer — kolejka działów ze źródłami (Paweł 2026-12-19, makieta G).
//
// Czyste funkcje bez DOM (testy jednostkowe w Node). Panel (content.js) trzyma tablicę wierszy, po jednym
// na dział, i po każdym kliknięciu albo wyniku z service workera pyta ten moduł, co dalej.
//
// Tryby wiersza:
//   edit   – czeka na źródło: pole do wklejenia linku + sugestie, przycisk „Zapisz”
//   saved  – gotowy do startu: źródła zablokowane („Edytuj”), przycisk „Start” (albo „Do kolejki”, gdy coś już trwa)
//   queued – w kolejce (numer miejsca), przycisk wyłączony
//   run    – ładowanie (jedno zapytanie do Gemini dla tego działu)
//   done   – ✓, przycisk „N z M z cytatem ▸” rozwija odpowiedzi
//   error  – błąd zapytania, przycisk „Ponów”
(function (root) {
  'use strict';

  const PARALLEL = 2; // jak dotąd: najwyżej 2 zapytania naraz (limit darmowego klucza Gemini)
  const MODES = Object.freeze(['edit', 'saved', 'queued', 'run', 'done', 'error']);
  /** Nazwy działów w panelu: Quincunx nazywamy „Pięciomian” (Paweł 2026-12-19). */
  const NAME_OVERRIDE = { QX: { pl: 'Pięciomian', en: 'Quincunx (five categories)' } };

  /** Wiersze z listy stwierdzeń v3: dział = prefiks identyfikatora (TP, PP, QX, ET, SD, US, CZ). */
  function createRows(statements, savedSources = null) {
    const rows = [];
    for (const st of statements || []) {
      if (!st || !st.id || !st.wyznacznik) continue;
      const prefix = String(st.id).split('-')[0];
      let r = rows.find((x) => x.prefix === prefix);
      if (!r) {
        rows.push((r = { prefix, task: `v3:${prefix}`, name: st.wyznacznik, count: 0, mode: 'edit', srcs: [], input: '', pos: 0, answers: null, answered: 0, error: null, srcReport: null }));
      }
      r.count += 1;
    }
    if (savedSources && typeof savedSources === 'object') {
      for (const r of rows) {
        const list = Array.isArray(savedSources[r.prefix]) ? savedSources[r.prefix] : [];
        r.srcs = list.filter((s) => s && s.label && (s.url || s.text)).map((s) => ({ ...s }));
      }
    }
    return rows;
  }

  function displayName(row, lang = 'pl') {
    const o = NAME_OVERRIDE[row.prefix];
    return o ? o[lang === 'en' ? 'en' : 'pl'] : row.name;
  }

  const isBusy = (rows) => rows.some((r) => r.mode === 'run' || r.mode === 'queued');
  const allDone = (rows) => rows.length > 0 && rows.every((r) => r.mode === 'done');
  const doneRows = (rows) => rows.filter((r) => r.mode === 'done');
  /** Działy, które „Analizuj wszystkie” wyśle: jeszcze nie gotowe i nie w toku. */
  const pendingRows = (rows) => rows.filter((r) => r.mode === 'edit' || r.mode === 'saved' || r.mode === 'error');

  function nextPos(rows) {
    return rows.reduce((m, r) => Math.max(m, r.pos || 0), 0) + 1;
  }

  /** Dodanie źródła do działu (bez duplikatów po adresie albo nazwie). Zwraca true, gdy dodano. */
  function addSource(row, src) {
    if (!src || !src.label) return false;
    if (row.srcs.some((s) => (src.url && s.url === src.url) || s.label === src.label)) return false;
    row.srcs.push({ ...src });
    return true;
  }

  function removeSource(row, idx) {
    if (row.mode !== 'edit') return false;
    row.srcs.splice(idx, 1);
    return true;
  }

  /** „Zapisz”: edit → saved. */
  function save(row) {
    if (row.mode !== 'edit') return false;
    row.mode = 'saved';
    return true;
  }

  /** „Edytuj”: saved / queued → edit (dział w kolejce wypada z kolejki). */
  function edit(row) {
    if (row.mode !== 'saved' && row.mode !== 'queued') return false;
    row.mode = 'edit';
    row.pos = 0;
    return true;
  }

  /** „Start” / „Do kolejki” / „Ponów”: saved / error (albo edit przy „Analizuj wszystkie”) → queued. */
  function enqueue(rows, row) {
    if (!['saved', 'error', 'edit'].includes(row.mode)) return false;
    row.mode = 'queued';
    row.pos = nextPos(rows);
    row.error = null;
    return true;
  }

  /** „Analizuj wszystkie” / „Dodaj pozostałe do kolejki”: wszystkie nie gotowe i nie w toku → kolejka. */
  function enqueueAll(rows) {
    let n = 0;
    for (const r of pendingRows(rows)) if (enqueue(rows, r)) n += 1;
    return n;
  }

  /** Wiersze do uruchomienia teraz (najstarsze w kolejce, aż do PARALLEL w toku). */
  function toLaunch(rows, parallel = PARALLEL) {
    const running = rows.filter((r) => r.mode === 'run').length;
    const free = Math.max(0, parallel - running);
    return rows.filter((r) => r.mode === 'queued').sort((a, b) => a.pos - b.pos).slice(0, free);
  }

  function markRun(row) {
    if (row.mode !== 'queued') return false;
    row.mode = 'run';
    return true;
  }

  function markDone(row, data) {
    row.mode = 'done';
    row.pos = 0;
    row.answers = (data && data.answers) || {};
    row.data = data || null;
    row.answered = Object.values(row.answers).filter((a) => a && a.odp && a.odp !== '?').length;
    row.srcReport = (data && data.sources) || null;
    row.error = null;
  }

  function markError(row, message) {
    row.mode = 'error';
    row.pos = 0;
    row.error = String(message || 'błąd');
  }

  /** Stop: zapytania w toku i kolejka wracają do „gotowy do startu”; gotowe działy zostają. */
  function stopAll(rows) {
    const cut = [];
    for (const r of rows) {
      if (r.mode === 'run' || r.mode === 'queued') {
        if (r.mode === 'run') cut.push(r);
        r.mode = 'saved';
        r.pos = 0;
      }
    }
    return cut;
  }

  /** Numer miejsca w kolejce (1 = następny). */
  function queuePlace(rows, row) {
    if (row.mode !== 'queued') return 0;
    return rows.filter((r) => r.mode === 'queued' && r.pos < row.pos).length + 1;
  }

  /**
   * Przycisk wiersza: { action, kind, label, disabled }.
   * kind: ghost (Zapisz), primary (Start / Do kolejki / Ponów), off (W kolejce / Analizuje…), link (odpowiedzi).
   */
  function buttonFor(rows, row, lang = 'pl') {
    const en = lang === 'en';
    const busy = isBusy(rows);
    switch (row.mode) {
      case 'edit': return { action: 'save', kind: 'ghost', label: en ? 'Save' : 'Zapisz', disabled: false };
      case 'saved': return busy
        ? { action: 'enqueue', kind: 'primary', label: en ? 'Add to queue' : 'Do kolejki', disabled: false }
        : { action: 'enqueue', kind: 'primary', label: 'Start', disabled: false };
      case 'queued': return { action: null, kind: 'off', label: en ? 'Queued' : 'W kolejce', disabled: true };
      case 'run': return { action: null, kind: 'off', label: en ? 'Analysing…' : 'Analizuje…', disabled: true };
      case 'error': return { action: 'enqueue', kind: 'primary', label: en ? 'Retry' : 'Ponów', disabled: false };
      default: return { action: 'toggle', kind: 'link', label: en ? `${row.answered} of ${row.count} quoted` : `${row.answered} z ${row.count} z cytatem`, disabled: false };
    }
  }

  /** Etykieta stanu obok nazwy działu. */
  function statusFor(rows, row, lang = 'pl') {
    const en = lang === 'en';
    switch (row.mode) {
      case 'edit': return en ? 'waiting for a source' : 'czeka na źródło';
      case 'saved': return en ? 'ready to start' : 'gotowy do startu';
      case 'queued': return `${en ? 'queued' : 'w kolejce'} · ${queuePlace(rows, row)}.`;
      case 'run': return en ? 'loading' : 'ładowanie';
      case 'error': return en ? 'error' : 'błąd';
      default: return en ? 'done' : 'gotowe';
    }
  }

  /** Stan dla głowy i panelu (analysisSession.STATES) z wierszy: running / done / stopped / error / idle. */
  function sessionState(rows, { stopped = false } = {}) {
    if (isBusy(rows)) return 'running';
    if (allDone(rows)) return 'done';
    if (rows.some((r) => r.mode === 'error')) return 'error';
    if (stopped) return 'stopped';
    return 'idle';
  }

  /** Źródła działów do zapamiętania (bez wyników): { TP: [{label,url}|{label,text}], … }. */
  function sourcesSnapshot(rows) {
    const out = {};
    for (const r of rows) if (r.srcs.length) out[r.prefix] = r.srcs.map((s) => (s.url ? { label: s.label, url: s.url } : { label: s.label, text: s.text }));
    return out;
  }

  const api = {
    PARALLEL, MODES, createRows, displayName, isBusy, allDone, doneRows, pendingRows,
    addSource, removeSource, save, edit, enqueue, enqueueAll, toLaunch, markRun, markDone, markError,
    stopAll, queuePlace, buttonFor, statusFor, sessionState, sourcesSnapshot,
  };
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  if (root) root.KonecznySections = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
