document.addEventListener('DOMContentLoaded', () => {
  const modelVersionSelect = document.getElementById('modelVersion');
  const apiKeyInput = document.getElementById('apiKey');
  const settingsForm = document.getElementById('settingsForm');
  const saveBtn = document.getElementById('saveBtn');
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const versionTag = document.getElementById('versionTag');

  const btnTabMantis = document.getElementById('btnTabMantis');
  const btnTabLite = document.getElementById('btnTabLite');
  const btnTabFull = document.getElementById('btnTabFull');
  const tabContentMantis = document.getElementById('tabContentMantis');
  const tabContentLite = document.getElementById('tabContentLite');
  const tabContentFull = document.getElementById('tabContentFull');

  let activeMode = 'mantis';

  if (versionTag && typeof chrome !== 'undefined' && chrome.runtime?.getManifest) {
    const ver = chrome.runtime.getManifest()?.version;
    if (ver) versionTag.textContent = `v${ver}`;
  }

  function switchTab(mode) {
    activeMode = (mode === 'jmantis') ? 'mantis' : mode;
    [btnTabMantis, btnTabLite, btnTabFull].forEach(btn => {
      if (btn) {
        if (btn.dataset.tab === activeMode || (btn.dataset.tab === 'mantis' && activeMode === 'jmantis')) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      }
    });

    if (tabContentMantis) tabContentMantis.style.display = (activeMode === 'jmantis' || activeMode === 'mantis') ? 'block' : 'none';
    if (tabContentLite) tabContentLite.style.display = activeMode === 'lite' ? 'block' : 'none';
    if (tabContentFull) tabContentFull.style.display = activeMode === 'full' ? 'block' : 'none';
  }

  if (btnTabMantis) btnTabMantis.addEventListener('click', () => switchTab('mantis'));
  if (btnTabLite) btnTabLite.addEventListener('click', () => switchTab('lite'));
  if (btnTabFull) btnTabFull.addEventListener('click', () => switchTab('full'));

  function refreshStatusBadge(key) {
    statusDot.className = 'status-dot';
    if (key && key.trim()) {
      statusDot.classList.add('connected');
      statusText.textContent = 'Tryb Chrome (gotowy)';
    } else {
      statusDot.classList.add('error');
      statusText.textContent = 'Wpisz klucz Gemini API';
    }
  }

  // Load configuration from Chrome local storage
  chrome.storage.local.get(['apiKey', 'selectedIndices', 'analysisMode', 'modelVersion'], (res) => {
    if (modelVersionSelect && globalThis.ModelSwitch) {
      modelVersionSelect.value = globalThis.ModelSwitch.resolveVersion(res || {});
    }
    const savedKey = res?.apiKey || '';
    apiKeyInput.value = savedKey;

    const savedMode = res?.analysisMode || 'mantis';
    switchTab(savedMode);

    const savedIndices = (res && Array.isArray(res.selectedIndices))
      ? res.selectedIndices
      : ['duty_source', 'motivation', 'justice_nature', 'conscience_status', 'time_mastery', 'work_ethos', 'quincunx', 'health', 'truth_science', 'beauty_art'];
    const checkboxes = document.querySelectorAll('input[name="selectedIndices"]');
    checkboxes.forEach(cb => {
      cb.checked = savedIndices.includes(cb.value);
    });

    refreshStatusBadge(savedKey);
  });

  // Głowa Konecznego na stronach: widoczność i pozycja (zapisywane od razu, bez "Zapisz")
  const showFabCheckbox = document.getElementById('showFab');
  const resetFabPosBtn = document.getElementById('resetFabPosBtn');

  if (showFabCheckbox) {
    chrome.storage.local.get(['konecznyFabHidden'], (res) => {
      showFabCheckbox.checked = !(res && res.konecznyFabHidden);
    });
    showFabCheckbox.addEventListener('change', () => {
      chrome.storage.local.set({ konecznyFabHidden: !showFabCheckbox.checked });
    });
  }

  if (resetFabPosBtn) {
    resetFabPosBtn.addEventListener('click', () => {
      chrome.storage.local.remove('konecznyFabBottom', () => {
        resetFabPosBtn.textContent = 'Przywrócono!';
        setTimeout(() => { resetFabPosBtn.textContent = 'Przywróć pozycję'; }, 1500);
      });
    });
  }

  // Wersja algorytmu v2/v3 (docs/v3/KONTRAKT.md, część 5): zapisywana od razu, jak pozycja głowy
  if (modelVersionSelect) {
    modelVersionSelect.addEventListener('change', () => {
      chrome.storage.local.set({ modelVersion: modelVersionSelect.value });
    });
  }

  const selectAllBtn = document.getElementById('selectAllBtn');
  const deselectAllBtn = document.getElementById('deselectAllBtn');

  if (selectAllBtn) {
    selectAllBtn.addEventListener('click', () => {
      document.querySelectorAll('input[name="selectedIndices"]').forEach(cb => cb.checked = true);
    });
  }

  if (deselectAllBtn) {
    deselectAllBtn.addEventListener('click', () => {
      document.querySelectorAll('input[name="selectedIndices"]').forEach(cb => cb.checked = false);
    });
  }

  // Handle form submission with state class modifiers
  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const key = apiKeyInput.value.trim();

    const checkedBoxes = document.querySelectorAll('input[name="selectedIndices"]:checked');
    const selectedIndices = Array.from(checkedBoxes).map(cb => cb.value);

    chrome.storage.local.set({
      apiKey: key,
      selectedIndices: selectedIndices,
      analysisMode: activeMode,
      ...(modelVersionSelect ? { modelVersion: modelVersionSelect.value } : {})
    }, () => {
      saveBtn.textContent = 'Zapisano!';
      saveBtn.classList.add('btn-saved');

      setTimeout(() => {
        saveBtn.textContent = 'Zapisz';
        saveBtn.classList.remove('btn-saved');
      }, 1500);

      refreshStatusBadge(key);
    });
  });
});
