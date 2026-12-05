/*
 * Algorytm Konecznego — „Dlaczego taki wynik?” (tooltip na hover) + gradient natężenia.
 *
 * Czysty moduł bez zależności. Działa w trzech środowiskach:
 *  - content script wtyczki (ładowany w manifest.json przed content.js) → globalThis.KonecznyWhy
 *  - strona testowa w przeglądarce (testy integracyjne Playwright) → window.KonecznyWhy
 *  - Node (testy jednostkowe Playwright) → module.exports
 *
 * Moduł NIE zmienia logiki klasyfikacji. Opisuje jedynie, które kroki klucza Konecznego
 * (services/konecznyModel.js, „O wielości cywilizacji”, s. 234) i które pytania z indeksów
 * stoją za wynikiem.
 */
(function (root) {
  'use strict';

  // ── Progi (tylko do opisu; jedno źródło: shared/koneczny_model.json) ────────
  const KM = (root && root.KonecznyModel) || (typeof require === 'function' ? (() => { try { return require('./konecznyModel.js'); } catch (e) { return null; } })() : null);
  const THRESHOLDS = Object.freeze({
    sacral: (KM && KM.SACRAL_THRESHOLD) || 0.45, // sakralność ≥ próg → ścieżka sakralna
    dualism: 0.48, // dualizm prawny ≥ 0.48 → łacińska / dualizm
    personalismLow: 0.25 // personalizm < 0.25 → turańska (gdy brak dualizmu)
  });

  // ── Natężenie cech cywilizacji (gradient karty w sekcji 1) ────────────────
  // To miara natężenia, NIE ocena wartości. Skala 0–100 pkt.
  const INTENSITY_TIERS = Object.freeze([
    Object.freeze({ key: 'low', min: 0, max: 44, pl: 'słabe', en: 'low', fill: 0.38, glow: 0.22 }),
    Object.freeze({ key: 'medium', min: 45, max: 69, pl: 'umiarkowane', en: 'medium', fill: 0.58, glow: 0.34 }),
    Object.freeze({ key: 'strong', min: 70, max: 100, pl: 'silne', en: 'strong', fill: 0.82, glow: 0.48 })
  ]);

  // Indeksy, do których odwołuje się wyjaśnienie (klucz surowych ocen → nazwa indeksu)
  const INDEX_LABELS = Object.freeze({
    sacrality_scores: { index: 'SACRALITY_INDEX', pl: 'Sakralność', en: 'Sacrality' },
    legal_dualism_scores: { index: 'LEGAL_DUALISM_INDEX', pl: 'Dualizm prawny', en: 'Legal dualism' },
    law_source_pluralism_scores: { index: 'LAW_SOURCE_PLURALISM_INDEX', pl: 'Pluralizm źródeł prawa', en: 'Pluralism of law sources' },
    personalism_scores: { index: 'PERSONALISM_INDEX', pl: 'Personalizm', en: 'Personalism' },
    church_independence_scores: { index: 'CHURCH_INDEPENDENCE_INDEX', pl: 'Niezależność Kościoła', en: 'Church independence' },
    conscience_status_scores: { index: 'CONSCIENCE_STATUS_INDEX', pl: 'Status sumienia', en: 'Status of conscience' },
    administrative_responsibility_scores: { index: 'ADMINISTRATIVE_RESPONSIBILITY_INDEX', pl: 'Odpowiedzialność urzędnicza', en: 'Administrative responsibility' },
    public_morality_totality_scores: { index: 'PUBLIC_MORALITY_TOTALITY_INDEX', pl: 'Totalność moralności publicznej', en: 'Totality of public morality' },
    organism_mechanism_scores: { index: 'ORGANISM_MECHANISM_INDEX', pl: 'Organizm vs mechanizm', en: 'Organism vs mechanism' },
    family_law_autonomy_scores: { index: 'FAMILY_LAW_AUTONOMY_INDEX', pl: 'Autonomia prawa rodzinnego', en: 'Family law autonomy' },
    property_rights_stability_scores: { index: 'PROPERTY_RIGHTS_STABILITY_INDEX', pl: 'Trwałość prawa własności', en: 'Property rights stability' },
    inheritance_continuity_scores: { index: 'INHERITANCE_CONTINUITY_INDEX', pl: 'Ciągłość dziedziczenia', en: 'Inheritance continuity' }
  });

  // Które indeksy uzasadniają wynik danej sekcji i w którą stronę.
  // 'high' = wysoka ocena pytania wspiera aktywny wynik; 'low' = niska ocena go wspiera.
  const SACRAL_CIVS = ['arab', 'jewish', 'brahmin', 'sacral'];

  function evidencePlan(sectionKey, activeKey) {
    const hi = k => ({ scoreKey: k, direction: 'high' });
    const lo = k => ({ scoreKey: k, direction: 'low' });
    switch (sectionKey) {
      case 'civ':
        if (activeKey === 'latin') return [hi('legal_dualism_scores'), hi('personalism_scores'), hi('church_independence_scores'), lo('sacrality_scores')];
        if (activeKey === 'turanian') return [lo('personalism_scores'), lo('legal_dualism_scores'), lo('sacrality_scores')];
        if (SACRAL_CIVS.includes(activeKey)) return [hi('sacrality_scores'), lo('conscience_status_scores'), lo('legal_dualism_scores')];
        // bizantyńska, chińska, mieszanka
        return [lo('legal_dualism_scores'), lo('church_independence_scores'), lo('administrative_responsibility_scores'), lo('sacrality_scores')];
      case 'legal':
        if (activeKey === 'dualism') return [hi('legal_dualism_scores'), hi('law_source_pluralism_scores')];
        if (activeKey === 'monism_sacral') return [hi('sacrality_scores'), lo('legal_dualism_scores')];
        if (activeKey === 'monism_private') return [lo('legal_dualism_scores'), lo('personalism_scores')];
        return [lo('legal_dualism_scores'), lo('law_source_pluralism_scores')];
      case 'rel':
        if (activeKey === 'rel_universal') return [hi('church_independence_scores'), hi('conscience_status_scores'), lo('sacrality_scores')];
        if (activeKey === 'rel_areligious') return [lo('sacrality_scores'), lo('church_independence_scores')];
        return [hi('sacrality_scores'), lo('church_independence_scores')];
      case 'goal':
        if (activeKey === 'goal_beyond_exist') return [hi('administrative_responsibility_scores'), hi('public_morality_totality_scores'), hi('organism_mechanism_scores')];
        if (activeKey === 'goal_religious_formalism') return [hi('sacrality_scores'), lo('conscience_status_scores')];
        return [lo('administrative_responsibility_scores'), lo('organism_mechanism_scores'), lo('public_morality_totality_scores')];
      case 'fam':
        if (activeKey === 'fam_full_emanc') return [hi('family_law_autonomy_scores'), hi('property_rights_stability_scores'), hi('inheritance_continuity_scores')];
        return [lo('family_law_autonomy_scores'), lo('property_rights_stability_scores'), lo('inheritance_continuity_scores')];
      default:
        return [];
    }
  }

  // ── Pomocnicze ─────────────────────────────────────────────────────────────
  function tr(lang, pl, en) {
    return lang === 'en' ? en : pl;
  }

  function isScore(v) {
    return typeof v === 'number' && Number.isFinite(v) && v >= 0;
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function pct(v) {
    return Math.round(clamp01(v) * 100);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function truncate(str, max) {
    const s = String(str || '').replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    return s.slice(0, max - 1).replace(/[\s,.;:–-]+\S*$/, '') + '…';
  }

  function hexToRgba(hex, alpha) {
    let h = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(h)) h = '94a3b8';
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    const a = Math.max(0, Math.min(1, Number(alpha)));
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Number.isFinite(a) ? a : 1})`;
  }

  // ── Natężenie ──────────────────────────────────────────────────────────────
  function intensityTier(score) {
    if (typeof score !== 'number' || !Number.isFinite(score) || score < 0) return null;
    const s = Math.min(100, Math.round(score));
    return INTENSITY_TIERS.find(t => s >= t.min && s <= t.max) || null;
  }

  /**
   * Natężenie cech przypisanej cywilizacji.
   * @param {string} civKey
   * @param {{dual?:number, pers?:number, sacral?:number}} scores wartości 0–1 lub -1 (brak)
   * @param {Array<{key:string,pct:number}>} spectrum podobieństwo do modeli cywilizacji (pierwszeństwo)
   * @param {'pl'|'en'} lang
   * @returns {{score:number, tier:object, source:string, sourceKey:string}|null}
   */
  function computeCivIntensity(civKey, scores, spectrum, lang) {
    const s = scores || {};
    const inv = v => (isScore(v) ? 1 - clamp01(v) : -1);
    const leadingMap = {
      latin: { value: s.dual, key: 'legal_dualism', name: tr(lang, 'dualizm prawny', 'legal dualism') },
      byzantine: { value: inv(s.dual), key: 'legal_monism', name: tr(lang, 'monizm prawny (100 − dualizm)', 'legal monism (100 − dualism)') },
      chinese: { value: inv(s.dual), key: 'legal_monism', name: tr(lang, 'monizm prawny (100 − dualizm)', 'legal monism (100 − dualism)') },
      turanian: { value: inv(s.pers), key: 'collectivism', name: tr(lang, 'szereg gromadnościowy (100 − personalizm)', 'collectivist series (100 − personalism)') }
    };
    SACRAL_CIVS.forEach(k => {
      leadingMap[k] = { value: s.sacral, key: 'sacrality', name: tr(lang, 'sakralność', 'sacrality') };
    });

    // Mieszanka nie ma jednej liczby natężenia: karta pokazuje najbliższe modele
    // (resultCard.mixedNearest), a nie „silne · N pkt” najbliższego modelu.
    if (civKey === 'syncretic' || civKey === 'mixed') return null;

    const leading = leadingMap[civKey];
    let score = null;
    let source = null;
    let sourceKey = null;

    // 2.0: najpierw podobieństwo do modelu cywilizacji (odpowiedzi na pytania o fakty, s. 234–237),
    // dopiero bez niego — wiodący indeks.
    const items = Array.isArray(spectrum) ? spectrum.filter(x => x && typeof x.pct === 'number') : [];
    const sim = items.find(x => x.key === civKey);
    if (sim) {
      score = Math.max(0, Math.min(100, Math.round(sim.pct)));
      source = tr(lang, 'podobieństwo do modelu', 'similarity to the model');
      sourceKey = 'similarity';
    } else if (leading && isScore(leading.value)) {
      score = pct(leading.value);
      source = leading.name;
      sourceKey = leading.key;
    } else if (items.length > 0) {
      // Wynik spoza modeli (np. nierozstrzygnięty): najbliższy model
      const best = items.reduce((a, b) => (b.pct > a.pct ? b : a));
      score = Math.max(0, Math.min(100, Math.round(best.pct)));
      source = tr(lang, 'podobieństwo do najbliższego modelu', 'similarity to the closest model');
      sourceKey = 'similarity';
    }
    if (score === null) return null;
    return { score, tier: intensityTier(score), source, sourceKey };
  }

  /** Płynny gradient tła aktywnej karty: pełny kolor → wygaszenie przy wyniku. */
  function intensityBackground(colorHex, intensity) {
    if (!intensity || !intensity.tier) return hexToRgba(colorHex, 0.16);
    const s = intensity.score;
    const strong = hexToRgba(colorHex, intensity.tier.fill);
    const mid = hexToRgba(colorHex, intensity.tier.fill * 0.55);
    const faint = hexToRgba(colorHex, 0.05);
    const fadeEnd = Math.min(100, s + 12);
    return `linear-gradient(90deg, ${strong} 0%, ${mid} ${Math.max(0, s - 4)}%, ${faint} ${fadeEnd}%, ${faint} 100%)`;
  }

  /** Skala legendy: ciągły gradient 0–100 z progami tierów. */
  function intensityScaleBackground(colorHex) {
    const [low, med, strong] = INTENSITY_TIERS;
    return `linear-gradient(90deg, ${hexToRgba(colorHex, 0.08)} 0%, ${hexToRgba(colorHex, low.fill)} ${low.max}%, ${hexToRgba(colorHex, med.fill)} ${med.min}%, ${hexToRgba(colorHex, med.fill)} ${med.max}%, ${hexToRgba(colorHex, strong.fill)} ${strong.min}%, ${hexToRgba(colorHex, 1)} 100%)`;
  }

  // ── Dowody z pytań indeksów ────────────────────────────────────────────────
  /**
   * Zamienia surowe oceny pytań na listę dowodów z numerem i treścią pytania.
   * @param {Object<string, Object>} rawRatings data.raw_ratings
   * @param {Object<string, Object>} metaByScoreKey { legal_dualism_scores: LEGAL_DUALISM_META, ... }
   * @param {Array<{scoreKey:string, direction:'high'|'low'}>} plan
   */
  function collectEvidence(rawRatings, metaByScoreKey, plan, lang) {
    const out = [];
    (plan || []).forEach(({ scoreKey, direction }) => {
      const dict = rawRatings && rawRatings[scoreKey];
      if (!dict || typeof dict !== 'object') return;
      const meta = (metaByScoreKey && metaByScoreKey[scoreKey]) || {};
      const metaKeys = Object.keys(meta);
      const label = INDEX_LABELS[scoreKey] || { index: scoreKey.replace(/_scores$/, '').toUpperCase() + '_INDEX', pl: scoreKey, en: scoreKey };
      Object.entries(dict).forEach(([key, val]) => {
        const score = val && typeof val === 'object' ? val.score : val;
        if (!isScore(score)) return; // -1 = brak danych w tekście → nie jest dowodem
        const m = meta[key] || {};
        const pos = metaKeys.indexOf(key);
        const support = direction === 'high' ? clamp01(score) : 1 - clamp01(score);
        out.push({
          scoreKey,
          index: label.index,
          indexName: tr(lang, label.pl, label.en),
          key,
          number: pos >= 0 ? pos + 1 : null,
          name: m.name || key.replace(/_/g, ' '),
          question: m.question || '',
          score: clamp01(score),
          direction,
          support,
          explanation: (val && val.explanation) || ''
        });
      });
    });
    return out;
  }

  /**
   * Wybiera dowody: najpierw najmocniejsze pytanie z każdego indeksu po kolei
   * (kolejność planu = ważność indeksu dla wyniku), potem kolejne. Kontr-dowód: pytanie
   * najmocniej przemawiające przeciw wynikowi. Ocena dokładnie 0.5 jest neutralna i pomijana.
   */
  function pickEvidence(items, opts) {
    const o = Object.assign({ supportLimit: 3, counterLimit: 1 }, opts || {});
    const num = e => (e.number === null || e.number === undefined ? Infinity : e.number);
    // Remis siły → niższy numer pytania (kolejność jak w indeksie), potem klucz
    const byStrength = (a, b) => b.support - a.support || num(a) - num(b) || String(a.key).localeCompare(String(b.key));
    const groups = [];
    (items || []).forEach(e => {
      let g = groups.find(x => x.scoreKey === e.scoreKey);
      if (!g) { g = { scoreKey: e.scoreKey, items: [] }; groups.push(g); }
      if (e.support > 0.5) g.items.push(e); // 0.5 = neutralne → nie jest dowodem w żadną stronę
    });
    groups.forEach(g => g.items.sort(byStrength));
    const support = [];
    let round = 0;
    while (support.length < o.supportLimit && groups.some(g => g.items.length > round)) {
      groups.forEach(g => {
        if (support.length < o.supportLimit && g.items[round]) support.push(g.items[round]);
      });
      round += 1;
    }
    const counter = (items || []).filter(e => e.support < 0.5).sort((a, b) => a.support - b.support || String(a.key).localeCompare(String(b.key))).slice(0, o.counterLimit);
    return { support, counter };
  }

  // ── Reguła (ścieżka decyzji) z wartościami ─────────────────────────────────

  function fmtL(v, lang) {
    return isScore(v) ? `${pct(v)}%` : tr(lang, 'brak danych', 'no data');
  }

  /**
   * Linie reguły: jak z wartości indeksów powstał wynik sekcji.
   * ctx: { civKey, civLabel, primaryCivilization, mantisGates, sacral, dual, pers, spirit, ethic }
   */
  function sectionRule(sectionKey, activeKey, ctx, lang) {
    const c = ctx || {};
    const L = (pl, en) => tr(lang, pl, en);
    const sac = c.sacral;
    const lines = [];
    const sacralLine = isScore(sac)
      ? (sac >= THRESHOLDS.sacral
        ? L(`Sakralność ${fmtL(sac, lang)} ≥ 45% → ścieżka sakralna`, `Sacrality ${fmtL(sac, lang)} ≥ 45% → sacral path`)
        : L(`Sakralność ${fmtL(sac, lang)} < 45% → ścieżka świecka`, `Sacrality ${fmtL(sac, lang)} < 45% → secular path`))
      : L('Sakralność: brak danych', 'Sacrality: no data');

    if (sectionKey === 'civ') {
      if (Array.isArray(c.mantisGates) && c.mantisGates.length > 0) {
        const ORIGIN = { text: L('z tekstu', 'from text'), indices: L('z indeksów', 'from indices'), none: L('brak danych', 'no data') };
        c.mantisGates.forEach(g => {
          if (!g) return;
          const val = isScore(g.score) ? ` (${pct(g.score)}%)` : '';
          const name = g.name ? String(g.name) : `${L('Krok', 'Step')} ${g.gate}`;
          const ans = (g.answer_label || g.answer) ? ` = ${g.answer_label || g.answer}` : '';
          const org = g.origin && ORIGIN[g.origin] ? `, ${ORIGIN[g.origin]}` : '';
          const src = g.source ? `; ${g.source}` : '';
          const dec = String(g.decision || '').trim();
          lines.push(`${name}${ans}${val}${org || src ? ` [${(org + src).replace(/^[,;] /, '')}]` : ''}${dec ? ` → ${dec}` : ''}`);
        });
      } else {
        lines.push(sacralLine);
        if (!isScore(sac) || sac < THRESHOLDS.sacral) {
          const d = c.dual;
          lines.push(isScore(d) && d >= THRESHOLDS.dualism
            ? L(`Dualizm prawny ${fmtL(d, lang)} ≥ 48% → łacińska`, `Legal dualism ${fmtL(d, lang)} ≥ 48% → Latin`)
            : L(`Dualizm prawny ${fmtL(d, lang)} < 48% → monizm`, `Legal dualism ${fmtL(d, lang)} < 48% → monism`));
          if (!(isScore(d) && d >= THRESHOLDS.dualism)) {
            const p = c.pers;
            lines.push(isScore(p) && p < THRESHOLDS.personalismLow
              ? L(`Personalizm ${fmtL(p, lang)} < 25% → turańska`, `Personalism ${fmtL(p, lang)} < 25% → Turanian`)
              : L(`Personalizm ${fmtL(p, lang)} ≥ 25% → bizantyńska`, `Personalism ${fmtL(p, lang)} ≥ 25% → Byzantine`));
          }
        }
      }
      if (c.primaryCivilization) {
        lines.push(L(`Wynik silnika: ${c.primaryCivilization}`, `Engine result: ${c.primaryCivilization}`));
      }
      return lines;
    }

    const civPart = c.civLabel ? L(`cywilizacja: ${c.civLabel}`, `civilization: ${c.civLabel}`) : '';

    if (sectionKey === 'legal') {
      lines.push(L(
        'Wiersz mierzony pytaniami o fakty: czy prawo religijne obejmuje całe życie, czy prawo publiczne jest odrębne od prywatnego i czy podlega etyce (s. 234)',
        'Row measured by fact questions: does religious law cover all of life, is public law separate from private law, is it subject to ethics (p. 234)'
      ));
      if (isScore(c.dual)) lines.push(L(`Pomocniczo: dualizm prawny ${fmtL(c.dual, lang)}`, `Auxiliary: legal dualism ${fmtL(c.dual, lang)}`));
      if (civPart) lines.push(L(`Dla porównania ${civPart}`, `For comparison ${civPart}`));
      return lines;
    }

    // rel / goal / fam: kategoria wynika z przypisanej cywilizacji (+ sakralności)
    if (['rel', 'goal', 'fam'].includes(sectionKey)) {
      const FACT_Q = {
        rel: ['typ religii (uniwersalna, plemienna, kastowa, państwowa, bez religii)', 'type of religion (universal, tribal, caste, state, none)'],
        goal: ['cel życia zbiorowego wskazany w tekście', 'collective goal stated in the text'],
        fam: ['emancypacja rodziny spod rodu i forma małżeństwa', 'family emancipation from the clan and form of marriage']
      }[sectionKey];
      lines.push(L(
        `Wiersz mierzony osobnym pytaniem o fakt: ${FACT_Q[0]} — nie wynika z sekcji 1`,
        `Row measured by a separate fact question: ${FACT_Q[1]} — not derived from section 1`
      ));
      if (civPart) lines.push(L(`Dla porównania ${civPart}`, `For comparison ${civPart}`));
      return lines;
    }
    return lines;
  }

  // ── Model i HTML tooltipa ──────────────────────────────────────────────────
  const SECTION_TITLES = {
    civ: ['Cywilizacja', 'Civilization'],
    legal: ['Prawo', 'Law'],
    rel: ['Religia', 'Religion'],
    goal: ['Cele społeczeństwa', 'Societal goals'],
    fam: ['Emancypacja rodziny', 'Family emancipation']
  };

  /**
   * Buduje model wyjaśnienia dla sekcji.
   * input: { sectionKey, activeKey, activeLabel, color, rawRatings, metaByScoreKey, ctx, intensity, lang }
   */
  function buildWhy(input) {
    const i = input || {};
    const lang = i.lang === 'en' ? 'en' : 'pl';
    const plan = evidencePlan(i.sectionKey, i.activeKey);
    const items = collectEvidence(i.rawRatings, i.metaByScoreKey, plan, lang);
    const { support, counter } = pickEvidence(items);
    const titles = SECTION_TITLES[i.sectionKey] || [i.sectionKey, i.sectionKey];
    return {
      sectionKey: i.sectionKey,
      sectionTitle: tr(lang, titles[0], titles[1]),
      activeKey: i.activeKey,
      activeLabel: i.activeLabel || i.activeKey,
      color: i.color || '#38bdf8',
      rule: sectionRule(i.sectionKey, i.activeKey, i.ctx, lang),
      intensity: i.sectionKey === 'civ' ? (i.intensity || null) : null,
      support,
      counter,
      consideredIndices: plan.map(p => (INDEX_LABELS[p.scoreKey] || {}).index || p.scoreKey),
      lang
    };
  }

  function renderEvidenceItem(e, lang, kind) {
    const L = (pl, en) => tr(lang, pl, en);
    const num = e.number ? `${L('pyt.', 'Q')} ${e.number}` : L('pyt.', 'Q');
    const arrow = kind === 'counter' ? '✕' : '✓';
    return `
      <li class="why-evidence why-evidence-${kind}" data-index="${escapeHtml(e.index)}" data-question="${escapeHtml(e.key)}">
        <div class="why-ev-head">
          <span class="why-ev-mark">${arrow}</span>
          <span class="why-ev-ref">${escapeHtml(e.index)} · ${escapeHtml(num)}</span>
          <span class="why-ev-score">${pct(e.score)}%</span>
        </div>
        <div class="why-ev-q">${escapeHtml(e.question || e.name)}</div>
        ${e.explanation ? `<div class="why-ev-expl">${escapeHtml(truncate(e.explanation, 150))}</div>` : ''}
      </li>`;
  }

  function renderWhyHtml(model) {
    if (!model) return '';
    const lang = model.lang;
    const L = (pl, en) => tr(lang, pl, en);
    const rule = (model.rule || []).map(r => `<li>${escapeHtml(r)}</li>`).join('');
    const intensity = model.intensity && model.intensity.tier
      ? `<div class="why-intensity">${L('Natężenie cech', 'Trait intensity')}: <b>${escapeHtml(tr(lang, model.intensity.tier.pl, model.intensity.tier.en))} · ${model.intensity.score} ${L('pkt', 'pts')}</b> <span class="why-muted">(${escapeHtml(model.intensity.source)}; ${L('miara natężenia, nie ocena', 'a measure of intensity, not a judgement')})</span></div>`
      : '';
    const support = model.support.length
      ? `<div class="why-sub">${L('Pytania z indeksów, które przesądziły', 'Index questions that decided it')}</div><ul class="why-list">${model.support.map(e => renderEvidenceItem(e, lang, 'support')).join('')}</ul>`
      : `<div class="why-empty">${L('Brak ocen pytań dla tej sekcji w tej analizie — wynik wynika wyłącznie z reguły powyżej.', 'No question ratings for this section in this analysis — the result follows only from the rule above.')}</div>`;
    const counter = model.counter.length
      ? `<div class="why-sub">${L('Co przemawia przeciw', 'What points the other way')}</div><ul class="why-list">${model.counter.map(e => renderEvidenceItem(e, lang, 'counter')).join('')}</ul>`
      : '';
    return `
      <div class="why-head">
        <span class="why-section">${escapeHtml(model.sectionTitle)}</span>
        <span class="why-badge" style="border-color:${escapeHtml(model.color)}">${escapeHtml(model.activeLabel)}</span>
      </div>
      <div class="why-sub">${L('Dlaczego taki wynik', 'Why this result')}</div>
      <ul class="why-rule">${rule}</ul>
      ${intensity}
      ${support}
      ${counter}
      <div class="why-foot">${L('Odnośniki: nazwa indeksu i numer pytania jak w zakładkach wyników.', 'References: index name and question number as in the result tabs.')}</div>`;
  }

  // ── DOM: tooltip na hover / focus ──────────────────────────────────────────
  /**
   * Podpina tooltip do wszystkich elementów `.why-tip-trigger` w `scopeEl`.
   * @param {HTMLElement} scopeEl element z triggerami (np. #koneczny-content)
   * @param {HTMLElement} tooltipEl jeden współdzielony element tooltipa
   * @param {HTMLElement} boundsEl kontener, względem którego pozycjonujemy (position: relative/fixed)
   * @param {(sectionKey:string)=>string} getHtml zwraca HTML wyjaśnienia
   */
  function bindWhyTooltips(scopeEl, tooltipEl, boundsEl, getHtml) {
    if (!scopeEl || !tooltipEl || !boundsEl) return () => {};
    let hideTimer = null;
    let current = null;
    let openedBy = null; // 'hover' | 'focus' | 'click'

    function place(trigger) {
      const b = boundsEl.getBoundingClientRect();
      const r = trigger.getBoundingClientRect();
      tooltipEl.style.visibility = 'hidden';
      tooltipEl.hidden = false;
      const tw = tooltipEl.offsetWidth;
      const th = tooltipEl.offsetHeight;
      const margin = 10;
      let left = r.left - b.left + r.width / 2 - tw / 2;
      left = Math.max(margin, Math.min(left, b.width - tw - margin));
      let top = r.bottom - b.top + 8;
      let placement = 'below';
      if (top + th > b.height - margin && r.top - b.top - th - 8 >= margin) {
        top = r.top - b.top - th - 8;
        placement = 'above';
      }
      top = Math.max(margin, top);
      tooltipEl.style.left = `${Math.round(left)}px`;
      tooltipEl.style.top = `${Math.round(top)}px`;
      tooltipEl.setAttribute('data-placement', placement);
      tooltipEl.style.visibility = 'visible';
    }

    function show(trigger, how) {
      clearTimeout(hideTimer);
      openedBy = how || 'hover';
      const key = trigger.getAttribute('data-why');
      const html = getHtml(key);
      if (!html) return;
      tooltipEl.innerHTML = html;
      tooltipEl.setAttribute('data-why', key);
      current = trigger;
      trigger.setAttribute('aria-expanded', 'true');
      place(trigger);
    }

    function hide(immediate) {
      clearTimeout(hideTimer);
      const doHide = () => {
        tooltipEl.hidden = true;
        tooltipEl.removeAttribute('data-why');
        if (current) current.setAttribute('aria-expanded', 'false');
        current = null;
        openedBy = null;
      };
      if (immediate) doHide();
      else hideTimer = setTimeout(doHide, 160);
    }

    const triggers = Array.from(scopeEl.querySelectorAll('.why-tip-trigger'));
    triggers.forEach(tg => {
      tg.setAttribute('aria-expanded', 'false');
      tg.addEventListener('mouseenter', () => show(tg, 'hover'));
      tg.addEventListener('mouseleave', () => hide(false));
      tg.addEventListener('focus', () => { if (current !== tg || tooltipEl.hidden) show(tg, 'focus'); });
      tg.addEventListener('blur', () => hide(true));
      tg.addEventListener('click', e => {
        // Dotyk / klik: pierwszy klik pokazuje (albo „przejmuje” tooltip z hovera), drugi chowa.
        e.stopPropagation();
        if (current === tg && !tooltipEl.hidden && openedBy === 'click') hide(true);
        else show(tg, 'click');
      });
      tg.addEventListener('keydown', e => {
        if (e.key === 'Escape') hide(true);
      });
    });
    const keepOpen = () => clearTimeout(hideTimer);
    const leave = () => hide(false);
    tooltipEl.addEventListener('mouseenter', keepOpen);
    tooltipEl.addEventListener('mouseleave', leave);
    // Przewijanie panelu: tooltip podąża za ikoną (zamiast znikać)
    const onScroll = () => { if (!tooltipEl.hidden && current) place(current); };
    scopeEl.addEventListener('scroll', onScroll, { passive: true });

    return function unbind() {
      tooltipEl.removeEventListener('mouseenter', keepOpen);
      tooltipEl.removeEventListener('mouseleave', leave);
      scopeEl.removeEventListener('scroll', onScroll);
      hide(true);
    };
  }

  /** Przewija każdy rząd kart tak, by aktywna karta była widoczna (bug: aktywna karta poza ekranem). */
  function scrollActiveChipsIntoView(scopeEl) {
    if (!scopeEl) return 0;
    let moved = 0;
    scopeEl.querySelectorAll('.chip-row').forEach(row => {
      const active = row.querySelector('.chip-active');
      if (!active) return;
      const rowRect = row.getBoundingClientRect();
      const aRect = active.getBoundingClientRect();
      if (aRect.left < rowRect.left || aRect.right > rowRect.right) {
        row.scrollLeft += aRect.left - rowRect.left - 8;
        moved += 1;
      }
    });
    return moved;
  }

  const api = {
    THRESHOLDS,
    INTENSITY_TIERS,
    INDEX_LABELS,
    escapeHtml,
    truncate,
    hexToRgba,
    intensityTier,
    computeCivIntensity,
    intensityBackground,
    intensityScaleBackground,
    evidencePlan,
    collectEvidence,
    pickEvidence,
    sectionRule,
    buildWhy,
    renderWhyHtml,
    bindWhyTooltips,
    scrollActiveChipsIntoView
  };

  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.KonecznyWhy = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
