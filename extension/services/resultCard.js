/*
 * Algorytm Konecznego — „Karta wyniku” (kompaktowy widok wyników dashboardu, wariant A).
 *
 * Każdy wiersz pokazuje tylko aktywny wynik (z ikoną ⓘ), a nieaktywne opcje są schowane
 * pod przyciskiem „+N”. Kroki rozwoju zrzeszenia to jeden pasek; karta kroku otwiera się po kliknięciu.
 *
 * Czysty moduł bez zależności. Działa w trzech środowiskach:
 *  - content script wtyczki (manifest.json, przed content.js) → globalThis.KonecznyResultCard
 *  - strona testowa w przeglądarce (testy integracyjne Playwright) → window.KonecznyResultCard
 *  - Node (testy jednostkowe Playwright) → module.exports
 */
(function (root) {
  'use strict';

  /** Dzieli opcje wiersza na aktywną i nieaktywne (kolejność nieaktywnych bez zmian). */
  function splitOptions(options, activeKey) {
    const list = Array.isArray(options) ? options.filter(Boolean) : [];
    const active = list.find(o => o.key === activeKey) || null;
    const inactive = list.filter(o => o !== active);
    return { active, inactive };
  }

  /** Etykieta przycisku rozwijania: „+N” (zwinięte) albo „zwiń” / „less” (rozwinięte). */
  function toggleLabel(count, expanded, lang) {
    if (expanded) return lang === 'en' ? 'less' : 'zwiń';
    return `+${Math.max(0, count | 0)}`;
  }

  /** Opis dostępności przycisku rozwijania. */
  function toggleAriaLabel(count, rowLabel, lang) {
    const n = Math.max(0, count | 0);
    return lang === 'en'
      ? `Show ${n} other option${n === 1 ? '' : 's'}: ${rowLabel}`
      : `Pokaż pozostałe opcje (${n}): ${rowLabel}`;
  }

  /**
   * Stan kroku na pasku rozwoju: 'reached' (osiągnięty), 'done' (zaliczony wcześniej),
   * 'partly' (w toku), 'open' (pozostałe).
   */
  function stepStatus(idx, reachedIdx, state) {
    if (idx === reachedIdx) return 'reached';
    if (state === 'partly') return 'partly';
    if (idx < reachedIdx && (state === 'yes' || state === 'start')) return 'done';
    return 'open';
  }

  /**
   * Podpina przyciski „+N” (.rc-more[data-target]) w obrębie scopeEl.
   * Zwraca liczbę podpiętych przycisków.
   */
  function bindToggles(scopeEl, lang) {
    if (!scopeEl) return 0;
    let n = 0;
    scopeEl.querySelectorAll('.rc-more[data-target]').forEach(btn => {
      if (btn.dataset.rcBound === '1') return;
      const target = scopeEl.querySelector(`#${btn.dataset.target}`);
      if (!target) return;
      const count = parseInt(btn.dataset.count, 10) || 0;
      btn.dataset.rcBound = '1';
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const expanded = target.hidden;
        target.hidden = !expanded;
        btn.setAttribute('aria-expanded', String(expanded));
        btn.textContent = toggleLabel(count, expanded, lang);
      });
      n += 1;
    });
    return n;
  }

  /**
   * Podpina pasek kroków (.civ-stage-btn[data-stage]). Kliknięcie kroku otwiera kartę kroku
   * w detailEl (renderDetail(idx) → HTML); ponowne kliknięcie tego samego kroku ją zwija.
   * onSelect(idx | null) wołane po każdej zmianie.
   */
  function bindStageRail(scopeEl, detailEl, renderDetail, onSelect) {
    if (!scopeEl || !detailEl) return 0;
    const buttons = Array.from(scopeEl.querySelectorAll('.civ-stage-btn[data-stage]'));
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.stage, 10);
        const isOpenSame = !detailEl.hidden && detailEl.dataset.stage === String(idx);
        buttons.forEach(b => b.setAttribute('aria-pressed', 'false'));
        if (isOpenSame) {
          detailEl.hidden = true;
          detailEl.dataset.stage = '';
          if (onSelect) onSelect(null);
          return;
        }
        btn.setAttribute('aria-pressed', 'true');
        detailEl.innerHTML = renderDetail(idx);
        detailEl.dataset.stage = String(idx);
        detailEl.hidden = false;
        if (onSelect) onSelect(idx);
      });
    });
    return buttons.length;
  }

  const api = { splitOptions, toggleLabel, toggleAriaLabel, stepStatus, bindToggles, bindStageRail };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KonecznyResultCard = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
