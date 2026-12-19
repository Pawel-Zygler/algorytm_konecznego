document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const settingsForm = document.getElementById('settingsForm');
  const saveBtn = document.getElementById('saveBtn');
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const versionTag = document.getElementById('versionTag');

  if (versionTag && typeof chrome !== 'undefined' && chrome.runtime?.getManifest) {
    const ver = chrome.runtime.getManifest()?.version;
    if (ver) versionTag.textContent = `v${ver}`;
  }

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

  chrome.storage.local.get(['apiKey'], (res) => {
    const savedKey = res?.apiKey || '';
    apiKeyInput.value = savedKey;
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

  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const key = apiKeyInput.value.trim();
    chrome.storage.local.set({ apiKey: key }, () => {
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
