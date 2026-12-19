/*
 * Porządki w chrome.storage.local po usunięciu dawnego silnika (wtyczka liczy już tylko v3).
 *
 * Klucze, które nic już nie znaczą i są usuwane przy starcie service workera:
 *   modelVersion     — dawny przełącznik wersji algorytmu w popupie (każda wartość = v3)
 *   analysisMode     — dawne tryby analizy w popupie
 *   selectedIndices  — dawny wybór indeksów do analizy
 *   koneczny_history — dawna historia wyników Quincunxa per adres strony
 * Zostają: apiKey, konecznyLang, konecznyFabBottom, konecznyFabHidden.
 *
 * UMD: service worker → globalThis.KonecznySettings; Node (testy) → module.exports.
 */
(function (root) {
  'use strict';

  const OBSOLETE_KEYS = ['modelVersion', 'analysisMode', 'selectedIndices', 'koneczny_history'];
  const KEPT_KEYS = ['apiKey', 'konecznyLang', 'konecznyFabBottom', 'konecznyFabHidden'];

  /** Które z przestarzałych kluczy są w zapisanych ustawieniach (dowolna wartość, także śmieci). */
  function obsoleteKeysIn(stored) {
    if (!stored || typeof stored !== 'object') return [];
    return OBSOLETE_KEYS.filter((k) => Object.prototype.hasOwnProperty.call(stored, k));
  }

  /** Usuwa przestarzałe klucze z chrome.storage.local. Zwraca Promise z listą usuniętych kluczy. */
  function cleanup(area) {
    return new Promise((resolve) => {
      if (!area || typeof area.get !== 'function' || typeof area.remove !== 'function') return resolve([]);
      try {
        area.get(OBSOLETE_KEYS, (stored) => {
          const keys = obsoleteKeysIn(stored);
          if (!keys.length) return resolve([]);
          area.remove(keys, () => resolve(keys));
        });
      } catch (e) {
        resolve([]);
      }
    });
  }

  const api = { OBSOLETE_KEYS, KEPT_KEYS, obsoleteKeysIn, cleanup };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.KonecznySettings = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
