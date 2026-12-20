// Koneczny Civilization Analyzer - Content Script

(function () {
  if (document.getElementById('koneczny-extension-root')) return;

  const root = document.createElement('div');
  root.id = 'koneczny-extension-root';

  // ── Pozycja i widoczność pływającej głowy (przesuwanie w pionie, ukrywanie) ──
  const ROOT_FONT = 'font-family:system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;';
  const Fab = globalThis.KonecznyFab;
  const FAB_DEFAULT_BOTTOM = Fab.DEFAULT_BOTTOM;
  let fabBottom = FAB_DEFAULT_BOTTOM;

  function clampFabBottom(value) {
    return Fab.clampFabBottom(value, window.innerHeight);
  }

  // Przywraca zwykłe (zadokowane) położenie kontenera z zapamiętaną wysokością głowy.
  function dockRoot() {
    root.style.cssText = `position:fixed;bottom:${clampFabBottom(fabBottom)}px;right:24px;z-index:999999;${ROOT_FONT}`;
  }

  dockRoot();
  document.body.appendChild(root);

  const shadow = root.attachShadow({ mode: 'open' });

  const css = `
    :host {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      box-sizing: border-box;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    /* Motyw niebieski (Paweł 2026-12-19): nadpisuje zmienne; domyślne czarno-żółte siedzą w fallbackach var(--kz-*, #…) */
    :host([data-theme="blue"]) {
      --kz-bg: #0b1220; --kz-s1: #0f1a2e; --kz-s2: #16233b; --kz-line: #22324d; --kz-line2: #2a3d5c;
      --kz-fab: #0c1526; --kz-foot: #0c1526; --kz-spin: #1e3a5f;
      --kz-acc: #60a5fa; --kz-acc2: #93c5fd; --kz-acc3: #bfdbfe; --kz-accbg: #1e3a5f; --kz-accdk: #1d4ed8; --kz-acc-rgb: 96,165,250;
      --kz-muted: #9fb0c8; --kz-muted2: #8a9bb5; --kz-fg: #f1f5f9;
    }

    *, *::before, *::after { box-sizing: inherit; }

    /* ── Floating Button ── */
    .fab {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: var(--kz-fab,#18181b);
      color: #fff;
      border: 2px solid #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 14px rgba(0,0,0,0.25), 0 1px 3px rgba(0,0,0,0.15);
      transition: transform .2s ease, box-shadow .2s ease;
      overflow: hidden;
      padding: 0;
    }
    .fab:hover {
      transform: scale(1.08);
      box-shadow: 0 6px 20px rgba(0,0,0,0.3), 0 2px 6px rgba(0,0,0,0.15);
    }
    .fab-wrap {
      position: relative;
      width: 52px;
      height: 52px;
    }
    .fab-wrap.is-hidden { display: none; }
    .fab {
      cursor: grab;
      touch-action: none;
      user-select: none;
    }
    .fab.dragging,
    .fab.dragging:hover {
      cursor: grabbing;
      transform: scale(1.04);
      transition: none;
    }
    .fab-hide {
      position: absolute;
      top: -6px;
      left: -6px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--kz-fab,#18181b);
      border: 1.5px solid #fff;
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0;
      transition: opacity .15s ease;
      box-shadow: 0 1px 4px rgba(0,0,0,0.3);
    }
    .fab-hide svg {
      width: 11px;
      height: 11px;
      stroke: #fff;
      stroke-width: 3;
      stroke-linecap: round;
    }
    .fab-wrap:hover .fab-hide,
    .fab-hide:focus-visible { opacity: 1; }
    @media (hover: none) {
      .fab-hide { opacity: 1; }
    }
    .fab-toast {
      position: absolute;
      right: 0;
      bottom: 0;
      width: 260px;
      background: var(--kz-fab,#18181b);
      color: #f8fafc;
      font-size: 12px;
      line-height: 1.4;
      padding: 8px 12px;
      border-radius: 8px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.25);
    }
    .fab-toast[hidden] { display: none; }
    .fab img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 50%;
      display: block;
    }

    /* ── Stan analizy na głowie: znaczek + przycisk Stop / Uruchom ponownie obok ── */
    .fab-badge {
      position: absolute;
      right: -3px;
      bottom: -3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 2px solid #fff;
      color: #fff;
      font-size: 11px;
      font-weight: 900;
      line-height: 16px;
      text-align: center;
      pointer-events: none;
      box-shadow: 0 1px 4px rgba(0,0,0,0.3);
    }
    .fab-badge[hidden] { display: none; }
    .fab-badge[data-badge="running"] { background: var(--kz-acc,#fbbf24); color: #111; }
    .fab-badge[data-badge="done"] { background: #059669; }
    .fab-badge[data-badge="stopped"] { background: #52525b; }
    .fab-badge[data-badge="error"] { background: #dc2626; }
    .fab-wrap[data-state="running"] .fab { border-color: #dc2626; }
    .fab-action {
      position: absolute;
      right: 62px;
      top: 50%;
      transform: translateY(-50%);
      white-space: nowrap;
      border: 2px solid #fff;
      border-radius: 999px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
      color: #fff;
      box-shadow: 0 4px 14px rgba(0,0,0,0.25);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .fab-action[hidden] { display: none; }
    .fab-action[data-action="stop"] { background: #dc2626; }
    .fab-action[data-action="stop"]:hover { background: #b91c1c; }
    .fab-action[data-action="restart"] { background: var(--kz-acc,#fbbf24); color: #111; }
    .fab-action[data-action="restart"]:hover { background: var(--kz-acc2,#fcd34d); }
    .fab-action .fab-action-note { font-size: 10.5px; font-weight: 600; opacity: .9; }
    .fab-action:focus-visible, .kz-btn:focus-visible { outline: 3px solid var(--kz-acc,#fbbf24); outline-offset: 2px; }

    /* Paski stanu w panelu */
    .kz-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin: 0 0 12px;
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 12.5px;
      line-height: 1.4;
    }
    .kz-bar-running, .kz-bar-done { background: var(--kz-s1,#151517); border: 1px solid var(--kz-line,#2a2a2e); color: #d4d4d8; }
    .kz-btn {
      border: none;
      border-radius: 8px;
      padding: 8px 14px;
      min-height: 36px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      color: #111;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
      font-family: inherit;
    }
    .kz-btn small { font-size: 10.5px; font-weight: 600; opacity: .8; }
    .kz-btn-stop { background: transparent; border: 1px solid #f87171; color: #fca5a5; border-radius: 999px; padding: 8px 16px; }
    .kz-btn-stop:hover { background: rgba(248,113,113,.12); }
    .kz-btn-stop i { width: 9px; height: 9px; background: #f87171; border-radius: 2px; display: inline-block; }
    .kz-btn-run { background: var(--kz-acc,#fbbf24); color: #111; }
    .kz-btn-run:hover { background: var(--kz-acc2,#fcd34d); }
    .kz-btn-quiet { background: transparent; color: var(--kz-fg,#f4f4f5); border: 1px solid var(--kz-line2,#3f3f46); }
    .kz-btn-quiet:hover { background: var(--kz-s2,#1d1d20); }
    .kz-state-card {
      margin: 15px;
      padding: 18px;
      border-radius: 12px;
      background: var(--kz-s1,#151517);
      border: 1px solid var(--kz-line,#2a2a2e);
      color: #d4d4d8;
      font-size: 13px;
      line-height: 1.5;
    }
    .kz-state-card h3 { margin: 0 0 8px; font-size: 15px; color: #fff; }
    .kz-state-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }

    /* ── Analiza w toku: postęp 7 zapytań (po jednym na wyznacznik) ── */
    .kz-run { display: grid; grid-template-columns: 340px minmax(0, 1fr); border: 1px solid var(--kz-line,#2a2a2e); border-radius: 12px; overflow: hidden; background: var(--kz-bg,#0b0b0c); }
    .kz-run-left { padding: 26px 26px 22px; border-right: 1px solid var(--kz-line,#2a2a2e); display: flex; flex-direction: column; gap: 18px; }
    .kz-run-who { display: flex; align-items: center; gap: 14px; }
    .kz-run-who img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; filter: grayscale(100%) contrast(120%) brightness(.9); display: block; }
    .kz-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--kz-acc,#fbbf24); }
    .kz-lab { font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--kz-muted,#a1a1aa); }
    .kz-run-timer { display: block; font: 500 26px ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--kz-fg,#f4f4f5); margin-top: 3px; }
    .kz-serif { font-family: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif; }
    /* Stała wysokość: zmiana zdania (1–3 wiersze) nie przesuwa paska postępu ani Stop */
    .kz-run-said { font-size: 24px; line-height: 30px; height: 90px; color: #fff; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
    .kz-run-sub { font-size: 12.5px; line-height: 18px; height: 18px; color: var(--kz-muted,#a1a1aa); margin-top: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kz-prog-txt { display: flex; justify-content: space-between; font-size: 12px; color: var(--kz-muted,#a1a1aa); margin-bottom: 8px; }
    .kz-prog { height: 3px; background: var(--kz-line,#2a2a2e); border-radius: 2px; overflow: hidden; }
    .kz-prog i { display: block; height: 100%; width: 0; background: var(--kz-acc,#fbbf24); transition: width .3s ease; }
    .kz-run-stop { display: flex; align-items: center; gap: 12px; margin: 0; padding: 0; }
    .kz-run-stop span { font-size: 12px; line-height: 1.4; color: var(--kz-muted,#a1a1aa); flex: 1; }
    /* Prawa kolumna nie rośnie przy rozwiniętych odpowiedziach: wysokość wyznacza lewa kolumna (min. 7 wierszy),
       a odpowiedzi przewijają się w środku. Dzięki temu panel ani przycisk Stop się nie przesuwają. */
    .kz-run-right { padding: 18px 22px; display: flex; flex-direction: column; gap: 2px; contain: size; min-height: 384px; overflow-y: auto; }
    .kz-run-right > * { flex-shrink: 0; }
    .kz-run-right .kz-lab { padding-bottom: 10px; }
    .kz-task { display: flex; align-items: center; gap: 12px; min-height: 42px; padding: 0 12px; border-radius: 8px; font-size: 14px; color: var(--kz-fg,#f4f4f5); }
    .kz-task small { margin-left: auto; font-size: 12px; color: var(--kz-muted,#a1a1aa); }
    .kz-task .ic { width: 18px; height: 18px; flex-shrink: 0; display: grid; place-items: center; }
    .kz-task[data-state="wait"] { color: var(--kz-muted,#a1a1aa); }
    .kz-task[data-state="wait"] .ic::before { content: ""; width: 12px; height: 12px; border: 2px solid #52525b; border-radius: 50%; box-sizing: border-box; }
    .kz-task[data-state="run"] { background: var(--kz-s2,#1d1d20); font-weight: 600; }
    .kz-task[data-state="run"] .ic::before { content: ""; width: 14px; height: 14px; border: 2.5px solid var(--kz-spin,#3f3a2a); border-top-color: var(--kz-acc,#fbbf24); border-radius: 50%; box-sizing: border-box; animation: spin-slow .9s linear infinite; }
    .kz-task[data-state="done"] .ic::before { content: "✓"; color: #a3e635; font-weight: 800; font-size: 15px; }
    .kz-task[data-state="error"] { color: #fca5a5; }
    /* Gotowy wyznacznik: wiersz rozwija odpowiedzi do czytania (reszta widoku postępu bez zmian) */
    .kz-task.kz-task-open { cursor: pointer; }
    .kz-task.kz-task-open:hover { background: var(--kz-s1,#151517); }
    .kz-task.kz-task-open:focus-visible { outline: 2px solid var(--kz-acc,#fbbf24); outline-offset: -2px; }
    .kz-task.kz-task-open small::after { content: " ▸"; color: var(--kz-acc,#fbbf24); }
    .kz-task.kz-task-open[aria-expanded="true"] small::after { content: " ▾"; }
    .kz-ans { margin: 2px 0 6px 42px; padding: 4px 12px 4px 0; max-height: 240px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .kz-ans[hidden] { display: none; }
    .kz-ans-top { display: flex; align-items: baseline; gap: 8px; font-size: 13px; color: var(--kz-fg,#f4f4f5); }
    .kz-ans-chip { flex: 0 0 auto; font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 4px; background: #10b981; color: #04261b; }
    .kz-ans-chip[data-odp="P"] { background: #fbbf24; color: #111; }
    .kz-ans-chip[data-odp="F"] { background: #d4d4d8; color: #111; }
    .kz-ans-id { flex: 0 0 auto; font: 500 11.5px ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--kz-muted,#a1a1aa); white-space: nowrap; }
    .kz-ans-q { margin-top: 3px; font-size: 14px; line-height: 1.4; color: #d4d4d8; }
    .kz-ans-q q { font-style: italic; }
    .kz-ans-pg, .kz-ans-vs { font-size: 11.5px; color: var(--kz-muted,#a1a1aa); font-style: normal; }
    .kz-ans-empty { font-size: 12.5px; color: var(--kz-muted2,#8b8b94); }
    .kz-task[data-state="error"] .ic::before { content: "!"; color: #f87171; font-weight: 900; font-size: 15px; }
    .kz-run-foot { grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; padding: 14px 24px; border-top: 1px solid var(--kz-line,#2a2a2e); background: var(--kz-foot,#101012); }
    .kz-run-foot .kz-serif { font-size: 16px; font-style: italic; color: #d4d4d8; }
    /* ── Działy i źródła (makieta G): wiersz działu z przyciskiem, który zmienia się w miejscu ── */
    .kz-list .kz-run-right { min-height: 600px; gap: 6px; }
    .kz-sec { border-radius: 8px; border: 1px solid var(--kz-line,#2a2a2e); background: var(--kz-s1,#151517); }
    .kz-sec[data-mode="edit"] { background: transparent; border-color: var(--kz-line2,#1f1f23); }
    .kz-sec .kz-task { min-height: 44px; }
    .kz-sec .kz-task:hover { background: transparent; }
    .kz-sec-name { flex: 1; font-weight: 600; color: var(--kz-fg,#f4f4f5); }
    .kz-sec .kz-task small.kz-sec-status { margin-left: 0; color: var(--kz-muted,#a1a1aa); white-space: nowrap; }
    .kz-sec-status[data-mode="saved"], .kz-sec-status[data-mode="queued"], .kz-sec-status[data-mode="run"] { color: var(--kz-acc,#fbbf24) !important; }
    .kz-sec-status[data-mode="done"] { color: #a3e635 !important; }
    .kz-sec-status[data-mode="error"] { color: #fca5a5 !important; }
    .kz-task[data-state="ready"] .ic::before { content: ""; width: 12px; height: 12px; border: 2px solid var(--kz-acc,#fbbf24); background: var(--kz-spin,#3f3a2a); border-radius: 50%; box-sizing: border-box; }
    .kz-sec .kz-task[data-state="wait"] .ic::before { border-style: dashed; border-color: #71717a; }
    .kz-sec .kz-task[data-state="run"] { background: transparent; }
    .kz-sec-btn { min-width: 112px; height: 30px; padding: 0 10px; border-radius: 6px; font: 700 12px Inter, system-ui, sans-serif; cursor: pointer; white-space: nowrap; border: 1px solid #52525b; background: transparent; color: var(--kz-fg,#f4f4f5); }
    .kz-sec-btn[data-kind="primary"] { background: var(--kz-acc,#fbbf24); color: #0b0b0c; border: none; }
    .kz-sec-btn[data-kind="off"] { color: var(--kz-muted2,#8b8b94); border-color: var(--kz-line,#2a2a2e); cursor: default; }
    .kz-sec-btn[data-kind="link"] { min-width: 0; color: #a3e635; border-color: #3f6212; }
    .kz-sec-btn:focus-visible, .kz-sug:focus-visible, .kz-link:focus-visible, .kz-btn-all:focus-visible, .kz-chip-x:focus-visible { outline: 2px solid var(--kz-acc,#fbbf24); outline-offset: 2px; }
    .kz-sec-body { padding: 0 12px 10px 42px; display: flex; flex-direction: column; gap: 8px; }
    .kz-chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; color: var(--kz-muted2,#8b8b94); }
    .kz-chip { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 9px; background: var(--kz-s2,#1d1d20); border: 1px solid #3f3f46; border-radius: 999px; font-size: 11.5px; color: var(--kz-muted,#a1a1aa); max-width: 100%; }
    .kz-chip-src { color: #e4e4e7; padding-right: 4px; }
    .kz-chip-src:not(:has(.kz-chip-x)) { padding-right: 9px; }
    .kz-chip[data-failed="true"] { border-color: #7f1d1d; color: #fca5a5; text-decoration: line-through; }
    .kz-chip-x { width: 18px; height: 18px; border: none; border-radius: 50%; background: transparent; color: var(--kz-muted,#a1a1aa); cursor: pointer; font-size: 13px; line-height: 1; padding: 0; }
    .kz-chip-x:hover { background: #3f3f46; color: #fff; }
    .kz-link { height: 24px; padding: 0 6px; border: none; background: transparent; color: var(--kz-acc,#fbbf24); font: 500 12px Inter, system-ui, sans-serif; cursor: pointer; }
    .kz-src-input { width: 100%; box-sizing: border-box; height: 34px; padding: 0 10px; background: var(--kz-bg,#0b0b0c); border: 1px solid #2f2f35; border-radius: 6px; color: #fff; font: 400 12.5px Inter, system-ui, sans-serif; }
    .kz-src-input:focus { outline: none; border-color: var(--kz-acc,#fbbf24); }
    .kz-sugs { display: flex; flex-wrap: wrap; gap: 6px; }
    .kz-sug { display: inline-flex; align-items: center; gap: 6px; min-height: 26px; padding: 0 10px; border: 1px solid #3f3f46; background: transparent; color: #d4d4d8; border-radius: 999px; font: 500 12px Inter, system-ui, sans-serif; cursor: pointer; text-align: left; }
    .kz-sug span { color: var(--kz-acc,#fbbf24); font-weight: 700; }
    .kz-sug:hover { border-color: var(--kz-acc,#fbbf24); }
    .kz-sec-hint { font-size: 12px; color: var(--kz-muted2,#8b8b94); }
    .kz-sec-err { font-size: 12px; color: #fca5a5; line-height: 1.4; word-break: break-word; }
    .kz-sec .kz-ans { margin: 2px 0 0; padding: 12px 14px; background: var(--kz-bg,#0b0b0c); border: 1px solid var(--kz-line,#2a2a2e); border-radius: 8px; max-height: 320px; }
    .kz-ans-src { font-size: 11.5px; color: var(--kz-muted,#a1a1aa); font-style: normal; }
    .kz-before { display: flex; flex-direction: column; gap: 18px; }
    .kz-fld { display: flex; flex-direction: column; gap: 6px; }
    .kz-fld > span { font-size: 12px; font-weight: 600; color: #d4d4d8; }
    .kz-fld small { font-size: 11.5px; line-height: 1.4; color: var(--kz-muted2,#8b8b94); }
    .kz-phrase { box-sizing: border-box; height: 40px; padding: 0 12px; background: var(--kz-s1,#151517); border: 1px solid #3f3f46; border-radius: 8px; color: #fff; font-size: 18px; }
    .kz-phrase:focus { outline: none; border-color: var(--kz-acc,#fbbf24); }
    .kz-page-card { padding: 8px 10px; background: var(--kz-s1,#151517); border: 1px solid var(--kz-line,#2a2a2e); border-radius: 8px; display: flex; flex-direction: column; gap: 2px; }
    .kz-page-card b { font-size: 13px; font-weight: 500; color: #fff; overflow-wrap: anywhere; }
    .kz-left-hint { font-size: 12.5px; line-height: 1.45; color: var(--kz-muted,#a1a1aa); }
    .kz-btn-all { width: 100%; min-height: 44px; border: none; background: var(--kz-acc,#fbbf24); color: #0b0b0c; border-radius: 999px; font: 700 14px Inter, system-ui, sans-serif; cursor: pointer; }
    .kz-left-err { display: flex; flex-direction: column; gap: 6px; padding: 12px; border: 1px solid #7f1d1d; border-radius: 10px; background: #1a0f10; color: #fecaca; font-size: 12.5px; }
    .kz-left-err b { color: #fca5a5; font-size: 13.5px; }
    .kz-left-err-msg { font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap; word-break: break-word; max-height: 96px; overflow-y: auto; }
    .kz-left-err .kz-btn { justify-content: center; margin-top: 4px; }
    .kz-con-empty { padding: 4px 0; color: var(--kz-muted2,#8b8b94); font-family: Inter, system-ui, sans-serif; }
    .kz-srctab { margin: 0 20px 14px; display: flex; flex-direction: column; gap: 4px; }
    .kz-srctab-row { display: grid; grid-template-columns: minmax(150px, 230px) 80px minmax(0, 1fr) auto; gap: 10px; align-items: center; min-height: 40px; padding: 4px 10px; border-radius: 8px; background: var(--kz-s1,#151517); font-size: 12.5px; }
    .kz-srctab-head { background: transparent; min-height: 0; font-weight: 600; color: var(--kz-muted,#a1a1aa); font-size: 12px; }
    .kz-srctab-name { font-weight: 600; color: var(--kz-fg,#f4f4f5); font-size: 13px; }
    .kz-srctab-n { font: 500 12.5px ui-monospace, SFMono-Regular, Menlo, monospace; color: #fde68a; }
    .kz-srctab-src { color: var(--kz-muted,#a1a1aa); overflow-wrap: anywhere; }
    .kz-srctab-src em { color: #fca5a5; font-style: normal; }
    @media (max-width: 860px) {
      .kz-run { grid-template-columns: minmax(0, 1fr); }
      .kz-run-left { border-right: none; border-bottom: 1px solid var(--kz-line,#2a2a2e); }
      .kz-run-right, .kz-list .kz-run-right { contain: none; min-height: 0; max-height: 520px; }
      .kz-srctab-row { grid-template-columns: minmax(0, 1fr) auto; }
      .kz-srctab-head { display: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      .kz-task[data-state="run"] .ic::before, .fab.spinning img { animation: none; }
      .kz-prog i { transition: none; }
    }

    /* ── Panel ── */
    .panel {
      position: fixed;
      bottom: 88px;
      right: 24px;
      width: 897px;
      max-width: calc(100vw - 48px);
      max-height: calc(100vh - 104px);
      background: var(--kz-bg,#0b0b0c);
      color: var(--kz-fg,#f4f4f5);
      border: 1px solid var(--kz-line,#2a2a2e);
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(0,0,0,0.35), 0 4px 12px rgba(0,0,0,0.2);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform-origin: bottom right;
      transform: scale(0.94) translateY(12px);
      opacity: 0;
      pointer-events: none;
      transition: transform .25s cubic-bezier(.16,1,.3,1), opacity .25s ease;
    }
    /* Wersja 3.0: widok v3 (ścieżka diagramu + szuflady) potrzebuje szerszego panelu (Paweł 2026-12-16:
       w 897 px ścieżka i diagram były ściśnięte i słabo czytelne przy zoomie 100%). */
    .panel:has(.koneczny-v3-view) {
      width: 1280px;
    }
    .panel.open {
      transform: scale(1) translateY(0);
      opacity: 1;
      pointer-events: auto;
    }

    /* ── Fullscreen Mode ── */
    .panel.fullscreen {
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      width: 100vw !important;
      max-width: 100vw !important;
      height: 100vh !important;
      max-height: 100vh !important;
      border-radius: 0 !important;
      border: none !important;
      box-shadow: none !important;
      transform: none !important;
      margin: 0 !important;
      z-index: 2147483647 !important;
    }
    .panel.fullscreen .header {
      border-radius: 0 !important;
      padding: 12px 36px !important;
      background: var(--kz-bg,#0b0b0c);
      border-bottom: 1px solid var(--kz-line,#2a2a2e);
    }
    .panel.fullscreen .content {
      padding: 24px 36px 48px 36px !important;
      width: 100% !important;
      box-sizing: border-box !important;
      overflow-y: auto !important;
    }
    .panel.fullscreen .koneczny-dashboard,
    .panel.fullscreen .koneczny-v3-view,
    .panel.fullscreen .footer-section {
      width: 100% !important;
      max-width: 1920px !important;
      margin-left: auto !important;
      margin-right: auto !important;
      box-sizing: border-box !important;
    }
    /* ── Header ── */
    .header {
      padding: 10px 12px 10px 18px;
      border-bottom: 1px solid var(--kz-line,#2a2a2e);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: var(--kz-bg,#0b0b0c);
      border-radius: 16px 16px 0 0;
    }
    .header-left { display:flex;align-items:center;gap:10px;min-width:0; }
    .logo-badge { width: 28px; height: 28px; border-radius: 50%; overflow: hidden; flex-shrink: 0; }
    .logo-badge img { width: 100%; height: 100%; object-fit: cover; display: block; filter: grayscale(100%); }
    .header-title { font-size: 14px; font-weight: 600; color: var(--kz-fg,#f4f4f5); letter-spacing: -0.01em; }
    .header-subtitle { font-size: 11px; color: var(--kz-muted,#a1a1aa); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hd-meta { font-size: 12px; color: var(--kz-muted,#a1a1aa); }
    .hd-timer { display: none; align-items: center; font: 500 12px ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--kz-muted,#a1a1aa); }
    .hd-timer[data-state="running"] { color: var(--kz-acc,#fbbf24); }
    .hd-timer[data-state="stopped"] { color: #fca5a5; }
    .hd-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
    .hd-btn {
      display: inline-flex; align-items: center; gap: 6px;
      height: 34px; padding: 0 10px;
      border: 1px solid transparent; border-radius: 8px;
      background: transparent; color: #d4d4d8;
      font: 600 12.5px system-ui, -apple-system, "Segoe UI", sans-serif;
      cursor: pointer; white-space: nowrap;
    }
    .hd-btn:hover { background: var(--kz-s2,#1d1d20); color: #fff; }
    .hd-btn:focus-visible, .close-btn:focus-visible, .download-btn:focus-visible { outline: 2px solid var(--kz-acc,#fbbf24); outline-offset: 2px; }
    .hd-save { background: var(--kz-acc,#fbbf24); color: #111; }
    .hd-save:hover { background: var(--kz-acc2,#fcd34d); color: #111; }
    .hd-swatch { width: 12px; height: 12px; border-radius: 50%; background: linear-gradient(135deg, #60a5fa 50%, #0f1a2e 50%); box-shadow: 0 0 0 1px #3f3f46; }
    :host([data-theme="blue"]) .hd-swatch { background: linear-gradient(135deg, #fbbf24 50%, #0b0b0c 50%); }
    .hd-save:disabled { background: transparent; color: #52525b; border-color: var(--kz-line,#2a2a2e); cursor: default; }
    .close-btn {
      width: 34px; height: 34px;
      border-radius: 8px;
      background: transparent;
      border: none;
      cursor: pointer;
      color: var(--kz-muted,#a1a1aa);
      display: flex;align-items:center;justify-content:center;
      transition: background .15s, color .15s;
    }
    .close-btn:hover { background:var(--kz-s2,#1d1d20); color:#fff; }
    .close-btn svg { width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round; }

    /* ── Scrollable Content ── */
    .content {
      padding: 16px;
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 12px;
      scroll-behavior: smooth;
    }
    /* Konsola zapytań do Gemini (runda 5C): ile zapytań, ile tekstu przeczytane, ile tokenów */
    .kz-console { flex: 0 0 auto; border-bottom: 1px solid var(--kz-line,#2a2a2e); background: var(--kz-foot,#101012); font: 500 12px ui-monospace, SFMono-Regular, Menlo, "JetBrains Mono", monospace; color: #d4d4d8; }
    .kz-console[hidden] { display: none; }
    .kz-con-sum { display: flex; align-items: center; gap: 12px; width: 100%; box-sizing: border-box; min-height: 34px; padding: 6px 18px; border: none; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
    .kz-con-sum:hover { background: var(--kz-s1,#151517); }
    .kz-con-sum:focus-visible { outline: 2px solid var(--kz-acc,#fbbf24); outline-offset: -2px; }
    .kz-con-caret { color: var(--kz-acc,#fbbf24); transition: transform .15s ease; }
    .kz-con-sum[aria-expanded="false"] .kz-con-caret { transform: rotate(-90deg); }
    .kz-con-lab { color: var(--kz-acc,#fbbf24); }
    .kz-con-stats { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .kz-con-stats i { font-style: normal; color: #52525b; padding: 0 6px; }
    .kz-con-body { padding: 0 18px 10px; background: var(--kz-bg,#0b0b0c); border-top: 1px solid var(--kz-line,#2a2a2e); }
    .kz-con-body[hidden] { display: none; }
    .kz-con-rows { height: 116px; overflow-y: auto; } /* stała wysokość: kolejne zapytania nie powiększają panelu */
    .kz-con-row { display: grid; grid-template-columns: 68px 64px minmax(0, 1fr) 54px 76px 76px 64px 60px; gap: 10px; padding: 4px 0; font-size: 11.5px; font-variant-numeric: tabular-nums; }
    .kz-con-row > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kz-con-row > span:nth-child(n+5) { text-align: right; }
    .kz-con-head { color: var(--kz-muted2,#8b8b94); border-bottom: 1px solid var(--kz-line,#2a2a2e); padding-top: 8px; }
    .kz-con-code[data-ok="true"] { color: #a3e635; }
    .kz-con-code[data-ok="false"] { color: #f87171; }
    .kz-con-code[data-ok="run"] { color: var(--kz-acc,#fbbf24); }
    .kz-con-note { padding-top: 6px; color: var(--kz-muted2,#8b8b94); font-size: 11.5px; }
    .content::-webkit-scrollbar { width: 4px; }
    .content::-webkit-scrollbar-track { background: transparent; }
    .content::-webkit-scrollbar-thumb { background: var(--kz-line2,#3f3f46); border-radius: 2px; }

    .fab.spinning img {
      animation: fab-rotate 2s linear infinite;
    }
    @keyframes fab-rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    @keyframes spin-slow {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .download-btn {
      background: transparent;
      color: var(--kz-acc,#fbbf24);
      border: 1px solid var(--kz-acc,#fbbf24);
      padding: 8px 18px;
      min-height: 36px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: inherit;
    }
    .download-btn:hover { background: rgba(var(--kz-acc-rgb,251,191,36),.1); }
    .koneczny-dashboard { margin: 0; padding: 18px 20px; background: var(--kz-s1,#151517); border: 1px solid var(--kz-line,#2a2a2e); border-radius: 12px; }
  `;

  let lastAnalysisResultData = null;
  const konecznyImg = chrome.runtime.getURL('koneczny.jpg');

  shadow.innerHTML = `
    <style>${css}</style>

    <div class="fab-wrap" id="koneczny-fab-wrap">
      <button class="fab" id="koneczny-trigger" data-state="idle" title="Analizuj stronę: wysyła tekst do Gemini i zużywa tokeny (przeciągnij w górę lub w dół, aby przesunąć).">
        <img src="${konecznyImg}" alt="Feliks Koneczny" draggable="false">
      </button>
      <span class="fab-badge" id="koneczny-fab-badge" hidden aria-hidden="true"></span>
      <button class="fab-action" id="koneczny-fab-action" type="button" hidden></button>
      <button class="fab-hide" id="koneczny-fab-hide" type="button" title="Ukryj głowę Konecznego (przywrócisz ją w ustawieniach rozszerzenia)" aria-label="Ukryj głowę Konecznego">
        <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>
    <div class="fab-toast" id="koneczny-fab-toast" role="status" aria-live="polite" hidden></div>

    <div class="panel" id="koneczny-panel">
      <div class="header">
        <div class="header-left">
          <div class="logo-badge">
            <img src="${konecznyImg}" alt="Feliks Koneczny">
          </div>
          <div style="min-width: 0;">
            <div style="display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;">
              <div class="header-title">Analiza Algorytmem Konecznego</div>
              <span class="hd-meta">v${chrome.runtime?.getManifest?.()?.version || '3.1.0'}</span>
              <span id="koneczny-header-timer" class="hd-timer" title="Czas analizy">0.0 s</span>
            </div>
            <div class="header-subtitle" title="Narzędzie badawczo-edukacyjne oparte na historyczno-filozoficznej metodzie porównawczej prof. Feliksa Konecznego (1862–1949)">Narzędzie badawczo-edukacyjne oparte na historyczno-filozoficznej metodzie porównawczej prof. Feliksa Konecznego (1862–1949)</div>
          </div>
        </div>
        <div class="hd-actions">
          <button class="hd-btn hd-save save-results-btn" id="koneczny-download-header" type="button" title="Zapisz pełny raport z wynikami analizy w formacie JSON" disabled>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>
            Zapisz wyniki
          </button>
          <button class="hd-btn hd-theme" id="koneczny-theme-header" type="button" title="Zmień motyw: niebieski" aria-label="Zmień motyw kolorów">
            <span class="hd-swatch" aria-hidden="true"></span>
            <span id="theme-btn-text">Motyw</span>
          </button>
          <button class="hd-btn fullscreen-btn" id="koneczny-fullscreen-header" type="button" title="Przełącz tryb pełnoekranowy (Fullscreen)">
            <svg id="fullscreen-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
            <span id="fullscreen-text">Pełny ekran</span>
          </button>
          <button class="hd-btn lang-toggle-btn" id="koneczny-lang-header" type="button" title="Switch language to English (UK) / Przełącz na wersję angielską">
            <span id="lang-btn-flag" style="font-size: 14px; line-height: 1;">🇬🇧</span>
            <span id="lang-btn-text">EN</span>
          </button>
          <button class="close-btn" id="koneczny-close" type="button" title="Zamknij panel" aria-label="Zamknij panel">
            <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
      <div class="kz-console" id="kz-console" hidden>
        <button type="button" class="kz-con-sum" id="kz-con-toggle" aria-expanded="true" aria-controls="kz-con-body">
          <span class="kz-con-caret" aria-hidden="true">▾</span><span class="kz-con-lab" id="kz-con-lab">Konsola</span><span class="kz-con-stats" id="kz-con-stats"></span>
        </button>
        <div class="kz-con-body" id="kz-con-body">
          <div class="kz-con-row kz-con-head" id="kz-con-head"></div>
          <div class="kz-con-rows" id="kz-con-rows"></div>
          <div class="kz-con-note" id="kz-con-note"></div>
        </div>
      </div>
      <div class="content" id="koneczny-content"></div>
    </div>
  `;

  let currentLanguage = 'pl'; // 'pl' | 'en'
  let isAnalysisRunning = false;

  function t(plText, enText) {
    return currentLanguage === 'en' ? enText : plText;
  }

  function hasCompletedResults() {
    if (isAnalysisRunning) return false;
    const res = window.konecznyResults;
    return !!(res && res.v3 && res.v3.result);
  }

  function updateHeaderLanguageUI() {
    const langFlagEl = shadow.getElementById('lang-btn-flag');
    const langTextEl = shadow.getElementById('lang-btn-text');
    const headerTitleEl = shadow.querySelector('.header-title');
    const headerSubtitleEl = shadow.querySelector('.header-subtitle');
    const dlHeaderBtn = shadow.getElementById('koneczny-download-header');
    const fsBtn = shadow.getElementById('koneczny-fullscreen-header');
    const langBtnEl = shadow.getElementById('koneczny-lang-header');
    const isFs = panel && panel.classList.contains('fullscreen');

    if (langFlagEl && langTextEl && langBtnEl) {
      if (currentLanguage === 'en') {
        langFlagEl.textContent = '🇵🇱';
        langTextEl.textContent = 'PL';
        langBtnEl.title = 'Przełącz na wersję polską / Switch to Polish';
      } else {
        langFlagEl.textContent = '🇬🇧';
        langTextEl.textContent = 'EN';
        langBtnEl.title = 'Switch language to English (UK) / Przełącz na wersję angielską';
      }
    }

    if (headerTitleEl) {
      headerTitleEl.textContent = t('Analiza Algorytmem Konecznego', 'Koneczny Algorithm Analysis');
    }
    if (headerSubtitleEl) {
      headerSubtitleEl.textContent = t(
        'Narzędzie badawczo-edukacyjne oparte na historyczno-filozoficznej metodzie porównawczej prof. Feliksa Konecznego (1862–1949)',
        'Research and educational tool based on the comparative historiosophical method of Prof. Feliks Koneczny (1862–1949)'
      );
      headerSubtitleEl.title = headerSubtitleEl.textContent;
    }
    if (dlHeaderBtn) {
      const textNode = Array.from(dlHeaderBtn.childNodes).find(n => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (textNode) {
        textNode.textContent = t(' Zapisz wyniki', ' Export JSON');
      }
      dlHeaderBtn.title = t('Zapisz pełny raport z wynikami analizy w formacie JSON', 'Save full analysis report in JSON format');
    }
    const themeTextEl = shadow.getElementById('theme-btn-text');
    if (themeTextEl) {
      themeTextEl.textContent = t('Motyw', 'Theme');
      themeTextEl.parentElement.title = root.dataset.theme === 'blue'
        ? t('Zmień motyw: czarno-żółty', 'Switch theme: black and yellow')
        : t('Zmień motyw: niebieski', 'Switch theme: blue');
    }
    if (fsBtn) {
      updateFullscreenBtn(isFs);
    }
  }

  function toggleLanguage() {
    currentLanguage = currentLanguage === 'pl' ? 'en' : 'pl';
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ konecznyLang: currentLanguage });
    }
    updateHeaderLanguageUI();

    refreshFabUi();
    // Widok działów (przed startem, w trakcie, po Stop i błędzie) rysujemy od nowa w nowym języku
    if (isListView()) {
      renderList();
      return;
    }
    if (isAnalysisRunning) return;
    // Błąd zostawiamy bez zmian; wynik przerysowujemy tylko w stanie „gotowy” (bez zapytań)
    if (analysisState === S.DONE && hasCompletedResults()) {
      renderResults();
    }
  }

  getStorageData().then(cfg => {
    if (cfg && cfg.konecznyLang) {
      currentLanguage = cfg.konecznyLang === 'en' ? 'en' : 'pl';
      updateHeaderLanguageUI();
    }
  });

  const trigger = shadow.getElementById('koneczny-trigger');
  const panel = shadow.getElementById('koneczny-panel');
  const closeBtn = shadow.getElementById('koneczny-close');
  const downloadBtn = shadow.getElementById('koneczny-download-header');
  const fullscreenBtn = shadow.getElementById('koneczny-fullscreen-header');
  const content = shadow.getElementById('koneczny-content');
  const headerTimer = shadow.getElementById('koneczny-header-timer');

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  let analysisTimerInterval = null;
  /** Czas w sekundach do nagłówka i panelu analizy: „21,1 s” po polsku, „21.1 s” po angielsku. */
  function fmtSec(sec) {
    const v = (Number(sec) || 0).toFixed(1);
    return `${currentLanguage === 'en' ? v : v.replace('.', ',')} s`;
  }
  /** Przycisk „Zapisz wyniki” działa tylko, gdy jest co zapisać. */
  function refreshSaveBtn() {
    if (downloadBtn) downloadBtn.disabled = isAnalysisRunning || !lastAnalysisResultData;
  }
  let analysisStartTime = null;

  function startHeaderTimer(offsetSec = 0) {
    if (analysisTimerInterval) {
      clearInterval(analysisTimerInterval);
      analysisTimerInterval = null;
    }
    const timerEl = shadow.getElementById('koneczny-header-timer');
    analysisStartTime = performance.now() - (Number(offsetSec) || 0) * 1000;
    if (timerEl) {
      timerEl.style.display = 'inline-flex';
      timerEl.dataset.state = 'running';
      timerEl.title = 'Trwa ładowanie i analiza tekstu...';
      timerEl.textContent = fmtSec(offsetSec);
    }

    analysisTimerInterval = setInterval(() => {
      if (!analysisStartTime) return;
      const elapsed = (performance.now() - analysisStartTime) / 1000;
      const el = shadow.getElementById('koneczny-header-timer');
      if (el) el.textContent = fmtSec(elapsed);
      const big = content && content.querySelector('#kz-run-timer');
      if (big) big.textContent = fmtSec(elapsed);
    }, 100);
  }

  function stopHeaderTimer(success = true) {
    if (analysisTimerInterval) {
      clearInterval(analysisTimerInterval);
      analysisTimerInterval = null;
    }
    const timerEl = shadow.getElementById('koneczny-header-timer');
    if (!timerEl || !analysisStartTime) return null;
    const elapsed = ((performance.now() - analysisStartTime) / 1000).toFixed(1);
    timerEl.style.display = 'inline-flex';
    timerEl.dataset.state = success ? 'done' : 'stopped';
    timerEl.title = success ? `Czas załadowania i analizy: ${elapsed}s` : `Analiza przerwana po: ${elapsed}s`;
    timerEl.textContent = fmtSec(parseFloat(elapsed));
    return parseFloat(elapsed);
  }

  function updateFullscreenBtn(isFullscreen) {
    if (!fullscreenBtn) return;
    const icon = fullscreenBtn.querySelector('#fullscreen-icon');
    const text = fullscreenBtn.querySelector('#fullscreen-text');
    if (isFullscreen) {
      fullscreenBtn.title = t('Opuść tryb pełnoekranowy (Esc)', 'Exit fullscreen (Esc)');
      if (text) text.textContent = t('Zwiń ekran', 'Exit Fullscreen');
      if (icon) {
        icon.innerHTML = '<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>';
      }
    } else {
      fullscreenBtn.title = t('Przełącz tryb pełnoekranowy (Fullscreen)', 'Toggle fullscreen mode');
      if (text) text.textContent = t('Pełny ekran', 'Fullscreen');
      if (icon) {
        icon.innerHTML = '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>';
      }
    }
  }

  function toggleFullscreen() {
    if (!panel) return;
    const isFullscreen = panel.classList.toggle('fullscreen');
    if (root) {
      if (isFullscreen) {
        root.style.cssText = `position:fixed;top:0;left:0;right:0;bottom:0;width:100vw;height:100vh;z-index:2147483647;${ROOT_FONT}`;
      } else {
        dockRoot();
      }
    }
    updateFullscreenBtn(isFullscreen);
  }

  if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', toggleFullscreen);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (panel && panel.classList.contains('fullscreen')) {
        toggleFullscreen();
      }
    }
  });

  if (closeBtn && panel) {
    closeBtn.addEventListener('click', () => {
      panel.classList.remove('open');
      if (panel.classList.contains('fullscreen')) {
        panel.classList.remove('fullscreen');
        if (root) {
          dockRoot();
        }
        updateFullscreenBtn(false);
      }
    });
  }
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => downloadResultsJson(lastAnalysisResultData));
  }
  const langHeaderBtn = shadow.getElementById('koneczny-lang-header');
  if (langHeaderBtn) {
    langHeaderBtn.addEventListener('click', toggleLanguage);
  }
  // ── Motyw: czarno-żółty (domyślny) albo niebieski; zapamiętany w chrome.storage.local.konecznyTheme ──
  const themeHeaderBtn = shadow.getElementById('koneczny-theme-header');
  function applyTheme(theme) {
    const blue = theme === 'blue';
    if (blue) root.dataset.theme = 'blue'; else delete root.dataset.theme;
    if (themeHeaderBtn) {
      themeHeaderBtn.title = blue
        ? t('Zmień motyw: czarno-żółty', 'Switch theme: black and yellow')
        : t('Zmień motyw: niebieski', 'Switch theme: blue');
      themeHeaderBtn.setAttribute('aria-pressed', blue ? 'true' : 'false');
    }
  }
  if (themeHeaderBtn) {
    themeHeaderBtn.addEventListener('click', () => {
      const next = root.dataset.theme === 'blue' ? 'dark' : 'blue';
      applyTheme(next);
      chrome.storage.local.set({ konecznyTheme: next });
    });
  }
  chrome.storage.local.get(['konecznyTheme'], data => applyTheme(data && data.konecznyTheme));
  const conToggle = shadow.getElementById('kz-con-toggle');
  if (conToggle) conToggle.addEventListener('click', () => consoleSetOpen(!con.open));
  // ── Stan analizy: Stop, wynik zachowany do odświeżenia strony, świadome „Analizuj ponownie” ──
  // Wynik trzymamy w pamięci tego content scriptu (window.konecznyResults + poniższe zmienne):
  // przeżywa zamknięcie panelu i popupu, ginie przy odświeżeniu strony. Zob. services/analysisSession.js.
  const Session = globalThis.KonecznySession;
  const S = Session.STATES;
  let analysisState = S.IDLE;
  let resultFinishedAt = null; // znacznik czasu ostatniego gotowego wyniku
  let resultKey = null;        // adres strony (bez #), której dotyczy wynik
  let stateKey = null;         // adres strony, której dotyczy bieżący stan (zatrzymano/błąd)
  const fabWrapEl = shadow.getElementById('koneczny-fab-wrap');
  const fabActionBtn = shadow.getElementById('koneczny-fab-action');
  const fabBadge = shadow.getElementById('koneczny-fab-badge');
  const BADGE_TEXT = { running: '…', done: '✓', stopped: '■', error: '!' };

  function hasSavedResult() {
    return resultFinishedAt !== null && Session.isSameDocumentKey(resultKey, location.href);
  }

  function refreshFabUi() {
    if (!trigger || !panel) return;
    const open = panel.classList.contains('open');
    const v = Session.fabView(analysisState, open);
    trigger.title = v.title;
    trigger.setAttribute('aria-label', v.title);
    trigger.dataset.state = analysisState;
    trigger.dataset.costsTokens = String(v.costsTokens);
    if (fabWrapEl) fabWrapEl.dataset.state = analysisState;
    if (fabBadge) {
      fabBadge.hidden = !v.badge;
      fabBadge.dataset.badge = v.badge || '';
      fabBadge.textContent = v.badge ? BADGE_TEXT[v.badge] : '';
    }
    if (fabActionBtn) {
      fabActionBtn.hidden = !v.pill;
      fabActionBtn.dataset.action = v.pill || '';
      if (v.pill === 'stop') {
        fabActionBtn.innerHTML = `■ ${t('Stop', 'Stop')}`;
        fabActionBtn.title = t('Zatrzymaj analizę: zrywa połączenie z Gemini, kolejne zapytania nie zostaną wysłane.', 'Stop the analysis: cuts the Gemini connection, no further requests are sent.');
      } else if (v.pill === 'restart') {
        fabActionBtn.innerHTML = `↻ ${t('Uruchom ponownie', 'Run again')} <span class="fab-action-note">${t('zużyje tokeny', 'uses tokens')}</span>`;
        fabActionBtn.title = t('Uruchom analizę od nowa: wysyła nowe zapytania do Gemini i zużywa tokeny.', 'Run the analysis again: sends new Gemini requests and uses tokens.');
      }
      fabActionBtn.setAttribute('aria-label', fabActionBtn.title);
    }
  }

  function setAnalysisState(next) {
    analysisState = next;
    isAnalysisRunning = next === S.RUNNING;
    refreshFabUi();
    refreshSaveBtn();
  }

  function closePanel() {
    panel.classList.remove('open');
    if (panel.classList.contains('fullscreen')) {
      panel.classList.remove('fullscreen');
      if (root) {
        dockRoot();
      }
      updateFullscreenBtn(false);
    }
  }

  /** Inny adres (np. nawigacja w aplikacji SPA) = inna strona: stary wynik nie jest jej wynikiem. */
  function resetIfPageChanged() {
    if (analysisState === S.RUNNING) return;
    if (analysisState === S.IDLE && !rows) return;
    const key = analysisState === S.DONE ? resultKey : stateKey;
    if (Session.isSameDocumentKey(key, location.href)) return;
    console.log('[Koneczny] Zmienił się adres strony: zapisany wynik dotyczy poprzedniej strony, stan wyczyszczony.');
    window.konecznyResults = null;
    resultFinishedAt = null;
    resultKey = null;
    stateKey = null;
    rows = null;
    pagePayload = null;
    busySecs = 0;
    userStopped = false;
    wasBusy = false;
    content.innerHTML = '';
    setAnalysisState(S.IDLE);
    loadSavedSources();
  }

  /** Pasek nad wynikiem: kiedy powstał + świadome „Analizuj ponownie”. */
  function injectResultBar() {
    if (!content || resultFinishedAt === null) return;
    const old = content.querySelector('[data-result-bar]');
    if (old) old.remove();
    content.insertAdjacentHTML('afterbegin', `
      <div class="kz-bar kz-bar-done" data-result-bar>
        <span id="koneczny-result-info">${escapeHtml(Session.resultInfoText(resultFinishedAt, Date.now(), currentLanguage))}</span>
        <button class="kz-btn kz-btn-quiet" id="koneczny-back-to-list" type="button">← ${t('Działy i źródła', 'Sections and sources')}</button>
        <button class="kz-btn kz-btn-run" id="koneczny-reanalyze-btn" type="button" title="${escapeHtml(t('Nowa analiza tej strony: wysyła nowe zapytania do Gemini i zużywa tokeny.', 'New analysis of this page: sends new Gemini requests and uses tokens.'))}">↻ ${t('Analizuj ponownie', 'Analyse again')} <small>${t('zużyje tokeny', 'uses tokens')}</small></button>
      </div>`);
    const btn = content.querySelector('#koneczny-reanalyze-btn');
    if (btn) btn.addEventListener('click', () => runAnalysis());
    const back = content.querySelector('#koneczny-back-to-list');
    if (back) back.addEventListener('click', () => backToList());
  }

  function updateResultInfo() {
    const el = content && content.querySelector('#koneczny-result-info');
    if (el && resultFinishedAt !== null) {
      el.textContent = Session.resultInfoText(resultFinishedAt, Date.now(), currentLanguage);
    }
  }

  function showPreviousResult() {
    if (!hasSavedResult()) return;
    setAnalysisState(S.DONE);
    renderResults();
  }

  if (fabActionBtn) {
    fabActionBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    fabActionBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = fabActionBtn.dataset.action;
      if (action === 'stop') {
        stopAnalysis();
      } else if (action === 'restart') {
        // po Stop: reszta działów wraca do kolejki (gotowe działy zostają)
        panel.classList.add('open');
        sectionAction('run-all', null);
      }
    });
  }

  if (panel && typeof MutationObserver === 'function') {
    // Tytuł głowy zależy od tego, czy panel jest otwarty (pokaż / schowaj)
    new MutationObserver(() => refreshFabUi()).observe(panel, { attributes: true, attributeFilter: ['class'] });
  }
  refreshFabUi();

  if (trigger && panel) {
    trigger.addEventListener('click', () => {
      if (suppressNextFabClick) {
        suppressNextFabClick = false;
        return;
      }
      resetIfPageChanged();
      const action = Session.fabClickAction(analysisState, panel.classList.contains('open'));
      if (action === 'close') {
        closePanel();
      } else {
        panel.classList.add('open');
        // Samo otwarcie nigdy nie wysyła zapytania: bez stanu widać działy i źródła (start w panelu),
        // a zapisany wynik, analiza w toku, zatrzymanie i błąd zostają, jak były
        if (!content.firstElementChild) renderList();
        console.log(`[Koneczny] Otwarto panel w stanie „${analysisState}”: bez nowego zapytania do Gemini.`);
        updateResultInfo();
      }
      refreshFabUi();
    });
  }

  // ── Przesuwanie głowy w pionie + ukrywanie ──
  const fabWrap = shadow.getElementById('koneczny-fab-wrap');
  const fabHideBtn = shadow.getElementById('koneczny-fab-hide');
  const fabToast = shadow.getElementById('koneczny-fab-toast');
  let suppressNextFabClick = false;
  let fabDrag = null;
  let fabToastTimer = null;

  function isFullscreenPanel() {
    return !!(panel && panel.classList.contains('fullscreen'));
  }

  function setFabBottom(value, persist) {
    fabBottom = clampFabBottom(value);
    if (!isFullscreenPanel()) root.style.bottom = `${fabBottom}px`;
    if (persist) chrome.storage.local.set({ konecznyFabBottom: fabBottom });
  }

  function setFabHidden(hidden) {
    if (fabWrap) fabWrap.classList.toggle('is-hidden', !!hidden);
    if (!hidden && fabToast) fabToast.hidden = true;
  }

  function showFabToast(text) {
    if (!fabToast) return;
    fabToast.textContent = text;
    fabToast.hidden = false;
    clearTimeout(fabToastTimer);
    fabToastTimer = setTimeout(() => { fabToast.hidden = true; }, 5000);
  }

  if (trigger) {
    trigger.addEventListener('pointerdown', (e) => {
      suppressNextFabClick = false;
      if (e.button !== 0 || isFullscreenPanel()) return;
      fabDrag = { pointerId: e.pointerId, startY: e.clientY, startBottom: fabBottom, moved: false };
      try { trigger.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    });
    trigger.addEventListener('pointermove', (e) => {
      if (!fabDrag || e.pointerId !== fabDrag.pointerId) return;
      const dy = e.clientY - fabDrag.startY;
      if (!fabDrag.moved && !Fab.isFabDrag(dy)) return;
      if (!fabDrag.moved) {
        fabDrag.moved = true;
        trigger.classList.add('dragging');
      }
      e.preventDefault();
      setFabBottom(Fab.draggedFabBottom(fabDrag.startBottom, dy, window.innerHeight), false);
    });
    const endFabDrag = (e) => {
      if (!fabDrag || e.pointerId !== fabDrag.pointerId) return;
      const moved = fabDrag.moved;
      fabDrag = null;
      trigger.classList.remove('dragging');
      try { trigger.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      if (moved) {
        suppressNextFabClick = e.type === 'pointerup';
        setFabBottom(fabBottom, true);
      }
    };
    trigger.addEventListener('pointerup', endFabDrag);
    trigger.addEventListener('pointercancel', endFabDrag);

    // Klawiatura: strzałki góra/dół przesuwają głowę (Shift = większy krok).
    trigger.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      if (isFullscreenPanel()) return;
      e.preventDefault();
      const step = e.shiftKey ? 80 : 20;
      setFabBottom(fabBottom + (e.key === 'ArrowUp' ? step : -step), true);
    });
  }

  if (fabHideBtn) {
    fabHideBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    fabHideBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setFabHidden(true);
      chrome.storage.local.set({ konecznyFabHidden: true });
      showFabToast(t(
        'Głowa Konecznego ukryta. Przywrócisz ją w ustawieniach rozszerzenia (ikona na pasku Chrome).',
        'Koneczny head hidden. You can bring it back in the extension settings (toolbar icon).'
      ));
    });
  }

  chrome.storage.local.get(['konecznyFabBottom', 'konecznyFabHidden'], (data) => {
    if (data && data.konecznyFabBottom != null) setFabBottom(data.konecznyFabBottom, false);
    setFabHidden(!!(data && data.konecznyFabHidden));
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.konecznyFabHidden) setFabHidden(!!changes.konecznyFabHidden.newValue);
    if (changes.konecznyFabBottom) {
      const v = changes.konecznyFabBottom.newValue;
      setFabBottom(v == null ? FAB_DEFAULT_BOTTOM : v, false);
    }
  });

  window.addEventListener('resize', () => {
    if (!isFullscreenPanel()) root.style.bottom = `${clampFabBottom(fabBottom)}px`;
  });

  function downloadResultsJson(data) {
    if (!data) data = window.konecznyResults || lastAnalysisResultData;
    if (!data || !data.v3) return;

    const rawTitle = document.title || 'analiza';
    const cleanTitle = rawTitle
      .toLowerCase()
      .replace(/[^a-z0-9a-ząćęłńóśźż]+/gi, '_')
      .replace(/^_+|_+$/g, '')
      .substring(0, 40) || 'analiza_cywilizacyjna';

    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `koneczny_${cleanTitle}_${dateStr}.json`;
    const res = data.v3.result || {};

    const exportPayload = {
      meta: {
        aplikacja: "Algorytm Konecznego - Analiza Cywilizacyjna",
        metoda: "Historiozoficzna metoda Feliksa Konecznego",
        wersja: chrome.runtime?.getManifest?.()?.version || "3.1.0",
        wersja_danych_macierzy: res.version || null,
        data_analizy: new Date().toISOString(),
        czas_analizy_sekundy: data.analysis_duration_seconds !== undefined ? data.analysis_duration_seconds : null,
        url: window.location.href,
        tytuł_strony: document.title
      },
      werdykt: {
        cywilizacja: res.key || null,
        status: res.status || null,
        kandydat: res.candidate || null,
        przewaga: res.dominant || null,
        obce_składniki: res.foreign || [],
        złamane_weta: res.broken_vetoes || [],
        niesprawdzone_weta: res.unchecked_vetoes || [],
        odpowiedzi_z_cytatem: res.answered !== undefined ? res.answered : null,
        uwagi: res.notes || []
      },
      odpowiedzi_tekstu: data.v3.answers || {},
      zamienione_na_nieznane: data.v3.downgraded || [],
      pełne_dane_wynikowe: data
    };

    const jsonStr = JSON.stringify(exportPayload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  }

  // ── Analysis ──────────────────────────────────────────
  /** Postęp z service workera: wiersz zapytania (czeka / w toku / gotowe / błąd), pasek i liczniki. */
  // ── Konsola zapytań (runda 5C): wiersz na każde wysłanie do Gemini + suma przeczytanego tekstu i tokenów ──
  const CHARS_PER_PAGE = 1800; // strona znormalizowana dla tekstu ze strony WWW
  const con = { source: null, reqs: [], xsrc: [], open: true };
  const nf = (n) => (n == null ? '—' : Number(n).toLocaleString('pl-PL'));
  /** Polska odmiana: 1 strona, 2–4 strony, 5+ stron (12–14 stron). */
  const plural = (n, one, few, many) => {
    if (currentLanguage === 'en') return n === 1 ? one.en : many.en;
    const d = n % 10, dd = n % 100;
    if (n === 1) return one.pl;
    return d >= 2 && d <= 4 && !(dd >= 12 && dd <= 14) ? few.pl : many.pl;
  };
  const W_REQ = [{ pl: 'zapytanie', en: 'request' }, { pl: 'zapytania', en: 'requests' }, { pl: 'zapytań', en: 'requests' }];
  const W_PAGE = [{ pl: 'strona', en: 'page' }, { pl: 'strony', en: 'pages' }, { pl: 'stron', en: 'pages' }];
  const nPages = (n) => `${nf(n)} ${plural(n, ...W_PAGE)}`;
  function consoleEl(id) { return shadow.getElementById(id); }
  function consoleSetOpen(open) {
    con.open = open;
    const btn = consoleEl('kz-con-toggle');
    const body = consoleEl('kz-con-body');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (body) body.hidden = !open;
  }
  function consoleReset() {
    con.source = null;
    con.reqs = [];
    con.xsrc = [];
    const box = consoleEl('kz-console');
    if (box) box.hidden = false;
    consoleSetOpen(true);
    consoleRender();
  }
  function consoleSource(info) {
    if (!info || typeof info !== 'object') return;
    con.source = info;
    consoleRender();
  }
  /** Źródło dodane do działu: pobrane albo nie (licznik w linii konsoli). */
  function consoleXSource(task, info) {
    if (!info || typeof info !== 'object') return;
    con.xsrc.push({ task, ...info });
    consoleRender();
  }
  function consoleRequest(task, rec) {
    if (!rec || !rec.id) return;
    const old = con.reqs.find((r) => r.id === rec.id);
    if (old) Object.assign(old, rec, { task });
    else con.reqs.push({ ...rec, task });
    consoleRender();
  }
  /** Koniec analizy: wiersze bez odpowiedzi dostają kod końca; po wyniku konsola zwija się do jednej linii z sumą. */
  function consoleEnd(how) {
    for (const r of con.reqs) if (r.status === 'pending') r.status = how === 'stop' ? 'stop' : '—';
    if (how === 'done') consoleSetOpen(false);
    consoleRender();
  }
  function sourcePages() {
    const s = con.source;
    if (!s) return 0;
    if (s.kind === 'pdf') return s.pages || 0;
    return Math.max(1, Math.round((s.chars || 0) / CHARS_PER_PAGE));
  }
  function consoleRender() {
    const stats = consoleEl('kz-con-stats');
    const rows = consoleEl('kz-con-rows');
    const head = consoleEl('kz-con-head');
    const note = consoleEl('kz-con-note');
    const lab = consoleEl('kz-con-lab');
    if (!stats || !rows) return;
    if (lab) lab.textContent = t('Konsola', 'Console');
    if (head) {
      head.innerHTML = [t('czas', 'time'), t('zadanie', 'task'), 'model', t('kod', 'code'), t('tok. ↑', 'tok. ↑'), t('z cache', 'cached'), t('tok. ↓', 'tok. ↓'), t('trwało', 'took')]
        .map((h) => `<span>${escapeHtml(h)}</span>`).join('');
    }
    const ok = con.reqs.filter((r) => r.status === 200);
    const sum = (k) => ok.reduce((n, r) => n + (Number(r[k]) || 0), 0);
    const pages = sourcePages();
    const s = con.source;
    const parts = [`${con.reqs.length} ${plural(con.reqs.length, ...W_REQ)}`];
    if (s && s.kind === 'pdf') parts.push(`PDF ${pages ? nPages(pages) : t('stron: ?', 'pages: ?')} · ${(s.bytes / 1048576).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} MB`);
    else if (s) parts.push(`${t('tekst', 'text')} ${nf(s.chars)} ${t('znaków', 'chars')} ≈ ${nPages(pages)}`);
    if (pages) parts.push(`${t('przeczytane', 'read')} ${ok.length}× = ${nPages(ok.length * pages)}`);
    if (con.xsrc.length) {
      const good = con.xsrc.filter((x) => x.ok).length;
      const bad = con.xsrc.length - good;
      parts.push(`${t('źródła działów', 'section sources')}: ${good}${bad ? ` (${t('nie pobrano', 'failed')}: ${bad})` : ''}`);
    }
    if (ok.length) parts.push(`↑ ${nf(sum('tokIn'))}${sum('cached') ? ` (${t('z cache', 'cached')} ${nf(sum('cached'))})` : ''} ↓ ${nf(sum('tokOut'))} tok.`);
    stats.innerHTML = parts.map(escapeHtml).join('<i>|</i>');
    rows.innerHTML = con.reqs.map((r) => {
      const code = r.status === 'pending' ? '…' : String(r.status);
      const okFlag = r.status === 200 ? 'true' : r.status === 'pending' ? 'run' : 'false';
      const tm = new Date(r.t0).toLocaleTimeString('pl-PL', { hour12: false });
      const took = r.status === 'pending' ? t('w toku', 'running') : fmtSec(r.ms / 1000);
      return `<div class="kz-con-row" data-req-status="${escapeHtml(code)}"><span>${tm}</span><span>${escapeHtml(r.task || '')}</span><span>${escapeHtml(r.model || '')}</span>`
        + `<span class="kz-con-code" data-ok="${okFlag}">${escapeHtml(code)}</span><span>${nf(r.tokIn)}</span><span>${nf(r.cached)}</span><span>${nf(r.tokOut)}</span><span>${escapeHtml(took)}</span></div>`;
    }).join('') || `<div class="kz-con-empty">${escapeHtml(t('Jeszcze nic nie wysłano. „Start” przy dziale wyśle jedno zapytanie, „Analizuj wszystkie” wyśle 7.', 'Nothing sent yet. “Start” on a section sends one request, “Analyse all” sends 7.'))}</div>`;
    if (con.open) rows.scrollTop = rows.scrollHeight;
    if (note) {
      const how = !s ? '' : s.kind === 'pdf'
        ? (s.upload === 'files' ? t('Plik wysłany raz (Files API). ', 'File uploaded once (Files API). ') : t('Plik do 1 MB dołączany do każdego zapytania. ', 'File up to 1 MB attached to each request. '))
        : t(`Strona tekstu = ${CHARS_PER_PAGE} znaków. `, `Text page = ${CHARS_PER_PAGE} characters. `);
      note.textContent = `${how}${t('Każde zapytanie czyta cały tekst; „z cache” to część tokenów wejścia, którą Gemini wziął z pamięci podręcznej.', 'Each request reads the whole text; "cached" is the part of input tokens Gemini served from its cache.')}`;
    }
  }

  // ── Odpowiedzi gotowego wyznacznika do czytania w trakcie analizy (Paweł 2026-12-19, runda 4 A) ──
  // Wiersz zapytania pokazuje „N z M z cytatem”; kliknięcie rozwija listę pod nim. Reszta widoku bez zmian.
  const ODP_LABEL = { T: ['prawda', 'true'], P: ['częściowo', 'partly'], F: ['fałsz', 'false'] };
  // ── Działy i źródła (Paweł 2026-12-19, makieta G) ──────────────────────
  // Widok przed startem = widok w trakcie analizy: konsola na górze, po lewej szukana fraza i strona źródłowa
  // (potem postęp, Stop), po prawej 7 działów. Każdy dział może mieć własne źródła (link do strony lub PDF,
  // albo wklejony tekst) obok tej strony. Przycisk działu zmienia się w miejscu: Zapisz → Start / Do kolejki
  // → W kolejce → Analizuje… → „N z M z cytatem ▸”. Najwyżej 2 działy naraz; reszta czeka w kolejce
  // i da się ją dalej edytować. Po 7 gotowych działach panel sam przechodzi do wyniku.
  // Stan (wiersze, odpowiedzi, wynik) żyje w pamięci karty do odświeżenia strony; źródła działów
  // zapamiętujemy w chrome.storage.local dla adresu strony (konecznyZrodla), żeby nie wklejać ich drugi raz.
  const Q = globalThis.KonecznySections;
  const Z = globalThis.KonecznyZrodla;
  const SRC_STORE = 'konecznyZrodla';
  const SRC_STORE_MAX = 30; // tyle ostatnich stron pamięta źródła
  let rows = null;            // wiersze działów (Q.createRows)
  let phrase = '';            // szukana fraza (z tytułu strony), steruje sugestiami
  let userStopped = false;    // Stop użytkownika (do kolejnego startu)
  let lastError = null;       // komunikat ostatniego błędu działu
  let busySecs = 0;           // czas pracy zapytań (sumowany między startami)
  let lastSaid = '';          // zdanie profesora w lewej kolumnie
  let savedSources = null;    // źródła tej strony z chrome.storage.local (wczytane przy starcie)
  let pagePayload = null;     // tekst albo PDF tej strony (raz na sesję widoku)
  const sectionRuns = new Map(); // prefiks → { port, stopped, settled }
  const openAns = {};         // prefiks → rozwinięte odpowiedzi
  const rowSig = {};          // prefiks → podpis ostatnio narysowanego wiersza (rysujemy tylko zmienione)

  function statementsList() {
    return (globalThis.STWIERDZENIA_V3 && globalThis.STWIERDZENIA_V3.stwierdzenia) || [];
  }

  function loadSavedSources() {
    try {
      chrome.storage.local.get([SRC_STORE], (data) => {
        const all = (data && data[SRC_STORE]) || {};
        const mine = all[Session.pageKey(location.href)];
        savedSources = mine && typeof mine === 'object' ? mine : null;
        // panel otwarty przed wczytaniem: źródła dokładamy do działów, które jeszcze nic nie mają
        if (rows && savedSources && savedSources.src) {
          for (const r of rows) {
            if (r.mode === 'edit' && !r.srcs.length && Array.isArray(savedSources.src[r.prefix])) {
              savedSources.src[r.prefix].forEach((s) => Q.addSource(r, s));
            }
          }
          if (savedSources.phrase) phrase = savedSources.phrase;
          if (isListView()) renderList();
        }
      });
    } catch (_) { /* brak storage (np. strona bez rozszerzenia) */ }
  }

  function persistSources() {
    if (!rows) return;
    const key = Session.pageKey(location.href);
    const snap = Q.sourcesSnapshot(rows);
    try {
      chrome.storage.local.get([SRC_STORE], (data) => {
        const all = { ...((data && data[SRC_STORE]) || {}) };
        if (Object.keys(snap).length || (phrase && phrase !== Z.phraseFromTitle(document.title))) all[key] = { phrase, src: snap, at: Date.now() };
        else delete all[key];
        const keys = Object.keys(all).sort((a, b) => (all[b].at || 0) - (all[a].at || 0));
        for (const k of keys.slice(SRC_STORE_MAX)) delete all[k];
        chrome.storage.local.set({ [SRC_STORE]: all });
      });
    } catch (_) { /* brak storage */ }
  }

  function ensureRows() {
    if (rows) return rows;
    rows = Q.createRows(statementsList(), savedSources && savedSources.src);
    stateKey = Session.pageKey(location.href);
    phrase = (savedSources && savedSources.phrase) || Z.phraseFromTitle(document.title);
    for (const r of rows) if (r.srcs.length) r.mode = 'saved'; // zapamiętane źródła: gotowe do startu
    return rows;
  }

  function rowOf(prefix) {
    return rows && rows.find((r) => r.prefix === prefix);
  }

  function isListView() {
    return Boolean(content && content.querySelector('[data-list-view]'));
  }

  function pageLabel() {
    let host = location.hostname.replace(/^www\./, '');
    if (location.protocol === 'file:') host = t('plik', 'file');
    const title = (document.title || '').trim() || location.href;
    return { title: title.slice(0, 90), host };
  }

  /** Tekst albo PDF tej strony, jak dotąd (extractCleanText), liczony raz na sesję widoku. */
  function getPagePayload() {
    if (pagePayload) return pagePayload;
    const pageData = extractCleanText();
    if (pageData && pageData.pdf_url) {
      pagePayload = { pdf_url: pageData.pdf_url, url: location.href, title: document.title };
    } else {
      if (!pageData || pageData.length < 50) throw new Error(t('Niewystarczająca ilość tekstu na stronie.', 'Not enough text on the page.'));
      pagePayload = { text: pageData, url: location.href, title: document.title };
    }
    return pagePayload;
  }

  // ── Rysowanie listy ──
  const LOCK_SVG = '<svg class="kz-lock" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const ROW_STATE = { edit: 'wait', saved: 'ready', queued: 'ready', run: 'run', done: 'done', error: 'error' };

  function answersHtml(r) {
    const list = statementsList().filter((s) => String(s.id).split('-')[0] === r.prefix);
    const got = list.map((s) => ({ s, a: (r.answers || {})[s.id] })).filter((x) => x.a && x.a.odp && x.a.odp !== '?');
    const many = r.srcs.length > 0;
    const quote = (c, p, a) => `<q class="kz-serif">${escapeHtml(c)}</q>${p && p !== '—' ? ` <span class="kz-ans-pg">s. ${escapeHtml(p)}</span>` : ''}`
      + (many && a.zrodlo ? ` <span class="kz-ans-src">· ${escapeHtml(a.zrodlo === 'ta strona' ? t('ta strona', 'this page') : a.zrodlo)}</span>` : '')
      + (a.zweryfikowany === false ? ` <span class="kz-ans-src" title="${escapeHtml(t('Cytat z PDF: nie sprawdzony z tekstem w przeglądarce (S-01).', 'Quote from a PDF: not checked against text in the browser (S-01).'))}">· PDF</span>` : '');
    const items = got.length
      ? got.map(({ s, a }) => `<div class="kz-ans-item" data-odp="${escapeHtml(a.odp)}"><div class="kz-ans-top"><span class="kz-ans-chip" data-odp="${escapeHtml(a.odp)}">${escapeHtml(t(...ODP_LABEL[a.odp]))}</span><span class="kz-ans-id">${escapeHtml(s.id)}</span><span class="kz-ans-st">${escapeHtml(s.stwierdzenie || '')}</span></div>`
        + `<div class="kz-ans-q">${quote(a.cytat || '', a.strona, a)}${a.odp === 'P' && a.cytat_przeciw ? `<br><span class="kz-ans-vs">${t('przeciw', 'against')}:</span> ${quote(a.cytat_przeciw, a.strona_przeciw, a)}` : ''}</div></div>`).join('')
      : `<div class="kz-ans-empty">${t(`Źródła nie odpowiadają na żadne z ${list.length} pytań tego działu.`, `The sources answer none of the ${list.length} questions here.`)}</div>`;
    const rest = list.length - got.length;
    return `${items}${got.length && rest ? `<div class="kz-ans-empty">${t(`${rest} pytań bez odpowiedzi w źródłach.`, `${rest} questions unanswered by the sources.`)}</div>` : ''}`;
  }

  function rowHtml(r) {
    const b = Q.buttonFor(rows, r, currentLanguage);
    const editing = r.mode === 'edit';
    const failed = new Map(((r.srcReport || []).filter((x) => !x.ok)).map((x) => [x.label, x.error]));
    const chips = [`<span class="kz-chip">${t('ta strona', 'this page')}</span>`]
      .concat(r.srcs.map((s, i) => {
        const err = failed.get(s.label);
        const title = err ? t(`Nie udało się pobrać: ${err}`, `Could not fetch: ${err}`) : (s.url || t('wklejony tekst', 'pasted text'));
        return `<span class="kz-chip kz-chip-src"${err ? ' data-failed="true"' : ''} title="${escapeHtml(title)}">${escapeHtml(s.label)}${editing ? `<button type="button" class="kz-chip-x" data-act="rm-src" data-sec="${r.prefix}" data-i="${i}" aria-label="${escapeHtml(t(`Usuń źródło ${s.label}`, `Remove source ${s.label}`))}">×</button>` : ''}</span>`;
      })).join('');
    const canEdit = r.mode === 'saved' || r.mode === 'queued' || (r.mode === 'error');
    const sugs = editing ? Z.suggestionsFor(phrase, r.prefix).filter((g) => !r.srcs.some((s) => s.url === g.url && s.label === g.label)) : [];
    const sugHtml = editing ? (Z.hasSuggestions(phrase)
      ? (sugs.length ? `<div class="kz-sugs">${sugs.map((g) => `<button type="button" class="kz-sug" data-act="add-sug" data-sec="${r.prefix}" data-url="${escapeHtml(g.url)}" data-label="${escapeHtml(g.label)}" title="${escapeHtml(t(`Odpowiada na pytania ${g.q}. ${g.url}`, `Answers questions ${g.q}. ${g.url}`))}"><span>+</span>${escapeHtml(g.label)}</button>`).join('')}</div>` : '')
      : `<div class="kz-sec-hint">${escapeHtml(t(`Brak gotowych sugestii dla frazy „${phrase}”. Wklej link albo tekst źródła.`, `No ready suggestions for “${phrase}”. Paste a link or the source text.`))}</div>`) : '';
    const open = r.mode === 'done' && Boolean(openAns[r.prefix]);
    return `<div class="kz-sec" data-sec="${r.prefix}" data-mode="${r.mode}">
      <div class="kz-task" data-task="${escapeHtml(r.task)}" data-count="${r.count}" data-state="${ROW_STATE[r.mode]}">
        <span class="ic" aria-hidden="true"></span><span class="kz-sec-name">${escapeHtml(Q.displayName(r, currentLanguage))}</span>
        <small class="kz-sec-status" data-mode="${r.mode}">${escapeHtml(Q.statusFor(rows, r, currentLanguage))}</small>
        <button type="button" class="kz-sec-btn" data-kind="${b.kind}" data-act="${b.action || ''}" data-sec="${r.prefix}"${b.disabled ? ' disabled' : ''}${b.action === 'toggle' ? ` aria-expanded="${open}" aria-controls="kz-ans-${r.prefix}"` : ''}>${escapeHtml(b.label)}${b.action === 'toggle' ? ` <span aria-hidden="true">${open ? '▾' : '▸'}</span>` : ''}</button>
      </div>
      <div class="kz-sec-body">
        <div class="kz-chips">${editing ? '' : LOCK_SVG}${chips}${canEdit ? `<button type="button" class="kz-link" data-act="edit" data-sec="${r.prefix}">${t('Edytuj', 'Edit')}</button>` : ''}</div>
        ${editing ? `<input class="kz-src-input" type="text" data-sec="${r.prefix}" aria-label="${escapeHtml(t(`Źródło do działu ${Q.displayName(r, 'pl')}`, `Source for ${Q.displayName(r, 'en')}`))}" placeholder="${escapeHtml(t('Wklej link (strona lub PDF) albo tekst i naciśnij Enter', 'Paste a link (page or PDF) or text and press Enter'))}" value="${escapeHtml(r.input || '')}">` : ''}
        ${editing && r.inputError ? `<div class="kz-sec-err" role="alert">${escapeHtml(r.inputError)}</div>` : ''}
        ${sugHtml}
        ${r.mode === 'error' && r.error ? `<div class="kz-sec-err">${escapeHtml(r.error)}</div>` : ''}
        ${r.mode === 'done' ? `<div class="kz-ans" id="kz-ans-${r.prefix}" data-ans-for="${escapeHtml(r.task)}"${open ? '' : ' hidden'}>${open ? answersHtml(r) : ''}</div>` : ''}
      </div>
    </div>`;
  }

  function rowSignature(r) {
    return JSON.stringify([r.mode, Q.queuePlace(rows, r), r.answered, r.srcs.map((s) => s.label), openAns[r.prefix] || false, r.error, r.inputError || '', currentLanguage, r.mode === 'saved' ? Q.isBusy(rows) : 0, r.mode === 'edit' ? phrase : '', (r.srcReport || []).length]);
  }

  function progressNumbers() {
    const done = Q.doneRows(rows);
    const doneQ = done.reduce((n, r) => n + r.count, 0);
    const totalQ = rows.reduce((n, r) => n + r.count, 0) || 131;
    return { done: done.length, doneQ, totalQ };
  }

  function leftHtml() {
    const busy = Q.isBusy(rows);
    const all = Q.allDone(rows);
    const started = rows.some((r) => r.mode !== 'edit' && r.mode !== 'saved') || busySecs > 0;
    const { done, doneQ, totalQ } = progressNumbers();
    const pending = Q.pendingRows(rows).length;
    const pg = pageLabel();
    const errored = !busy && rows.some((r) => r.mode === 'error');
    const prev = !busy && !all && hasSavedResult();
    let head;
    if (!started) {
      head = `<div class="kz-before">
          <span class="kz-eyebrow">${t('Przed startem', 'Before start')}</span>
          <label class="kz-fld"><span>${t('Co badasz (szukana fraza)', 'What you study (search phrase)')}</span>
            <input id="kz-phrase" class="kz-phrase kz-serif" type="text" value="${escapeHtml(phrase)}">
            <small>${t('Z tytułu strony. Pod tę frazę dobieram sugestie źródeł po prawej.', 'From the page title. Source suggestions on the right follow this phrase.')}</small></label>
          <div class="kz-fld"><span>${t('Strona źródłowa', 'Source page')}</span>
            <div class="kz-page-card"><b>${escapeHtml(pg.title)}</b><small>${escapeHtml(pg.host)} · ${t('czytają ją wszystkie działy', 'read by every section')}</small></div></div>
        </div>`;
    } else {
      const label = all ? t('Analiza zakończona', 'Analysis finished')
        : busy ? t('Profesor bada tekst', 'The professor reads the text')
          : errored ? t('Błąd zapytania', 'Request error')
            : userStopped ? t('Zatrzymano', 'Stopped') : t('Czeka na kolejne działy', 'Waiting for more sections');
      const said = all ? t('Wszystkie działy przeczytane.', 'All sections read.')
        : busy ? (lastSaid || t('Profesor bada strukturę cywilizacyjną…', 'The professor studies the civilizational structure…'))
          : errored ? t('Część działów nie dostała odpowiedzi.', 'Some sections got no answer.')
            : userStopped ? t('Zatrzymano. Gotowe działy zostają.', 'Stopped. Finished sections stay.')
              : t(`Gotowe działy: ${done} z ${rows.length}. Dodaj źródła do reszty.`, `Finished: ${done} of ${rows.length}. Add sources to the rest.`);
      head = `<div class="kz-run-who">
            <img src="${konecznyImg}" alt="${t('Profesor Feliks Koneczny', 'Professor Feliks Koneczny')}">
            <div><span class="kz-eyebrow" id="kz-left-label">${label}</span>
              <span class="kz-run-timer" id="kz-run-timer">${fmtSec(busy && analysisStartTime ? (performance.now() - analysisStartTime) / 1000 : busySecs)}</span></div>
          </div>
          <div>
            <div id="loader-label-text" class="kz-serif kz-run-said" aria-live="off">${escapeHtml(said)}</div>
            <div class="kz-run-sub" id="kz-run-sub">${escapeHtml(busy ? `${t('Teraz', 'Now')}: ${rows.filter((r) => r.mode === 'run').map((r) => Q.displayName(r, currentLanguage)).join(', ')}` : t('Jedno zapytanie do Gemini na dział', 'One Gemini request per section'))}</div>
          </div>`;
    }
    const hint = all ? t('Każdy dział ma odpowiedzi ze swoich źródeł.', 'Every section has answers from its sources.')
      : busy ? t('Gotowy dział rozwiniesz zielonym przyciskiem, zanim skończą się inne. Pozostałe działy możesz dalej edytować i dodawać do kolejki.', 'Open a finished section with its green button while others run. You can still edit the rest and add them to the queue.')
        : t('Zapisz źródła przy działach i kliknij „Start” albo puść wszystkie naraz. Działy bez własnego źródła czytają tylko stronę źródłową.', 'Save sources per section and press “Start”, or run them all at once. Sections without their own source read only the source page.');
    const errBox = errored ? `<div class="kz-left-err" data-state-view="error">
        <b>${isQuota(lastError) ? t('Przekroczono limit API Gemini (429)', 'Gemini API quota exceeded (429)') : t('Błąd analizy', 'Analysis error')}</b>
        <div class="kz-left-err-msg">${escapeHtml(lastError || '')}</div>
        <small>${isQuota(lastError) ? t('Poczekaj 30–60 s i spróbuj ponownie.', 'Wait 30–60 s and try again.') : t('Sprawdź klucz Gemini API w ustawieniach wtyczki i połączenie z internetem.', 'Check the Gemini API key in the extension settings and your connection.')}</small>
        <button id="retry-analysis-btn" class="kz-btn kz-btn-run" type="button" data-act="retry">${t('Spróbuj ponownie', 'Try again')} <small>${t('zużyje tokeny', 'uses tokens')}</small></button>
      </div>` : '';
    return `${head}
        <div>
          <div class="kz-prog-txt"><span id="kz-prog-groups">${t(`${done} z ${rows.length} działów`, `${done} of ${rows.length} sections`)}</span><span id="kz-prog-q">${doneQ} / ${totalQ} ${t('pytań', 'questions')}</span></div>
          <div class="kz-prog" role="progressbar" aria-label="${t('Postęp analizy', 'Analysis progress')}" aria-valuemin="0" aria-valuemax="${totalQ}" aria-valuenow="${doneQ}"><i id="kz-prog-bar" style="width:${Math.round((doneQ / totalQ) * 100)}%"></i></div>
        </div>
        ${errBox}
        <span class="kz-left-hint">${hint}</span>
        ${!all && pending > 0 ? `<button type="button" class="kz-btn-all" id="koneczny-run-all" data-act="run-all" title="${escapeHtml(t('Wysyła zapytania do Gemini i zużywa tokeny.', 'Sends Gemini requests and uses tokens.'))}">${busy ? t(`Dodaj pozostałe do kolejki (${pending})`, `Queue the rest (${pending})`) : t(`Analizuj wszystkie (${pending})`, `Analyse all (${pending})`)}</button>` : ''}
        ${busy ? `<div class="kz-run-stop" data-run-bar>
            <span>${t('Zapytania do Gemini zużywają tokeny. Stop zrywa połączenie i nie wysyła kolejnych.', 'Gemini requests use tokens. Stop cuts the connection and sends no more.')}</span>
            <button class="kz-btn kz-btn-stop" id="koneczny-stop-btn" type="button" data-act="stop"><i aria-hidden="true"></i>${t('Stop', 'Stop')}</button>
          </div>` : ''}
        ${all ? `<button type="button" class="kz-btn-all" id="koneczny-show-result" data-act="show-result">${t('Pokaż wynik', 'Show result')}</button>` : ''}
        ${prev ? `<button class="kz-btn kz-btn-quiet" id="koneczny-show-prev-btn" type="button" data-act="show-prev">${t(`Pokaż poprzedni wynik z ${Session.formatClock(resultFinishedAt)}`, `Show previous result from ${Session.formatClock(resultFinishedAt)}`)} <small>${t('bez tokenów', 'no tokens')}</small></button>` : ''}`;
  }

  function isQuota(msg) {
    const s = String(msg || '');
    return s.includes('429') || s.includes('Quota') || s.includes('RESOURCE_EXHAUSTED') || s.includes('limit zapytań');
  }

  /** Lewa kolumna po Stop = karta „zatrzymano” (data-state-view jak dawny widok zatrzymania). */
  function markLeftState(left) {
    if (!left) return;
    if (userStopped && !Q.isBusy(rows) && !Q.allDone(rows)) left.dataset.stateView = 'stopped';
    else delete left.dataset.stateView;
  }

  /** Cały widok działów (pierwsze otwarcie, zmiana języka, powrót z wyniku). */
  function renderList() {
    ensureRows();
    // konsola na górze już przed startem (Paweł 2026-12-19): pusta, dopóki nic nie wysłano
    const box = consoleEl('kz-console');
    if (box && box.hidden) { box.hidden = false; consoleSetOpen(!Q.doneRows(rows).length || Q.isBusy(rows)); consoleRender(); }
    for (const k of Object.keys(rowSig)) delete rowSig[k];
    content.innerHTML = `
      <div class="loader kz-run kz-list" data-run-view data-list-view>
        <div class="kz-run-left" id="kz-left">${leftHtml()}</div>
        <div class="kz-run-right" id="kz-rows">
          <span class="kz-lab">${t('Działy · źródło: ta strona, chyba że dodasz własne', 'Sections · source: this page unless you add your own')}</span>
          ${rows.map((r) => { rowSig[r.prefix] = rowSignature(r); return rowHtml(r); }).join('')}
        </div>
        <div class="kz-run-foot">
          <span class="kz-lab" id="loader-gadget-header">${t('Hasło na kubek', 'Mug slogan')}</span>
          <span class="kz-serif" id="loader-gadget-text">„Etyka przed ustawą — kawę piję z prawa prywatnego.”</span>
        </div>
      </div>`;
    markLeftState(content.querySelector('#kz-left'));
  }

  /** Po każdej zmianie: przerysuj lewą kolumnę i tylko te wiersze, które się zmieniły (pole w edytowanym dziale zostaje). */
  function refreshList() {
    if (!isListView()) return;
    const left = content.querySelector('#kz-left');
    if (left) { left.innerHTML = leftHtml(); markLeftState(left); }
    for (const r of rows) {
      const sig = rowSignature(r);
      if (rowSig[r.prefix] === sig) continue;
      rowSig[r.prefix] = sig;
      const el = content.querySelector(`.kz-sec[data-sec="${r.prefix}"]`);
      if (el) el.outerHTML = rowHtml(r);
    }
  }

  // ── Akcje (jedna obsługa kliknięć dla całego widoku działów) ──
  function addFromInput(r) {
    const raw = (r.input || '').trim();
    if (!raw) return true;
    const p = Z.parseSourceInput(raw);
    if (p.error) {
      r.inputError = t('Wklej link (http…) do strony albo PDF, albo cały tekst źródła (od 200 znaków). Sama nazwa nie wystarczy: model czyta tylko podany tekst.',
        'Paste a link (http…) to a page or PDF, or the full source text (200+ characters). A name alone is not enough: the model only reads the given text.');
      return false;
    }
    Q.addSource(r, p.source);
    r.input = '';
    r.inputError = '';
    return true;
  }

  function sectionAction(act, el) {
    const r = el && el.dataset.sec ? rowOf(el.dataset.sec) : null;
    switch (act) {
      case 'save':
        if (!r || !addFromInput(r)) break;
        Q.save(r);
        persistSources();
        break;
      case 'enqueue':
        if (!r) break;
        userStopped = false;
        Q.enqueue(rows, r);
        pump();
        return;
      case 'edit':
        if (r) Q.edit(r);
        break;
      case 'toggle':
        if (!r) break;
        openAns[r.prefix] = !openAns[r.prefix];
        break;
      case 'add-sug':
        if (!r) break;
        Q.addSource(r, { label: el.dataset.label, url: el.dataset.url });
        persistSources();
        break;
      case 'rm-src':
        if (!r) break;
        Q.removeSource(r, Number(el.dataset.i));
        persistSources();
        break;
      case 'run-all':
        for (const x of rows) if (x.mode === 'edit' && x.input && x.input.trim()) addFromInput(x);
        userStopped = false;
        Q.enqueueAll(rows);
        persistSources();
        pump();
        return;
      case 'retry':
        userStopped = false;
        Q.enqueueAll(rows);
        pump();
        return;
      case 'stop':
        stopAnalysis();
        return;
      case 'show-result':
        renderResults();
        return;
      case 'show-prev':
        showPreviousResult();
        return;
      default:
        return;
    }
    refreshList();
    if (act === 'edit' && r) {
      const inp = content.querySelector(`.kz-src-input[data-sec="${r.prefix}"]`);
      if (inp) inp.focus();
    }
  }

  if (content) {
    content.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || !content.contains(el) || !el.closest('[data-list-view]')) return;
      if (el.disabled) return;
      sectionAction(el.dataset.act, el);
    });
    content.addEventListener('input', (e) => {
      const el = e.target;
      if (el.classList && el.classList.contains('kz-src-input')) {
        const r = rowOf(el.dataset.sec);
        if (r) { r.input = el.value; if (r.inputError) { r.inputError = ''; } }
      }
    });
    content.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'kz-phrase') {
        phrase = e.target.value.trim();
        persistSources();
        refreshList();
      }
    });
    content.addEventListener('keydown', (e) => {
      const el = e.target;
      if (e.key !== 'Enter' || !el.classList || !el.classList.contains('kz-src-input')) return;
      e.preventDefault();
      const r = rowOf(el.dataset.sec);
      if (!r) return;
      r.input = el.value;
      if (addFromInput(r)) persistSources();
      rowSig[r.prefix] = '';
      refreshList();
      const inp = content.querySelector(`.kz-src-input[data-sec="${r.prefix}"]`);
      if (inp) inp.focus();
    });
  }

  loadSavedSources();

  // ── Kolejka: uruchamianie działów, Stop, koniec ──
  let wasBusy = false;

  /** Uruchom z kolejki tyle działów, ile się mieści (najwyżej 2 naraz), i uzgodnij stan głowy, licznika i konsoli. */
  function pump() {
    ensureRows();
    for (const r of Q.toLaunch(rows)) {
      Q.markRun(r);
      launchSection(r);
    }
    const busy = Q.isBusy(rows);
    if (busy && !wasBusy) {
      // pierwszy start albo wznowienie: konsola od zera tylko przy całkiem nowej analizie
      if (!Q.doneRows(rows).length && busySecs === 0) consoleReset();
      else { const box = consoleEl('kz-console'); if (box) box.hidden = false; consoleSetOpen(true); }
      startHeaderTimer(busySecs);
      startLoaderTicker();
      if (trigger) trigger.classList.add('spinning');
    } else if (!busy && wasBusy) {
      const sec = stopHeaderTimer(Q.allDone(rows));
      if (typeof sec === 'number' && !isNaN(sec)) busySecs = sec;
      clearInterval(window.konecznyLoadingInterval);
      if (trigger) trigger.classList.remove('spinning');
    }
    wasBusy = busy;
    if (Q.allDone(rows) && !busy) {
      finishAll();
      return;
    }
    const st = Q.sessionState(rows, { stopped: userStopped });
    if (st !== S.IDLE || analysisState !== S.DONE) {
      if (st === S.STOPPED || st === S.ERROR || st === S.RUNNING) stateKey = Session.pageKey(location.href);
      if (analysisState !== st) setAnalysisState(st);
    }
    if (!isListView() && (busy || st === S.ERROR || st === S.STOPPED)) renderList();
    else refreshList();
  }

  async function launchSection(r) {
    const run = { port: null, stopped: false, settled: false };
    sectionRuns.set(r.prefix, run);
    const fail = (msg) => {
      if (run.stopped || run.settled) return;
      run.settled = true;
      sectionRuns.delete(r.prefix);
      lastError = msg;
      Q.markError(r, msg);
      // błąd Gemini (klucz, limit) dotyczy zwykle wszystkich działów: kolejka staje, żeby nie palić zapytań;
      // działy już w toku kończą się normalnie, a „Spróbuj ponownie” puszcza resztę
      for (const x of rows) if (x.mode === 'queued') { x.mode = 'saved'; x.pos = 0; }
      console.error(`[Koneczny] Dział ${r.prefix}: ${msg}`);
      pump();
    };
    let payload;
    try {
      payload = getPagePayload();
    } catch (e) {
      fail(e.message || String(e));
      return;
    }
    const config = await getStorageData();
    if (run.stopped) return;
    const extVer = chrome.runtime?.getManifest?.()?.version || '?';
    let port;
    try {
      port = chrome.runtime.connect({ name: 'koneczny-analyze' });
    } catch (e) {
      fail(e.message || String(e));
      return;
    }
    run.port = port;
    console.log(`[Koneczny v${extVer}] Start działu ${r.prefix}: ${r.srcs.length} własnych źródeł`);
    port.onMessage.addListener((msg) => {
      if (!msg || msg.type === 'KEEPALIVE' || run.stopped) return;
      if (msg.type === 'LOG') {
        const fn = msg.level === 'error' ? console.error : msg.level === 'warn' ? console.warn : console.log;
        fn(`[Koneczny SW] ${msg.message}`);
        return;
      }
      if (msg.type === 'PROGRESS') {
        if (msg.state === 'request') consoleRequest(msg.task, msg.info);
        else if (msg.state === 'source') consoleSource(msg.info);
        else if (msg.state === 'xsource') consoleXSource(msg.task, msg.info);
        return;
      }
      if (msg.type === 'RESULT') {
        run.settled = true;
        sectionRuns.delete(r.prefix);
        try { port.disconnect(); } catch (_) { /* już zamknięty */ }
        if (msg.ok && msg.data) {
          Q.markDone(r, msg.data);
          pump();
        } else if (msg.aborted) {
          // Stop po stronie service workera: wiersz wraca do „gotowy do startu”
          r.mode = 'saved';
          pump();
        } else {
          run.settled = false;
          fail(msg.error || t('Błąd analizy działu.', 'Section analysis error.'));
        }
      }
    });
    port.onDisconnect.addListener(() => {
      if (run.settled || run.stopped) return;
      fail(chrome.runtime.lastError?.message || t('Połączenie z Service Workerem wtyczki zostało przerwane.', 'The connection to the extension service worker was lost.'));
    });
    port.postMessage({ action: 'ANALYZE_SECTION', prefix: r.prefix, sources: r.srcs.map((s) => ({ ...s })), payload, apiKey: config.apiKey || '' });
  }

  /** Stop: zrywa porty wszystkich działów w toku (service worker przerywa fetch do Gemini), kolejka wraca do „gotowy”. */
  function stopAnalysis() {
    if (!rows || !Q.isBusy(rows)) return;
    for (const [, run] of sectionRuns) {
      run.stopped = true;
      if (run.port) {
        try { run.port.postMessage({ action: 'CANCEL' }); } catch (_) { /* port już zamknięty */ }
        try { run.port.disconnect(); } catch (_) { /* port już zamknięty */ }
      }
    }
    sectionRuns.clear();
    Q.stopAll(rows);
    userStopped = true;
    consoleEnd('stop');
    console.warn('[Koneczny] Stop: zapytania działów przerwane, port koneczny-analyze rozłączony; gotowe działy zostają.');
    pump();
  }

  /** 7 gotowych działów → werdykt (klasyfikator v3 w service workerze) → dashboard. */
  function finishAll() {
    const sections = rows.map((r) => r.data || { plain: {}, downgraded: [], notes: [] });
    const answers = {};
    const downgraded = [];
    for (const s of sections) { Object.assign(answers, s.answers || {}); downgraded.push(...(s.downgraded || [])); }
    const show = (result) => {
      const pd = pagePayload || {};
      window.konecznyResults = {
        v3: { result, answers, downgraded },
        source_url: location.href,
        title: document.title,
        analyzed_via: 'chrome-direct',
        analysis_duration_seconds: busySecs,
        source_text: pd.text || (pd.pdf_url ? `Dokument PDF: ${pd.pdf_url}` : ''),
        zrodla_dzialow: rows.map((r) => ({ dzial: r.prefix, nazwa: Q.displayName(r, 'pl'), pytan: r.count, odpowiedzi: r.answered, zrodla: ['ta strona', ...r.srcs.map((s) => s.url || s.label)], bledy_zrodel: (r.srcReport || []).filter((x) => !x.ok) })),
      };
      resultFinishedAt = Date.now();
      resultKey = Session.pageKey(location.href);
      userStopped = false;
      setAnalysisState(S.DONE);
      consoleEnd('done');
      console.log(`[Koneczny] Wynik zapisany w pamięci karty do odświeżenia strony (${Session.formatClock(resultFinishedAt)}).`);
      renderResults();
    };
    try {
      chrome.runtime.sendMessage({ action: 'CLASSIFY_V3', sections }, (resp) => {
        if (chrome.runtime.lastError || !resp || !resp.ok) {
          lastError = (resp && resp.error) || chrome.runtime.lastError?.message || 'Klasyfikator v3 nie odpowiedział.';
          setAnalysisState(S.ERROR);
          content.innerHTML = `<div data-state-view="error" class="kz-state-card"><h3>${t('Brak wyniku analizy', 'No analysis result')}</h3><div>${escapeHtml(lastError)}</div></div>`;
          return;
        }
        show(resp.result);
      });
    } catch (e) {
      lastError = e.message || String(e);
      setAnalysisState(S.ERROR);
    }
  }

  /** „Analizuj ponownie”: wszystkie działy jeszcze raz z tymi samymi źródłami (poprzedni wynik zostaje do Stop). */
  function runAnalysis() {
    ensureRows();
    if (Q.isBusy(rows)) {
      console.warn('[Koneczny] Analiza już trwa: pomijam drugie uruchomienie.');
      return;
    }
    for (const r of rows) { r.mode = 'saved'; r.answers = null; r.data = null; r.answered = 0; r.srcReport = null; r.error = null; r.pos = 0; }
    for (const k of Object.keys(openAns)) delete openAns[k];
    busySecs = 0;
    userStopped = false;
    pagePayload = null;
    Q.enqueueAll(rows);
    renderList();
    pump();
  }

  /** Dashboard: „← Działy i źródła” i „Odpowiedzi ▸” wracają do listy (z rozwiniętym działem). */
  function backToList(prefix = null) {
    ensureRows();
    if (prefix) openAns[prefix] = true;
    renderList();
    if (prefix) {
      const el = content.querySelector(`.kz-sec[data-sec="${prefix}"]`);
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }
  }

  function startLoaderTicker() {
    const statements = [
      "Szereguję dwoistości prawa...",
      "Przypisuję sakralność...",
      "Analizuję model prawa w zrzeszeniu...",
      "Mierzę wskaźnik personalizmu...",
      "Szukam trójpodziału władzy...",
      "Badam stopień biurokratyzacji urzędniczej...",
      "Odkrywam prawo aposterioryczne...",
      "Weryfikuję zjawisko statolatrii...",
      "Sprawdzam stosunek do pracy...",
      "Diagnozuję historyzm...",
      "Badam niezależność sfery sacrum i profanum...",
      "Analizuję quincunx dóbr...",
      "Mierzę aprioryzm ustrojowy...",
      "Liczę odsetek etyki w prawie...",
      "Analizuję rządy inżynierskie...",
      "Ocenię wyemancypowanie rodziny...",
      "Sprawdzam poczucie odpowiedzialności osobistej...",
      "Analizuję stosunek do czasu i pędu historycznego...",
      "Rozliczam wskaźniki syntezy prawnej...",
      "Badam podział na prawo publiczne i prywatne...",
      "Oceniam czy prawo stoi ponad władcą...",
      "Przyglądam się autonomii zrzeszeń...",
      "Weryfikuję zjawisko biurokratyzacji...",
      "Mierzę siłę etyki w życiu publicznym...",
      "Sprawdzam spójność pięciu kategorii bytu...",
      "Oceniam dążenie do prawdy obiektywnej...",
      "Weryfikuję tolerancję dla praw lokalnych...",
      "Odmierzam dawkę mechanicyzmu społecznego...",
      "Ważę słuszność ponad legalizmem...",
      "Ewaluuję stopień militaryzacji zrzeszenia...",
      "Sprawdzam, czy państwo jest celem samym w sobie...",
      "Analizuję prymat społeczeństwa nad państwem...",
      "Badam ewolucję prawa z doświadczeń...",
      "Weryfikuję zjawisko praw apriorycznych...",
      "Oceniam podejście do dziedziczenia własności...",
      "Weryfikuję zasady etyki w decyzjach urzędniczych...",
      "Weryfikuję niezależność sądownictwa od biurokracji...",
      "Badam poziom suwerenności rodziny w wychowaniu...",
      "Analizuję relację przymusu państwowego do wolności osoby...",
      "Mierzę stopień monizmu państwowego...",
      "Sprawdzam wolność stanowienia prawa prywatnego...",
      "Analizuję podział na sacrum i profanum w prawie...",
      "Badam proporcję norm kazuistycznych do etycznych...",
      "Weryfikuję stan spójności normatywnej...",
      "Ocenię proporcję bezinteresowności do utylitaryzmu...",
      "Sprawdzam suwerenność autokrytyki sumienia...",
      "Badam stopień uświęcenia pracy fizycznej i umysłowej...",
      "Liczę wskaźniki emancypacji osoby spod władzy rodu...",
      "Weryfikuję fiskalizm nieuzasadniony potrzebami społecznymi...",
      "Ocenię surowość kar za naruszenie wolności osoby...",
      "Weryfikuję ciągłość er historycznych i tradycji...",
      "Sprawdzam, czy prawo traktowane jest jako odkrywane czy wymyślane...",
      "Badam odpowiedzialność indywidualną w zrzeszeniu...",
      "Mierzę spójność siedmiu generaliów etyki...",
      "Skanuję tekst pod kątem cezaropapizmu...",
      "Ocenię stopień ujednostajnienia struktur społecznych...",
      "Badam niezależność sądownictwa i prawo zwyczajowe...",
      "Mierzę poczucie godności osobistej w tekście...",
      "Weryfikuję poszanowanie dla umów prywatnych...",
      "Analizuję aprioryzm inżynierii społecznej...",
      "Analizuję rolę zwyczaju w stanowieniu prawa...",
      "Badam obecność monizmu publicznego...",
      "Prześwietlam przyczyny paraliżu kultury czynu...",
      "Sprawdzam równość władcy i obywatela wobec etyki...",
      "Analizuję strukturę hierarchii i wolności osoby...",
      "Weryfikuję stopień komercjalizacji etyki i sądów...",
      "Mierzę kapitalizację czasu w dorobku pokoleń...",
      "Analizuję aprioryczne konstrukcje ustrojowe...",
      "Ocenię nienaruszalność prawa własności prywatnej..."
    ];

    const questions = [
      "Czy założenie kanału na YouTube narusza supremację ducha?",
      "Ciekawe czy algorytmy rekomendacji to czysty aprioryzm?",
      "Czy sztuczna inteligencja to nowy monizm prawny?",
      "Czy w sieci da się zmierzyć chyżość historyczną?",
      "Co Feliks Koneczny napisałby o współczesnym internecie?",
      "Czy praca zdalna wzmacnia personalizm?",
      "Czy subskrypcje cyfrowe zmieniają pojęcie własności prywatnej?",
      "Jak ustrój przyszłości zrealizowałby quincunx bytu?",
      "Czy systemy blockchain wspierają pluralizm źródeł prawa?",
      "Czy smartwatche niszczą autonomię czasu?",
      "Czy decentralizacja wyemancypuje nas od mechanizmu państwa?",
      "Czy e-sport kształtuje poczucie odpowiedzialności osobistej?",
      "Czy social media to nowy wymiar statolatrii?",
      "Czy modele językowe mają szansę pojąć quincunx?",
      "Czy w metawersum da się zastosować prawo aposterioryczne?",
      "Czy kultura cancel-culture wpływa na autokrytykę sumienia?",
      "Czy programowanie obiektowe wywodzi się z prawa naturalnego?",
      "Czy Big Data zwiastuje powrót mechanicyzmu społecznego?",
      "Czy w cyberprzestrzeni zachowamy poczucie obowiązku?",
      "Ciekawe czy algorytmy rekomendacji są w pełni aprioryczne?",
      "Czy Feliks Koneczny badałby dzisiaj systemy informacyjne?",
      "Czy smart city to ostateczny tryumf inżynierii społecznej?",
      "Czy asystenci głosowi wspierają naszą kulturę czynu?",
      "Czy struktura korporacyjna sprzyja personalizmowi?",
      "Czy open-source to współczesny pluralizm prawny?",
      "Ciekawe czy mikropłatności to forma sakralizacji ekonomii?",
      "Czy AI agent zastąpi poczucie odpowiedzialności osobistej?",
      "Czy Cloud Computing to powrót do centralizacji administracyjnej?",
      "Czy pojęcie 'User Experience' szanuje personalizm?",
      "Czy zalew powiadomień niszczy naszą autokrytykę sumienia?",
      "Czy praca w Agile wywodzi się z aposterioryzmu?",
      "Czy inteligentne systemy nadzoru to nowa statolatria?",
      "Czy w grach RPG panuje prymat etyki nad prawem?",
      "Czy Algorytm Konecznego otrzyma odznaczenie naukowe?",
      "Czy w VR da się zachować autonomię rodziny?",
      "Czy regulaminy platform internetowych zachowują zasadę aequitas?",
      "Czy hackathony to uświęcenie pracy wolnej?",
      "Czy tokeny cyfrowe wspierają trwałość prawa własności?",
      "Czy czat GPT jest odporny na błędy aprioryzmu?",
      "Czy powiadomienia push wymuszają na nas bierność?",
      "Czy automatyzacja nie zagraża bezdusznym mechanicyzmem?",
      "Czy autouzupełnianie tekstu odbiera nam kontrolę nad słowem?",
      "Czy decentralizacja DAO to nowoczesny dualizm prawny?",
      "Czy płatności cyfrowe przyspieszają emancypację rodziny?",
      "Czy cyfrowe nomadztwo sprzyja autonomii rodziny?",
      "Czy kody QR w restauracjach zmieniają kulturę obsługi?",
      "Czy inteligentne umowy eliminują sędziowską słuszność?",
      "Czy inteligentny dom chroni autonomię prywatnego ogniska?",
      "Czy media strumieniowe zniosły pojęcie ery historycznej?"
    ];

    const mugSlogans = [
      "\"Etyka przed ustawą — kawę piję z prawa prywatnego.\"",
      "\"Nie budź mnie bez dualizmu prawnego.\"",
      "\"Mój kubek, moja autonomia rodziny.\"",
      "\"Stres to objaw pośpiechu bez quincunxa.\"",
      "\"Prawda obiektywna i czarna kawa bez cukru.\"",
      "\"Statolatrii mówimy stanowcze NIE.\"",
      "\"Kawa z rana, quincunx poukładany.\"",
      "\"W tym domu obowiązuje prymat etyki nad ustawą.\"",
      "\"Precz z monizmem państwowym i zimną kawą!\"",
      "\"Sumienie autonomiczne, espresso bezkompromisowe.\"",
      "\"Moja chyżość historyczna: 100% po pierwszej kawie.\"",
      "\"Salus animarum suprema lex.\"",
      "\"Prawo aposterioryczne — sprawdzam temperaturę łyka.\"",
      "\"Etyka nie zna dwóch sumień, ani dwóch rodzajów kawy.\"",
      "\"Wypity łyk to kapitalizacja dorobku pokoleń.\"",
      "\"Nie dla apriorycznego chaosu przed 9:00!\"",
      "\"Prymat etyki nad poniedziałkowym biurem.\"",
      "\"Personalizm w każdej kropli.\"",
      "\"Ten kubek chroni autonomia prawa własności.\"",
      "\"Poranny pośpiech zwalczam filiżanką aequitas.\"",
      "\"Wolność osoby zaczyna się od porannej kawy.\"",
      "\"Zanim wydasz okólnik, daj mi wypić espresso.\"",
      "\"Słuszność etyczna ponad sztywną literą przepisu.\"",
      "\"Autonomia osoby w moim biurze!\"",
      "\"Herbata czy kawa? Aposterioryczny wybór tradycji.\"",
      "\"Moja rodzina jest wyemancypowana od biurokracji.\"",
      "\"Nawet po trzeciej kawie odrzucam aprioryzm ustrojowy.\"",
      "\"Kawa bez cukru jak ustrój bez przymusu.\"",
      "\"Pora na łyk wolności i personalizmu.\"",
      "\"Kultura czynu wymaga kofeiny.\"",
      "\"Spójność etyczna i dobra kawa.\"",
      "\"Własność prywatna kubka jest nienaruszalna.\"",
      "\"Praca wolna i nieprzymuszona — z kubkiem w ręku.\"",
      "\"Nie bierz mojego kubka — to własność prywatna!\"",
      "\"Etyczny monoteizm i świeżo mielona kawa.\"",
      "\"Zgoda na nadgodziny? Tylko przy prymacie etyki.\"",
      "\"Statolatria kończy się tam, gdzie zaczyna się czarna kawa.\"",
      "\"Mój budzik szanuje chyżość historyczną.\"",
      "\"Bezinteresowność dobra i kubek na biurku.\"",
      "\"Odrzucam nadmierną kazuistykę, wybieram espresso.\"",
      "\"Nawet w poniedziałek zachowuję autokrytykę sumienia.\"",
      "\"Uświęcenie pracy umysłowej wymaga kofeiny.\"",
      "\"Nie ma zbawienia zbiorowego, jest tylko mój kubek.\"",
      "\"Prawo odkrywane w doświadczeniu, kawa parzona z pasją.\"",
      "\"Autonomia prywatnego ogniska domowego.\"",
      "\"Żadnych apriorycznych inżynierii przed kawą!\"",
      "\"Zasada aequitas miarkuje rygor poranka.\"",
      "\"Prymat słuszności nad legalizmem.\"",
      "\"Koneczny badał w Wilnie, ja analizuję przy kawie.\"",
      "\"Personalizm to nie egoizm — podziel się kawą!\""
    ];

    const tshirtSlogans = [
      "\"Prymat etyki nad prawem\"",
      "\"Prawo nie stwarza etyki. Etyka stwarza prawo.\"",
      "\"Dualizm Prawny — Ochrona Przed Wszechwładzą Państwa\"",
      "\"Zero Statolatrii. Zero Przymusu.\"",
      "\"Jestem Osobą, Nie Elementem Masy\"",
      "\"Personalizm > Mechanicyzm Społeczny\"",
      "\"Wolność Osoby & Odpowiedzialność Moralna\"",
      "\"Odrzucam Społeczną Inżynierię\"",
      "\"Moje Sumienie Jest Autonomiczne\"",
      "\"Salus Animarum Suprema Lex\"",
      "\"Aposterioryzm — Uczmy Się z Historii\"",
      "\"Sprawdzam Quincunx Bytu\"",
      "\"Stoik w Świecie Rozrostu Biurokracji\"",
      "\"Stop Inżynierii Społecznej i Aprioryzmowi\"",
      "\"Etyka Prywatna = Etyka Publiczna\"",
      "\"Wolność Osoby, Autonomia Rodziny, Trwałość Własności\"",
      "\"Biurokratyczny Przymus? Nie ze Mną!\"",
      "\"Prawo Służy Człowiekowi, Nie Państwo Prawu\"",
      "\"Duch Ponad Materią\"",
      "\"Zwyczaj i Doświadczenie Przed Dekretem\"",
      "\"Prymat Słuszności (Aequitas) Nad Legalizmem\"",
      "\"Metoda Porównawcza Feliksa Konecznego\"",
      "\"Monogamia & Własność Prywatna\"",
      "\"Nie Jestem Własnością Państwa Ani Władcy\"",
      "\"Chyżość Historyczna — Czas To Dorobek Pokoleń\"",
      "\"Bezinteresowna Kultura Czynu\"",
      "\"Etyka Nie Zna Dwóch Sumień\"",
      "\"Obrona Autonomii Ogniska Domowego\"",
      "\"Sędzia Słuszny, Nie Biurokrata\"",
      "\"Uświęcenie Pracy Wolnej\"",
      "\"Stop Manipulacji Przepisami\"",
      "\"Rozpoznaję Statolatrię na Odległość\"",
      "\"Nie Tylko Walka o Byt — Liczą Się Cele Wyższe\"",
      "\"Trójpodział Władzy i Niezawisłość Sądów\"",
      "\"Architekt Etycznego Ładu\"",
      "\"Praca, Prawda, Piękno, Etyka, Zdrowie\"",
      "\"Precz z Państwowym Monizmem\"",
      "\"Moje Prawo Własności Jest Nienaruszalne\"",
      "\"Sprawdzam Odsetek Etyki w Twojej Ustawie\"",
      "\"Koneczny: Badanie Zrzeszeń Ludzkich\"",
      "\"Osoba Ludzka Jest Celem, Nie Środkiem\"",
      "\"Suwerenność Sumienia Przed Władzą\"",
      "\"Brak Zgody na Cezaropapizm\"",
      "\"Odpowiedzialność Osobista za Słowa i Czyny\"",
      "\"Nie Jestem Cyfrą w Statystyce Państwowej\"",
      "\"Dualizm Prawa Prywatnego i Publicznego\"",
      "\"Tradycja Trwania i Rozwoju\"",
      "\"Wolny Człowiek Wolnego Społeczeństwa\"",
      "\"Quincunx w Rozkwicie\"",
      "\"Prymat Prawa Naturalnego i Słuszności!\""
    ];


    function shuffle(array) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    shuffle(statements);
    shuffle(questions);
    shuffle(mugSlogans);
    shuffle(tshirtSlogans);

    let statIdx = 0;
    let questIdx = 0;
    let gadgetCycle = 0; // 0: Mug, 1: Tshirt
    let mIdx = 0, tIdx = 0;
    let sequenceCounter = 0;
    let sequenceTarget = Math.floor(Math.random() * 2) + 2; // 2 or 3

    if (window.konecznyLoadingInterval) clearInterval(window.konecznyLoadingInterval);

    window.konecznyLoadingInterval = setInterval(() => {
      const label = content.querySelector('#loader-label-text');
      const gadgetHeader = content.querySelector('#loader-gadget-header');
      const gadgetText = content.querySelector('#loader-gadget-text');

      if (label) {
        let text = "";
        if (sequenceCounter < sequenceTarget) {
          text = statements[statIdx % statements.length];
          statIdx++;
          sequenceCounter++;
        } else {
          text = questions[questIdx % questions.length];
          questIdx++;
          sequenceCounter = 0;
          sequenceTarget = Math.floor(Math.random() * 2) + 2;
        }
        label.textContent = text;
        lastSaid = text;
      }

      if (gadgetHeader && gadgetText) {
        if (gadgetCycle === 0) {
          gadgetHeader.textContent = t('Hasło na kubek', 'Mug slogan');
          gadgetText.textContent = mugSlogans[mIdx % mugSlogans.length];
          mIdx++;
        } else {
          gadgetHeader.textContent = t('Hasło na koszulkę', 'T-shirt slogan');
          gadgetText.textContent = tshirtSlogans[tIdx % tshirtSlogans.length];
          tIdx++;
        }
        gadgetCycle = (gadgetCycle + 1) % 2;
      }
    }, 2800);

  }


  // Wynik ostatniej analizy tej strony (do odświeżenia strony)
  window.konecznyResults = window.konecznyResults || null;
  // ── Render ─────────────────────────────────────────────
  function renderResults() {
    renderResultsBody();
    injectResultBar();
  }

  /** Werdykt v3 nad widokiem odpowiedzi: cywilizacja, status, przewaga, złamane weta, uwagi klasyfikatora. */
  function verdictSectionHtml(res, total) {
    const RC = globalThis.ResultCardV3;
    const CIV = (RC && RC.CIV_PL) || {};
    const broken = Array.isArray(res.broken_vetoes) ? res.broken_vetoes : [];
    const notes = Array.isArray(res.notes) ? res.notes : [];
    const answered = typeof res.answered === 'number' ? res.answered : 0;
    const brokenHtml = broken.length ? `
          <div class="koneczny-verdict-vetoes" style="margin-top: 8px; font-size: 11.5px; color: #d4d4d8; line-height: 1.5;">
            <span style="font-weight: 700; color: #fca5a5;">${t('Złamane weta:', 'Broken vetoes:')}</span>
            ${broken.map(v => `<span class="koneczny-verdict-veto" data-id="${escapeHtml(v.id)}" data-civ="${escapeHtml(v.civ)}" style="display: inline-block; margin: 0 6px 2px 0; padding: 1px 7px; border: 1px solid #5b2a35; border-radius: 6px; background: #1f1219;"><b style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${escapeHtml(v.id)}</b> · ${escapeHtml(CIV[v.civ] || v.civ)}${v.answer ? ` · ${t('odpowiedź', 'answer')} ${escapeHtml(v.answer)}` : ''}</span>`).join('')}
          </div>` : '';
    const notesHtml = notes.length ? `
          <ul class="koneczny-verdict-notes" style="margin: 8px 0 0 0; padding-left: 18px; font-size: 12px; color: var(--kz-muted,#a1a1aa); line-height: 1.45;">
            ${notes.map(n => `<li>${escapeHtml(n)}</li>`).join('')}
          </ul>` : '';
    return `
        <section class="koneczny-verdict" aria-label="${t('Cywilizacja', 'Civilization')}" data-key="${escapeHtml(res.key || 'undetermined')}" data-status="${escapeHtml(res.status || 'undetermined')}">
          <div style="display: grid; grid-template-columns: minmax(90px, 140px) minmax(0, 1fr); gap: 10px; align-items: center;">
            <div class="kz-eyebrow">${t('Cywilizacja', 'Civilization')}</div>
            <div class="koneczny-verdict-main">${RC ? RC.verdictHtml(res) : escapeHtml(res.key || '')}</div>
          </div>
          <div style="margin-top: 8px; font-size: 12px; color: var(--kz-muted,#a1a1aa);">${t(
            `Odpowiedzi z cytatem: ${answered} z ${total}. Status to ocena jakościowa, nie liczba (PD s. 119).`,
            `Answers with a quote: ${answered} of ${total}. The status is a qualitative assessment, not a number (PD p. 119).`)}</div>
          ${brokenHtml}
          ${notesHtml}
        </section>`;
  }

  /** Kolumna źródeł w wyniku: dział, odpowiedzi z cytatem, z jakich źródeł, „Odpowiedzi ▸” (Paweł 2026-12-19, makieta G). */
  function sourcesTableHtml(data) {
    const list = data && Array.isArray(data.zrodla_dzialow) ? data.zrodla_dzialow : null;
    if (!list || !list.length) return '';
    const name = (d) => (rows && rowOf(d.dzial) ? Q.displayName(rowOf(d.dzial), currentLanguage) : d.nazwa);
    const srcText = (d) => d.zrodla.map((z) => (z === 'ta strona' ? t('ta strona', 'this page') : (rows && rowOf(d.dzial) && (rowOf(d.dzial).srcs.find((s) => s.url === z) || {}).label) || z)).join(' · ');
    return `<div class="kz-srctab" data-sources-table>
        <div class="kz-srctab-row kz-srctab-head"><span>${t('Dział', 'Section')}</span><span>${t('Odpowiedzi', 'Answers')}</span><span>${t('Źródła', 'Sources')}</span><span></span></div>
        ${list.map((d) => `<div class="kz-srctab-row" data-sec="${escapeHtml(d.dzial)}"><span class="kz-srctab-name">${escapeHtml(name(d))}</span><span class="kz-srctab-n">${d.odpowiedzi} / ${d.pytan}</span><span class="kz-srctab-src">${escapeHtml(srcText(d))}${(d.bledy_zrodel || []).length ? ` <em>(${t('nie pobrano', 'not fetched')}: ${escapeHtml(d.bledy_zrodel.map((x) => x.label).join(', '))})</em>` : ''}</span>`
          + `${rows ? `<button type="button" class="kz-sec-btn" data-kind="link" data-open-sec="${escapeHtml(d.dzial)}">${t('Odpowiedzi', 'Answers')} ▸</button>` : '<span></span>'}</div>`).join('')}
      </div>`;
  }

  function renderResultsBody() {
    if (trigger) trigger.classList.remove('spinning');
    const data = window.konecznyResults;

    const timerEl = shadow.getElementById('koneczny-header-timer');
    if (timerEl && data && typeof data.analysis_duration_seconds === 'number') {
      timerEl.style.display = 'inline-flex';
      timerEl.dataset.state = 'done';
      timerEl.title = `Czas załadowania i analizy: ${data.analysis_duration_seconds.toFixed(1)}s`;
      timerEl.textContent = fmtSec(data.analysis_duration_seconds);
    }

    const res = data && data.v3 && data.v3.result;
    if (!res) {
      content.innerHTML = `<div data-state-view="error" class="kz-state-card"><h3>${t('Brak wyniku analizy', 'No analysis result')}</h3><div>${t('Service worker nie zwrócił wyniku v3.', 'The service worker returned no v3 result.')}</div></div>`;
      return;
    }
    lastAnalysisResultData = data;
    refreshSaveBtn();
    const statements = (globalThis.STWIERDZENIA_V3 && globalThis.STWIERDZENIA_V3.stwierdzenia) || [];

    content.innerHTML = `
      <div class="koneczny-dashboard">
        ${verdictSectionHtml(res, statements.length || 131)}
      </div>
      ${sourcesTableHtml(data)}
      <div class="koneczny-v3-view"></div>
      <div class="footer-section" style="padding: 15px 20px 25px 20px; text-align: center; border-top: 1px solid var(--kz-line,#2a2a2e); margin-top: 8px;">
        <button class="download-btn download-action-btn" type="button">
          ${t('Pobierz Raport Wyników (JSON)', 'Download Analysis Report (JSON)')}
        </button>
        <div style="margin-top: 14px; font-size: 11px; color: var(--kz-muted,#a1a1aa); line-height: 1.4; max-width: 600px; margin-left: auto; margin-right: auto;">
          ${t('Narzędzie badawczo-edukacyjne oparte na historyczno-filozoficznej metodzie porównawczej prof. Feliksa Konecznego (1862–1949).', 'Research and educational tool based on the comparative historiosophical method of Prof. Feliks Koneczny (1862–1949).')}
        </div>
      </div>
    `;

    try {
      globalThis.ResultViewV3.render(content.querySelector('.koneczny-v3-view'), res, statements, data.v3.answers || {});
    } catch (e) {
      console.warn('[Koneczny] widok v3 nie powstał:', e);
    }

    content.querySelectorAll('[data-open-sec]').forEach((btn) => {
      btn.addEventListener('click', () => backToList(btn.dataset.openSec));
    });

    content.querySelectorAll('.download-action-btn').forEach(btn => {
      btn.addEventListener('click', () => downloadResultsJson(data));
    });
  }

  // ── Helpers ────────────────────────────────────────────
  function extractTextFromNode(el) {
    if (!el) return '';
    const clone = el.cloneNode(true);
    const ignoreSelectors = [
      '#vector-appearance', '.vector-appearance', '#vector-page-tools', '.vector-page-toolbar',
      '.vector-header', '#mw-navigation', '#mw-panel', '.vector-main-menu', '.vector-toc',
      '#p-lang-btn', '#p-views', '#p-cactions', '.mw-editsection', '.mw-jump-link',
      '.ambox', '.tmbox', '.cmbox', '.fmbox', '.ombox', '.hatnote', '.shortdescription',
      '.navbox', '.vertical-navbox', '.sidebar', '.metadata',
      '.reflist', '.references', 'sup.reference', '.mw-cite-backlink',
      '.catlinks', '.printfooter', '#footer', 'footer', 'nav', 'aside', 'header',
      '.navbar', '.menu', '.cookie-banner', '.advertisement',
      '.mw-empty-elt', 'script', 'style', 'noscript', '.noprint'
    ];
    for (const sel of ignoreSelectors) {
      clone.querySelectorAll(sel).forEach(node => node.remove());
    }
    return clean(clone.innerText || clone.textContent || '');
  }

  function extractCleanText() {
    if (document.contentType === 'application/pdf' || window.location.pathname.toLowerCase().endsWith('.pdf')) {
      return { pdf_url: window.location.href };
    }

    // 1. Check if user highlighted/selected text (ideal for Polona scans, excerpts, etc.)
    const selection = window.getSelection ? window.getSelection().toString() : '';
    if (selection && selection.trim().length > 30) {
      return clean(selection);
    }

    // Specjalna obsługa Wikipedii: pobieramy treść artykułu z pominięciem narzędzi, paneli bocznych i motywów
    const isWiki = window.location.hostname.includes('wikipedia.org') || !!document.querySelector('.mw-parser-output, #mw-content-text');
    if (isWiki) {
      const wikiBody = document.querySelector('.mw-parser-output, #mw-content-text');
      if (wikiBody) {
        const txt = extractTextFromNode(wikiBody);
        if (txt.length > 100) return txt;
      }
    }

    // 2. Check digital libraries (Polona), articles, OCR containers and main content
    const selectors = [
      'polona-transcription',
      'app-transcription',
      '.transcription',
      '[data-test="transcription"]',
      '#transcription',
      '.item-metadata',
      '.ocr-text',
      '.metadata-container',
      '.document-text',
      '.reader-content',
      'article',
      'main',
      '[role="main"]',
      '.content',
      '.post-content',
      '.entry-content',
      '.article-content',
      '#content'
    ];

    for (const s of selectors) {
      const el = document.querySelector(s);
      if (el) {
        const txt = extractTextFromNode(el);
        if (txt.length > 100) return txt;
      }
    }

    // 3. Aggregate paragraphs/metadata elements if article containers missing
    const paragraphs = Array.from(document.querySelectorAll('p, .metadata-value, .description'))
      .map(p => p && p.innerText ? clean(p.innerText) : '')
      .filter(t => t.length > 20);

    if (paragraphs.length > 0) {
      const joined = paragraphs.join(' ');
      if (joined.length > 100) return clean(joined);
    }

    // 4. Fallback to body text
    return extractTextFromNode(document.body);
  }

  function clean(str) {
    if (!str || typeof str !== 'string') return '';
    return str
      .replace(/\[\d+\]/g, '') // Usuń przypisy odnośników np. [1], [2], [14]
      .replace(/\[[a-z\s]+\]/gi, (match) => {
        const inner = match.slice(1, -1).toLowerCase();
        if (['edit', 'edytuj', 'bearbeiten', 'citation needed', 'odp.', 'przypis', 'link'].some(k => inner.includes(k))) {
          return '';
        }
        return match;
      })
      .replace(/\((?:listen|anhören)ⓘ\/?;?[^)]*\)/gi, '') // Usuń audio previews z wikipedii np. (anhörenⓘ/?)
      .replace(/https?:\/\/\S+/gi, '') // Usuń czyste linki URL
      .replace(/\s+/g, ' ')
      .replace(/[\t\r\n]/g, ' ')
      .trim();
  }

  function getStorageData() {
    return new Promise(resolve => {
      chrome.storage.local.get(['apiKey'], data => {
        resolve({ ...(data || {}) });
      });
    });
  }

})();
