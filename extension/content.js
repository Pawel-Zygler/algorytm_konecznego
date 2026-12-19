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

    *, *::before, *::after { box-sizing: inherit; }

    /* ── Floating Button ── */
    .fab {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: #18181b;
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
      background: #18181b;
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
      background: #18181b;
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
    .fab-badge[data-badge="running"] { background: #2563eb; }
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
    .fab-action[data-action="restart"] { background: #1d4ed8; }
    .fab-action[data-action="restart"]:hover { background: #1e40af; }
    .fab-action .fab-action-note { font-size: 10.5px; font-weight: 600; opacity: .9; }
    .fab-action:focus-visible, .kz-btn:focus-visible { outline: 3px solid #fbbf24; outline-offset: 2px; }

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
    .kz-bar-running { background: #fef2f2; border: 1px solid #fecaca; color: #7f1d1d; }
    .kz-bar-done { background: #ecfdf5; border: 1px solid #a7f3d0; color: #064e3b; }
    .kz-btn {
      border: none;
      border-radius: 8px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      color: #fff;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .kz-btn small { font-size: 10.5px; font-weight: 600; opacity: .9; }
    .kz-btn-stop { background: #dc2626; }
    .kz-btn-stop:hover { background: #b91c1c; }
    .kz-btn-run { background: #1d4ed8; }
    .kz-btn-run:hover { background: #1e40af; }
    .kz-btn-quiet { background: #fff; color: #1e293b; border: 1.5px solid #cbd5e1; }
    .kz-btn-quiet:hover { background: #f1f5f9; }
    .kz-state-card {
      margin: 15px;
      padding: 18px;
      border-radius: 12px;
      background: #f4f4f5;
      border: 1px solid #d4d4d8;
      color: #27272a;
      font-size: 13px;
      line-height: 1.5;
    }
    .kz-state-card h3 { margin: 0 0 8px; font-size: 15px; color: #18181b; }
    .kz-state-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }

    /* ── Panel ── */
    .panel {
      position: fixed;
      bottom: 88px;
      right: 24px;
      width: 897px;
      max-width: calc(100vw - 48px);
      max-height: calc(100vh - 104px);
      background: #ffffff;
      border: 1px solid #e4e4e7;
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.06);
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
      padding: 14px 36px !important;
      background: #fafafa;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
      border-bottom: 1px solid #e4e4e7;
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
      padding: 14px 18px;
      border-bottom: 1px solid #f4f4f5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #fafafa;
      border-radius: 16px 16px 0 0;
    }
    .header-left { display:flex;align-items:center;gap:10px; }
    .logo-badge {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      overflow: hidden;
      flex-shrink: 0;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .header-title {
      font-size: 14px;
      font-weight: 700;
      color: #18181b;
      letter-spacing: -0.01em;
    }
    .header-subtitle {
      font-size: 11px;
      color: #71717a;
      margin-top: 1px;
    }
    .close-btn {
      width: 28px; height: 28px;
      border-radius: 6px;
      background: transparent;
      border: none;
      cursor: pointer;
      color: #71717a;
      display: flex;align-items:center;justify-content:center;
      transition: background .15s, color .15s;
    }
    .close-btn:hover { background:#f4f4f5; color:#18181b; }
    .close-btn svg { width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2.5;stroke-linecap:round; }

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
    .content::-webkit-scrollbar { width: 4px; }
    .content::-webkit-scrollbar-track { background: transparent; }
    .content::-webkit-scrollbar-thumb { background: #e4e4e7; border-radius: 2px; }

    .fab.spinning img {
      animation: fab-rotate 2s linear infinite;
    }
    @keyframes fab-rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    /* ── Aura portretu profesora w czasie analizy ── */
    @keyframes pulse-aura {
      0% { transform: scale(0.98); opacity: 0.7; filter: drop-shadow(0 0 16px rgba(34,197,94,0.6)); }
      100% { transform: scale(1.14); opacity: 1; filter: drop-shadow(0 0 32px rgba(163,230,53,0.9)); }
    }
    @keyframes spin-slow {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .loader-aura {
      background: radial-gradient(circle, rgba(34, 197, 94, 0.85) 0%, rgba(163, 230, 53, 0.5) 48%, transparent 72%);
      box-shadow: 0 0 32px rgba(34, 197, 94, 0.7), 0 0 12px rgba(163, 230, 53, 0.8);
      animation: pulse-aura 1.4s infinite alternate ease-in-out;
    }
    .loader-ring {
      border: 2px dashed rgba(34, 197, 94, 0.85);
      animation: spin-slow 8s linear infinite;
    }

    /* ── Ładowanie ── */
    .loader {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 10px 0;
      gap: 14px;
    }

    .download-btn {
      background: rgba(16, 185, 129, 0.15);
      color: #10b981;
      border: 1px solid rgba(16, 185, 129, 0.35);
      padding: 5px 11px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: all 0.2s ease;
      font-family: inherit;
    }
    .download-btn:hover {
      background: rgba(16, 185, 129, 0.28);
      border-color: #10b981;
      color: #34d399;
    }
    .save-results-btn:hover {
      filter: brightness(1.08);
      transform: translateY(-1px);
    }
    .save-results-btn:active {
      transform: translateY(0);
    }
    .fullscreen-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
      color: #ffffff;
      border: none;
      padding: 4px 11px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 2px 6px rgba(99,102,241,0.35);
      transition: all 0.2s ease;
      user-select: none;
    }
    .fullscreen-btn:hover {
      filter: brightness(1.08);
      transform: translateY(-1px);
      box-shadow: 0 3px 9px rgba(99,102,241,0.45);
    }
    .fullscreen-btn:active {
      transform: translateY(0);
    }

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
          <div>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <div class="header-title">Analiza Algorytmem Konecznego</div>
              <span style="font-size: 11px; background: #e2e8f0; color: #475569; padding: 2px 8px; border-radius: 4px; font-weight: 600;">v${chrome.runtime?.getManifest?.()?.version || '3.0.0'}</span>
              <span id="koneczny-header-timer" style="display: none; align-items: center; gap: 4px; font-size: 11px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; letter-spacing: 0.01em;" title="Czas ładowania dashboardu">⏱️ 0.0s</span>
              <button class="save-results-btn" id="koneczny-download-header" title="Zapisz pełny raport z wynikami analizy w formacie JSON" style="display: inline-flex; align-items: center; gap: 5px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; border: none; padding: 4px 11px; border-radius: 6px; font-size: 11.5px; font-weight: 700; cursor: pointer; box-shadow: 0 2px 6px rgba(16,185,129,0.35); transition: all 0.2s ease;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
                Zapisz wyniki
              </button>
              <button class="fullscreen-btn" id="koneczny-fullscreen-header" title="Przełącz tryb pełnoekranowy (Fullscreen)">
                <svg id="fullscreen-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                <span id="fullscreen-text">Pełny ekran</span>
              </button>
              <button class="lang-toggle-btn" id="koneczny-lang-header" title="Switch language to English (UK) / Przełącz na wersję angielską" style="display: inline-flex; align-items: center; gap: 5px; background: #ffffff; color: #1e293b; border: 1.5px solid #cbd5e1; padding: 3px 9px; border-radius: 6px; font-size: 11.5px; font-weight: 800; cursor: pointer; box-shadow: 0 1px 3px rgba(0,0,0,0.08); transition: all 0.2s ease;">
                <span id="lang-btn-flag" style="font-size: 14px; line-height: 1;">🇬🇧</span>
                <span id="lang-btn-text">EN</span>
              </button>
            </div>
            <div class="header-subtitle" style="font-size: 10px; color: #71717a; margin-top: 2px; line-height: 1.25;" title="Narzędzie badawczo-edukacyjne oparte na historyczno-filozoficznej metodzie porównawczej prof. Feliksa Konecznego (1862–1949)">Narzędzie badawczo-edukacyjne oparte na historyczno-filozoficznej metodzie porównawczej prof. Feliksa Konecznego (1862–1949)</div>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <button class="close-btn" id="koneczny-close" title="Zamknij panel">
            <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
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

    // Jeśli analiza jest w trakcie ładowania, NIE przerywamy loader'a i nie ładujemy fałszywych wartości domyślnych
    if (isAnalysisRunning) {
      return;
    }

    refreshFabUi();
    if (analysisState === S.STOPPED) {
      renderStoppedView(lastStopElapsed);
      return;
    }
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
  let analysisStartTime = null;

  function startHeaderTimer() {
    if (analysisTimerInterval) {
      clearInterval(analysisTimerInterval);
      analysisTimerInterval = null;
    }
    const timerEl = shadow.getElementById('koneczny-header-timer');
    analysisStartTime = performance.now();
    if (timerEl) {
      timerEl.style.display = 'inline-flex';
      timerEl.style.background = '#eff6ff';
      timerEl.style.borderColor = '#bfdbfe';
      timerEl.style.color = '#1d4ed8';
      timerEl.title = 'Trwa ładowanie i analiza tekstu...';
      timerEl.textContent = '⏱️ 0.0s';
    }

    analysisTimerInterval = setInterval(() => {
      if (!analysisStartTime) return;
      const elapsed = ((performance.now() - analysisStartTime) / 1000).toFixed(1);
      const el = shadow.getElementById('koneczny-header-timer');
      if (el) {
        el.textContent = `⏱️ ${elapsed}s`;
      }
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
    if (success) {
      timerEl.style.display = 'inline-flex';
      timerEl.style.background = '#ecfdf5';
      timerEl.style.borderColor = '#a7f3d0';
      timerEl.style.color = '#047857';
      timerEl.title = `Czas załadowania i analizy: ${elapsed}s`;
      timerEl.textContent = `⏱️ ${elapsed}s`;
    } else {
      timerEl.style.display = 'inline-flex';
      timerEl.style.background = '#fef2f2';
      timerEl.style.borderColor = '#fecaca';
      timerEl.style.color = '#b91c1c';
      timerEl.title = `Analiza przerwana po: ${elapsed}s`;
      timerEl.textContent = `⏱️ ${elapsed}s`;
    }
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
  // ── Stan analizy: Stop, wynik zachowany do odświeżenia strony, świadome „Analizuj ponownie” ──
  // Wynik trzymamy w pamięci tego content scriptu (window.konecznyResults + poniższe zmienne):
  // przeżywa zamknięcie panelu i popupu, ginie przy odświeżeniu strony. Zob. services/analysisSession.js.
  const Session = globalThis.KonecznySession;
  const S = Session.STATES;
  let analysisState = S.IDLE;
  let currentRun = null;      // { id, port, stopped, rejectStop, startedAt }
  let runSeq = 0;
  let resultFinishedAt = null; // znacznik czasu ostatniego gotowego wyniku
  let resultKey = null;        // adres strony (bez #), której dotyczy wynik
  let stateKey = null;         // adres strony, której dotyczy bieżący stan (zatrzymano/błąd)
  let lastStopElapsed = null;  // ile sekund trwała analiza przed Stop (do przerysowania po zmianie języka)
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
    if (analysisState === S.RUNNING || analysisState === S.IDLE) return;
    const key = analysisState === S.DONE ? resultKey : stateKey;
    if (Session.isSameDocumentKey(key, location.href)) return;
    console.log('[Koneczny] Zmienił się adres strony: zapisany wynik dotyczy poprzedniej strony, stan wyczyszczony.');
    window.konecznyResults = null;
    resultFinishedAt = null;
    resultKey = null;
    stateKey = null;
    content.innerHTML = '';
    setAnalysisState(S.IDLE);
  }

  /** Pasek nad wynikiem: kiedy powstał + świadome „Analizuj ponownie”. */
  function injectResultBar() {
    if (!content || resultFinishedAt === null) return;
    const old = content.querySelector('[data-result-bar]');
    if (old) old.remove();
    content.insertAdjacentHTML('afterbegin', `
      <div class="kz-bar kz-bar-done" data-result-bar>
        <span id="koneczny-result-info">${escapeHtml(Session.resultInfoText(resultFinishedAt, Date.now(), currentLanguage))}</span>
        <button class="kz-btn kz-btn-run" id="koneczny-reanalyze-btn" type="button" title="${escapeHtml(t('Nowa analiza tej strony: wysyła nowe zapytania do Gemini i zużywa tokeny.', 'New analysis of this page: sends new Gemini requests and uses tokens.'))}">↻ ${t('Analizuj ponownie', 'Analyse again')} <small>${t('zużyje tokeny', 'uses tokens')}</small></button>
      </div>`);
    const btn = content.querySelector('#koneczny-reanalyze-btn');
    if (btn) btn.addEventListener('click', () => runAnalysis());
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

  function renderStoppedView(elapsedSec) {
    lastStopElapsed = elapsedSec;
    const secs = typeof elapsedSec === 'number' && !isNaN(elapsedSec) ? elapsedSec.toFixed(1) : '?';
    const prev = hasSavedResult();
    content.innerHTML = `
      <div class="kz-state-card" data-state-view="stopped">
        <h3>■ ${t('Analiza zatrzymana', 'Analysis stopped')}</h3>
        <div>${t(
          `Zatrzymano po ${secs} s. Połączenie z Gemini zostało zerwane i żadne kolejne zapytanie nie zostało wysłane.`,
          `Stopped after ${secs} s. The Gemini connection was cut and no further request was sent.`)}</div>
        <div style="margin-top: 6px; font-size: 11.5px; color: #52525b;">${t(
          'Zapytania wysłane przed Stop Gemini mogło już policzyć; po Stop nie idzie żadne nowe.',
          'Requests sent before Stop may already be billed by Gemini; nothing new is sent after Stop.')}</div>
        <div class="kz-state-actions">
          <button class="kz-btn kz-btn-run" id="koneczny-restart-btn" type="button" title="${escapeHtml(t('Wysyła nowe zapytania do Gemini i zużywa tokeny.', 'Sends new Gemini requests and uses tokens.'))}">↻ ${t('Uruchom ponownie', 'Run again')} <small>${t('zużyje tokeny', 'uses tokens')}</small></button>
          ${prev ? `<button class="kz-btn kz-btn-quiet" id="koneczny-show-prev-btn" type="button">${t(`Pokaż poprzedni wynik z ${Session.formatClock(resultFinishedAt)}`, `Show previous result from ${Session.formatClock(resultFinishedAt)}`)} <small>${t('bez tokenów', 'no tokens')}</small></button>` : ''}
        </div>
      </div>`;
    const r = content.querySelector('#koneczny-restart-btn');
    if (r) r.addEventListener('click', () => runAnalysis());
    const p = content.querySelector('#koneczny-show-prev-btn');
    if (p) p.addEventListener('click', showPreviousResult);
  }

  /** Stop: zrywa port koneczny-analyze (service worker przerywa fetch do Gemini przez AbortController). */
  function stopAnalysis() {
    const run = currentRun;
    if (analysisState !== S.RUNNING || !run) return;
    run.stopped = true;
    currentRun = null;
    if (run.port) {
      try { run.port.postMessage({ action: 'CANCEL' }); } catch (_) { /* port już zamknięty */ }
      try { run.port.disconnect(); } catch (_) { /* port już zamknięty */ }
    }
    if (typeof run.rejectStop === 'function') run.rejectStop();
    clearInterval(window.konecznyLoadingInterval);
    if (trigger) trigger.classList.remove('spinning');
    const elapsed = stopHeaderTimer(false);
    console.warn(`[Koneczny] Stop: analiza przerwana po ${elapsed}s, port koneczny-analyze rozłączony.`);
    stateKey = Session.pageKey(location.href);
    setAnalysisState(S.STOPPED);
    renderStoppedView(elapsed);
  }

  if (fabActionBtn) {
    fabActionBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    fabActionBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = fabActionBtn.dataset.action;
      if (action === 'stop') {
        stopAnalysis();
      } else if (action === 'restart') {
        panel.classList.add('open');
        runAnalysis();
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
        if (action === 'open-and-run') {
          runAnalysis();
        } else {
          // Zapisany wynik / stan zatrzymania / błąd: tylko pokazujemy, bez żadnego zapytania
          console.log(`[Koneczny] Otwarto panel w stanie „${analysisState}”: bez nowego zapytania do Gemini.`);
          updateResultInfo();
        }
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
        wersja: chrome.runtime?.getManifest?.()?.version || "3.0.0",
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
  async function runAnalysis() {
    // Nigdy dwie analizy naraz: drugie kliknięcie w trakcie nie wydaje drugi raz tokenów
    if (!Session.transition(analysisState, 'start')) {
      console.warn('[Koneczny] Analiza już trwa: pomijam drugie uruchomienie.');
      return;
    }
    const run = { id: ++runSeq, port: null, stopped: false, rejectStop: null, startedAt: Date.now() };
    const stopPromise = new Promise((_, reject) => {
      run.rejectStop = () => {
        const e = new Error('Analiza zatrzymana przez użytkownika.');
        e.userAborted = true;
        reject(e);
      };
    });
    stopPromise.catch(() => {});
    currentRun = run;
    setAnalysisState(S.RUNNING);
    if (trigger) trigger.classList.add('spinning');
    startHeaderTimer();

    content.innerHTML = `
      <div class="loader" style="padding: 30px 15px; text-align: center;">
        <div style="display: flex; align-items: center; justify-content: center; gap: 14px; max-width: 897px; margin: 0 auto;">
          <!-- Bubble Left: Historiosophical statements (Wymiar zunifikowany: flex-1, h-32) -->
          <div style="flex: 1; min-width: 190px; height: 110px; background: #252e42; color: #ffffff; padding: 12px 14px; border-radius: 14px; box-shadow: 0 4px 16px rgba(0,0,0,0.3); border: 1px solid rgba(139, 92, 246, 0.4); display: flex; flex-direction: column; justify-content: space-between; text-align: right;">
            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px; font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #818cf8;">
              <span>📜</span>
              <span>PROFESOR BADA TEKST</span>
            </div>
            <div id="loader-label-text" style="font-size: 12px; font-weight: 700; color: #f1f5f9; line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">Profesor bada strukturę cywilizacyjną...</div>
            <div style="font-size: 10px; color: #94a3b8; font-weight: 500;">
              Ewaluacja relacji rodzina vs państwo
            </div>
          </div>

          <!-- Centralny Portret Profesora z Aurą (Wymiar zunifikowany: 116px x 116px) -->
          <div style="position: relative; z-index: 10; flex-shrink: 0; display: flex; align-items: center; justify-content: center; width: 116px; height: 116px; margin: 0 6px;">
            <!-- 1. Tło aury -->
            <div class="loader-aura" style="position: absolute; inset: 0; border-radius: 50%;"></div>

            <!-- 2. Zewnętrzne pierścienie dynamiczne z przerywanymi liniami -->
            <div class="loader-ring" style="position: absolute; inset: -8px; border-radius: 50%; pointer-events: none;"></div>

            <!-- 3. Główny portret -->
            <div style="position: relative; width: 88px; height: 88px; border-radius: 50%; overflow: hidden; border: 2.5px solid rgba(255, 255, 255, 0.95); box-shadow: 0 16px 32px rgba(0,0,0,0.6); background: #0f172a; z-index: 10;">
              <img src="${konecznyImg}" alt="Profesor Feliks Koneczny" style="width: 100%; height: 100%; object-fit: cover; filter: grayscale(100%) contrast(125%); display: block;">
            </div>


          </div>

          <!-- Prawy Moduł: HASŁO / GADŻET (Wymiar zunifikowany: flex-1, h-32) -->
          <div style="flex: 1; min-width: 190px; height: 110px; background: #252e42; color: #ffffff; padding: 12px 14px; border-radius: 14px; box-shadow: 0 4px 16px rgba(0,0,0,0.3); border: 1px solid rgba(16, 185, 129, 0.4); display: flex; flex-direction: column; justify-content: space-between; text-align: left;">
            <div style="display: flex; align-items: center; gap: 6px; font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #fbbf24;">
              <span id="loader-gadget-icon">☕</span>
              <span id="loader-gadget-header">HASŁO NA KUBEK</span>
            </div>
            <div id="loader-gadget-text" style="font-size: 12px; font-weight: 700; color: #f1f5f9; line-height: 1.35; font-style: italic; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">"Etyka przed ustawą — kawę piję z prawa prywatnego."</div>
            <div style="font-size: 10px; color: #94a3b8; font-weight: 500;">
              Klucz do tożsamości cywilizacyjnej
            </div>
          </div>
        </div>
      </div>
    `;
    content.insertAdjacentHTML('afterbegin', `
      <div class="kz-bar kz-bar-running" data-run-bar>
        <span>${t('Analiza w toku: trwają zapytania do Gemini (zużywają tokeny). Stop zrywa połączenie i nie wysyła kolejnych.', 'Analysis running: Gemini requests in progress (using tokens). Stop cuts the connection and sends no more.')}</span>
        <button class="kz-btn kz-btn-stop" id="koneczny-stop-btn" type="button">■ ${t('Stop', 'Stop')}</button>
      </div>`);
    const panelStopBtn = content.querySelector('#koneczny-stop-btn');
    if (panelStopBtn) panelStopBtn.addEventListener('click', stopAnalysis);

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
      }

      if (gadgetHeader && gadgetText) {
        if (gadgetCycle === 0) {
          gadgetHeader.textContent = "☕ HASŁO NA KUBEK";
          gadgetHeader.style.color = "#34d399";
          gadgetText.textContent = mugSlogans[mIdx % mugSlogans.length];
          mIdx++;
        } else {
          gadgetHeader.textContent = "👕 HASŁO NA KOSZULKĘ";
          gadgetHeader.style.color = "#60a5fa";
          gadgetText.textContent = tshirtSlogans[tIdx % tshirtSlogans.length];
          tIdx++;
        }
        gadgetCycle = (gadgetCycle + 1) % 2;
      }
    }, 2800);

    try {
      const config = await getStorageData();
      if (run.stopped) return;
      const apiKey = config.apiKey || '';
      const pageData = extractCleanText();
      let reqBody;
      if (pageData && pageData.pdf_url) {
        reqBody = { pdf_url: pageData.pdf_url, url: window.location.href, title: document.title };
      } else {
        if (!pageData || pageData.length < 50) {
          throw new Error('Niewystarczająca ilość tekstu na stronie.');
        }
        reqBody = { text: pageData, url: window.location.href, title: document.title };
      }

      const extVer = chrome.runtime?.getManifest?.()?.version || '?';
      console.log(
        `[Koneczny v${extVer}] Start analizy:`,
        {
          isPdf: Boolean(reqBody.pdf_url),
          textLen: reqBody.text ? reqBody.text.length : 0,
          hasApiKey: Boolean(apiKey),
        }
      );

      let newData;
      const bgPromise = new Promise((resolve, reject) => {
        let settled = false;
        const port = chrome.runtime.connect({ name: 'koneczny-analyze' });
        run.port = port;
        console.log(`[Koneczny v${extVer}] Połączono z Service Workerem (Port: koneczny-analyze)`);

        port.onMessage.addListener((msg) => {
          if (!msg || msg.type === 'KEEPALIVE') return;
          if (msg.type === 'LOG') {
            const fn = msg.level === 'error' ? console.error : msg.level === 'warn' ? console.warn : console.log;
            fn(`[Koneczny SW] ${msg.message}`);
            return;
          }
          if (msg.type === 'RESULT') {
            settled = true;
            try { port.disconnect(); } catch {}
            resolve(msg);
          }
        });

        port.onDisconnect.addListener(() => {
          if (!settled) {
            const errMsg = chrome.runtime.lastError?.message || 'Połączenie z Service Workerem wtyczki zostało przerwane.';
            console.error(`[Koneczny v${extVer}] Port rozłączony przed odpowiedzią:`, errMsg);
            reject(new Error(errMsg));
          }
        });

        port.postMessage({ action: 'ANALYZE_TEXT', payload: reqBody, apiKey });
      });
      bgPromise.catch(() => {});
      // Stop odrzuca stopPromise natychmiast (nie czekamy na service worker)
      const bgResult = await Promise.race([bgPromise, stopPromise]);
      if (run.stopped) return;
      currentRun = null;

      if (!bgResult || !bgResult.ok) {
        console.error(`[Koneczny v${extVer}] Błąd analizy z Service Workera:`, bgResult?.error);
        const e = new Error(bgResult?.error || 'Błąd analizy bezpośredniej w Chrome.');
        if (bgResult && bgResult.aborted) e.userAborted = true;
        throw e;
      }
      newData = bgResult.data;
      console.log(`[Koneczny v${extVer}] Odebrano wynik analizy:`, {
        key: newData?.v3?.result?.key,
        status: newData?.v3?.result?.status,
        analyzed_via: newData?.analyzed_via,
      });
      clearInterval(window.konecznyLoadingInterval);
      const durationSec = stopHeaderTimer(true);
      if (durationSec !== null && !isNaN(durationSec) && newData) {
        newData.analysis_duration_seconds = durationSec;
      }
      const rawTextExtracted = (typeof pageData === 'string' ? pageData : (pageData && pageData.pdf_url ? `Dokument PDF: ${pageData.pdf_url}` : ''));
      window.konecznyResults = { ...newData, source_text: rawTextExtracted };
      if (run.stopped) return;
      currentRun = null;
      resultFinishedAt = Date.now();
      resultKey = Session.pageKey(location.href);
      setAnalysisState(S.DONE);
      console.log(`[Koneczny] Wynik zapisany w pamięci karty do odświeżenia strony (${Session.formatClock(resultFinishedAt)}).`);
      renderResults();

    } catch (err) {
      if (run.stopped) return; // Stop już pokazał swój widok
      currentRun = null;
      stateKey = Session.pageKey(location.href);
      setAnalysisState(err && err.userAborted ? S.STOPPED : S.ERROR);
      if (trigger) trigger.classList.remove('spinning');
      if (err && err.userAborted) {
        clearInterval(window.konecznyLoadingInterval);
        renderStoppedView(stopHeaderTimer(false));
        return;
      }
      clearInterval(window.konecznyLoadingInterval);
      stopHeaderTimer(false);

      const errText = err.message || '';
      const isQuotaError = errText.includes('429') || errText.includes('Quota') || errText.includes('RESOURCE_EXHAUSTED') || errText.includes('limit');

      content.innerHTML = `
        <div data-state-view="error" style="padding: 16px; background: #fef2f2; border: 1px solid #ef4444; border-radius: 10px; margin: 15px; text-align: left; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.15);">
          <div style="font-weight: 700; color: #b91c1c; font-size: 15px; margin-bottom: 8px; display: flex; align-items: center; gap: 8px;">
            ${isQuotaError ? 'Przekroczono limit API Gemini (Quota 429)' : 'Błąd analizy danych'}
          </div>
          <div style="font-size: 13px; color: #7f1d1d; line-height: 1.5; margin-bottom: 12px; font-family: monospace; white-space: pre-wrap; word-break: break-word; max-height: 140px; overflow-y: auto; background: #fff; border: 1px solid #fecaca; padding: 8px 10px; border-radius: 6px;">
            ${escapeHtml(errText)}
          </div>
          <div style="font-size: 12px; color: #991b1b; border-top: 1px dashed rgba(239,68,68,0.3); padding-top: 10px; line-height: 1.4;">
            <strong>Powód braku danych:</strong> ${isQuotaError ? 'Klucz Gemini API osiągnął darmowy limit zapytań (RPM/RPD). Poczekaj około 30–60 sekund na odnowienie puli i spróbuj ponownie.' : 'Sprawdź klucz Gemini API w ustawieniach wtyczki (ikona na pasku Chrome) i połączenie z internetem.'}
          </div>
          <button id="retry-analysis-btn" style="margin-top: 14px; display: block; box-sizing: border-box; width: 100%; padding: 10px; background: #ef4444; color: #fff; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; transition: background 0.2s;" onmouseover="this.style.background='#dc2626'" onmouseout="this.style.background='#ef4444'">
            Spróbuj ponownie (nowe zapytania do Gemini, zużyje tokeny)
          </button>
        </div>
      `;

      const retryBtn = content.querySelector('#retry-analysis-btn');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => {
          content.innerHTML = '<div style="padding:20px; text-align:center; color:#a1a1aa;">Ponowne uruchamianie analizy...</div>';
          runAnalysis();
        });
      }
      if (hasSavedResult()) {
        retryBtn?.insertAdjacentHTML('afterend', `<button class="kz-btn kz-btn-quiet" id="koneczny-show-prev-btn" type="button" style="margin-top: 8px; width: 100%; justify-content: center;">${t(`Pokaż poprzedni wynik z ${Session.formatClock(resultFinishedAt)}`, `Show previous result from ${Session.formatClock(resultFinishedAt)}`)} <small>${t('bez tokenów', 'no tokens')}</small></button>`);
        content.querySelector('#koneczny-show-prev-btn')?.addEventListener('click', showPreviousResult);
      }
    }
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
          <div class="koneczny-verdict-vetoes" style="margin-top: 8px; font-size: 11.5px; color: #cbd5e1; line-height: 1.5;">
            <span style="font-weight: 700; color: #fca5a5;">${t('Złamane weta:', 'Broken vetoes:')}</span>
            ${broken.map(v => `<span class="koneczny-verdict-veto" data-id="${escapeHtml(v.id)}" data-civ="${escapeHtml(v.civ)}" style="display: inline-block; margin: 0 6px 2px 0; padding: 1px 7px; border: 1px solid #5b2a35; border-radius: 6px; background: #1f1219;"><b style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${escapeHtml(v.id)}</b> · ${escapeHtml(CIV[v.civ] || v.civ)}${v.answer ? ` · ${t('odpowiedź', 'answer')} ${escapeHtml(v.answer)}` : ''}</span>`).join('')}
          </div>` : '';
    const notesHtml = notes.length ? `
          <ul class="koneczny-verdict-notes" style="margin: 8px 0 0 0; padding-left: 18px; font-size: 11.5px; color: #94a3b8; line-height: 1.45;">
            ${notes.map(n => `<li>${escapeHtml(n)}</li>`).join('')}
          </ul>` : '';
    return `
        <section class="koneczny-verdict" aria-label="${t('Cywilizacja', 'Civilization')}" data-key="${escapeHtml(res.key || 'undetermined')}" data-status="${escapeHtml(res.status || 'undetermined')}">
          <div style="display: grid; grid-template-columns: minmax(90px, 140px) minmax(0, 1fr); gap: 10px; align-items: center;">
            <div style="font-size: 11.5px; color: #94a3b8;">${t('Cywilizacja', 'Civilization')}</div>
            <div class="koneczny-verdict-main">${RC ? RC.verdictHtml(res) : escapeHtml(res.key || '')}</div>
          </div>
          <div style="margin-top: 6px; font-size: 11px; color: #94a3b8;">${t(
            `Odpowiedzi z cytatem: ${answered} z ${total}. Status to ocena jakościowa, nie liczba (PD s. 119).`,
            `Answers with a quote: ${answered} of ${total}. The status is a qualitative assessment, not a number (PD p. 119).`)}</div>
          ${brokenHtml}
          ${notesHtml}
        </section>`;
  }

  function renderResultsBody() {
    if (trigger) trigger.classList.remove('spinning');
    const data = window.konecznyResults;

    const timerEl = shadow.getElementById('koneczny-header-timer');
    if (timerEl && data && typeof data.analysis_duration_seconds === 'number') {
      timerEl.style.display = 'inline-flex';
      timerEl.style.background = '#ecfdf5';
      timerEl.style.borderColor = '#a7f3d0';
      timerEl.style.color = '#047857';
      timerEl.title = `Czas załadowania i analizy: ${data.analysis_duration_seconds.toFixed(1)}s`;
      timerEl.textContent = `⏱️ ${data.analysis_duration_seconds.toFixed(1)}s`;
    }

    const res = data && data.v3 && data.v3.result;
    if (!res) {
      content.innerHTML = `<div data-state-view="error" class="kz-state-card"><h3>${t('Brak wyniku analizy', 'No analysis result')}</h3><div>${t('Service worker nie zwrócił wyniku v3.', 'The service worker returned no v3 result.')}</div></div>`;
      return;
    }
    lastAnalysisResultData = data;
    const statements = (globalThis.STWIERDZENIA_V3 && globalThis.STWIERDZENIA_V3.stwierdzenia) || [];

    content.innerHTML = `
      <div class="koneczny-dashboard" style="margin: 12px 16px 12px 16px; padding: 14px 14px; background: linear-gradient(135deg, rgba(30, 41, 59, 0.85) 0%, rgba(15, 23, 42, 0.95) 100%); border: 1px solid rgba(139, 92, 246, 0.35); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.35);">
        ${verdictSectionHtml(res, statements.length || 131)}
      </div>
      <div class="koneczny-v3-view" style="margin: 0 16px 16px 16px;"></div>
      <div class="footer-section" style="padding: 15px 20px 25px 20px; text-align: center; border-top: 1px solid rgba(255,255,255,0.08); margin-top: 20px;">
        <button class="download-btn download-action-btn" style="padding: 8px 18px; font-size: 12.5px;">
          ${t('Pobierz Raport Wyników (JSON)', 'Download Analysis Report (JSON)')}
        </button>
        <div style="margin-top: 14px; font-size: 11px; color: #94a3b8; line-height: 1.4; max-width: 600px; margin-left: auto; margin-right: auto;">
          ${t('Narzędzie badawczo-edukacyjne oparte na historyczno-filozoficznej metodzie porównawczej prof. Feliksa Konecznego (1862–1949).', 'Research and educational tool based on the comparative historiosophical method of Prof. Feliks Koneczny (1862–1949).')}
        </div>
      </div>
    `;

    try {
      globalThis.ResultViewV3.render(content.querySelector('.koneczny-v3-view'), res, statements, data.v3.answers || {});
    } catch (e) {
      console.warn('[Koneczny] widok v3 nie powstał:', e);
    }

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
