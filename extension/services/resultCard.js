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

  // ── Wynik „mieszanka”: najbliższe modele i odpowiedź, która rozbija klucz ──
  /**
   * Najbliższe modele dla wyniku „mieszanka”: do `max` pozycji z liczbowym podobieństwem,
   * od największego. Podobieństwo NIE jest udziałem (wyniki nie sumują się do 100).
   * @param {Array<{key:string,pct:number|null}>} similarity
   */
  function mixedNearest(similarity, max) {
    const n = typeof max === 'number' && max > 0 ? Math.floor(max) : 3;
    const list = Array.isArray(similarity) ? similarity.filter(x => x && typeof x.pct === 'number' && isFinite(x.pct)) : [];
    return list
      .slice()
      .sort((a, b) => b.pct - a.pct)
      .slice(0, n)
      .map(x => ({ ...x, pct: Math.max(0, Math.min(100, Math.round(x.pct))) }));
  }

  const LATIN_CONDITION_PHRASES = {
    family_emancipation: { pl: 'rodzina nie jest wyemancypowana spod rodu', en: 'the family is not emancipated from the clan' },
    public_law_separate: { pl: 'nie ma odrębnego prawa publicznego', en: 'there is no separate public law' },
    public_law_under_ethics: { pl: 'władza publiczna nie podlega etyce', en: 'public authority is not subject to ethics' }
  };

  function answerOf(facts, id) {
    const f = facts && facts[id];
    return f && typeof f.answer === 'string' ? f.answer : 'no_data';
  }

  /**
   * Która odpowiedź sprawia, że klucz Konecznego zwraca „mieszankę”. Odtwarza trzy gałęzie
   * `classify()` z konecznyModel.js, które kończą się wynikiem 'mixed'. Bez mieszanki → null.
   * @returns {{code:'spiritual_without_conditions'|'public_law_without_family'|'monogamy_private_law', facts:string[], text:string}|null}
   */
  function mixedConflict(facts, lang) {
    const en = lang === 'en';
    const sac = answerOf(facts, 'religion_governs_all_law');
    if (sac === 'yes') return null;
    const forces = answerOf(facts, 'forces_supremacy');
    const fam = answerOf(facts, 'family_emancipation');
    const pls = answerOf(facts, 'public_law_separate');
    const ethics = answerOf(facts, 'public_law_under_ethics');

    if (forces === 'spiritual') {
      const failed = [['family_emancipation', fam], ['public_law_separate', pls], ['public_law_under_ethics', ethics]]
        .filter(([, a]) => a === 'no').map(([id]) => id);
      if (!failed.length) return null;
      const list = failed.map(id => LATIN_CONDITION_PHRASES[id][en ? 'en' : 'pl']).join(en ? ' and ' : ' i ');
      const text = en
        ? `Spiritual forces take precedence (a feature of the Latin model), but ${list} (${failed.length > 1 ? 'necessary conditions' : 'a necessary condition'}, O wielości cywilizacji, pp. 227–228).`
        : `Siły duchowe mają pierwszeństwo (cecha modelu łacińskiego), ale ${list} (${failed.length > 1 ? 'warunki konieczne' : 'warunek konieczny'}, O wielości cywilizacji, s. 227–228).`;
      return { code: 'spiritual_without_conditions', facts: ['forces_supremacy', ...failed], text };
    }
    // Ścieżka łacińska bez danych o siłach, ale ze spełnionymi warunkami, kończy się „łacińską”.
    if (forces === 'no_data' && fam === 'yes' && pls === 'yes' && ethics === 'yes') return null;

    if (pls === 'yes' || pls === 'partly') {
      if (fam !== 'no') return null;
      return {
        code: 'public_law_without_family',
        facts: ['public_law_separate', 'family_emancipation'],
        text: en
          ? 'There is a separate public law, but the family is not emancipated from the clan (O ład w historii, pp. 14–16).'
          : 'Istnieje odrębne prawo publiczne, ale rodzina nie jest wyemancypowana spod rodu (O ład w historii, s. 14–16).'
      };
    }
    if (answerOf(facts, 'camp_order') === 'camp') return null;
    if (answerOf(facts, 'marriage_form') === 'monogamy' && pls === 'no') {
      return {
        code: 'monogamy_private_law',
        facts: ['marriage_form', 'public_law_separate'],
        text: en
          ? 'Monogamy alongside public life based on private law does not fit any branch of the key (O wielości cywilizacji, p. 234).'
          : 'Monogamia przy życiu publicznym opartym na prawie prywatnym nie pasuje do żadnej gałęzi klucza (O wielości cywilizacji, s. 234).'
      };
    }
    return null;
  }

  /**
   * Wariant 2 karty mieszanki: pola „zgodne / częściowo / sprzeczne / brak danych” dla pytań klucza
   * względem najbliższego modelu. Wejście: wynik KonecznyModel.profileAgreement().
   * @returns {{cells:Array<{fact:string,state:'ok'|'partly'|'no'|'nodata',answer:string,expected:string}>, agree:number, partly:number, conflict:number, known:number}}
   */
  function mixedFactCells(agreementList) {
    const list = Array.isArray(agreementList) ? agreementList.filter(x => x && typeof x.fact === 'string') : [];
    const cells = list.map(x => {
      const g = x.agreement;
      let state = 'nodata';
      if (typeof g === 'number' && isFinite(g)) state = g >= 1 ? 'ok' : (g <= 0 ? 'no' : 'partly');
      return { fact: x.fact, state, answer: x.answer, expected: x.expected };
    });
    const count = st => cells.filter(c => c.state === st).length;
    const agree = count('ok');
    const partly = count('partly');
    const conflict = count('no');
    return { cells, agree, partly, conflict, known: agree + partly + conflict };
  }

  /**
   * Model, z którym wariant 2 porównuje odpowiedzi: przypisana cywilizacja, jeśli ma profil;
   * w przeciwnym razie (mieszanka, nierozstrzygnięta, sakralna bez wariantu) najbliższy model.
   */
  function variantModelKey(activeKey, nearest, profileKeys) {
    const keys = Array.isArray(profileKeys) ? profileKeys : [];
    if (activeKey && keys.includes(activeKey)) return activeKey;
    const top = Array.isArray(nearest) && nearest[0] ? nearest[0].key : null;
    return top && (keys.length === 0 || keys.includes(top)) ? top : null;
  }

  const api = { splitOptions, toggleLabel, toggleAriaLabel, stepStatus, bindToggles, bindStageRail, mixedNearest, mixedConflict, mixedFactCells, variantModelKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KonecznyResultCard = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
