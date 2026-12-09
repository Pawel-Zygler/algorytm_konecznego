/*
 * Przełącznik wersji modelu v2/v3 (docs/v3/KONTRAKT.md, część 5; PLAN-MIGRACJI.md, część 4).
 *   v2   — tylko stary wynik
 *   v3   — liczy obie wersje, pokazuje kartę v3 nad dashboardem v2 (domyślnie)
 *   both — tryb cienia: liczy obie, pokazuje v2, wynik v3 zostaje w result.v3 do porównania
 * UMD: content script / popup / service worker → globalThis.ModelSwitch; Node → module.exports.
 */
(function (root) {
  'use strict';

  const VERSIONS = ['v2', 'v3', 'both'];
  // Decyzja Pawła 2026-12-09: v3 domyślnie (karta v3 nad dashboardem v2), v2 dostępna w popupie (PR15 wcześniej).
  const DEFAULT_VERSION = 'v3';

  function resolveVersion(config) {
    const v = config && typeof config === 'object' ? config.modelVersion : undefined;
    return VERSIONS.includes(v) ? v : DEFAULT_VERSION;
  }

  function compare(v2Result, v3Result) {
    const pick = (r) => ({ key: (r && r.key) || null, status: (r && r.status) || null });
    const a = pick(v2Result);
    const b = pick(v3Result);
    const diffs = ['key', 'status'].filter((f) => a[f] !== b[f]).map((field) => ({ field, v2: a[field], v3: b[field] }));
    return { same: diffs.length === 0, v2: a, v3: b, diffs };
  }

  const api = { resolveVersion, compare, VERSIONS, DEFAULT_VERSION };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ModelSwitch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
