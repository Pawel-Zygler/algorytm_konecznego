/**
 * TESTY JEDNOSTKOWE — Algorytm Konecznego 2.0: extension/services/konecznyModel.js (+ silnik i prompty).
 * Klucz klasyfikacji: F. Koneczny, „O wielości cywilizacji”, Kraków 1935, s. 234 (sakralne tylko dwie, s. 208).
 * Wspólne przypadki z backendem: tests/fixtures/koneczny_model_cases.json (pytest sprawdza te same wyniki).
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(__dirname, '../../..');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const KM = require(path.join(ROOT, 'extension/services/konecznyModel.js'));
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/koneczny_model.json'), 'utf8'));
const CASES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/koneczny_model_cases.json'), 'utf8')).cases;
const contentJs = fs.readFileSync(path.join(ROOT, 'extension/content.js'), 'utf8');

/**
 * Moduły ES (silnik, prompty) uruchamiamy w osobnym procesie Node, w kopii katalogu services/
 * z package.json {"type":"module"} (działa też na Node 20 bez wykrywania składni modułu).
 */
let esmDir = '';
/** Bez NODE_OPTIONS (npm run test:unit ustawia --import tsx, a w kopii katalogu nie ma node_modules). */
function childEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.NODE_OPTIONS;
  return env;
}
function runEsm(code: string): any {
  if (!esmDir) {
    esmDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koneczny-esm-'));
    fs.cpSync(path.join(ROOT, 'extension/services'), path.join(esmDir, 'extension/services'), { recursive: true });
    fs.writeFileSync(path.join(esmDir, 'package.json'), JSON.stringify({ type: 'module' }));
  }
  const script = path.join(esmDir, `run-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(script, code);
  try {
    return JSON.parse(execFileSync(process.execPath, [script], { cwd: esmDir, encoding: 'utf8', env: childEnv() }));
  } finally {
    fs.rmSync(script, { force: true });
  }
}

function llm(facts: Record<string, string>) {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(facts)) o[k] = { answer: v, evidence_quotes: [], explanation: '' };
  return o;
}

test.describe('Jedno źródło reguł', () => {
  test('dane wbudowane w konecznyModel.js są identyczne z shared/koneczny_model.json', () => {
    expect(KM.MODEL).toEqual(SHARED);
  });
  test('wersja modelu 2.0.0 i 13 pytań o fakty', () => {
    expect(KM.MODEL.version).toBe('2.0.0');
    expect(KM.FACTS).toHaveLength(13);
  });
  test('każde pytanie o fakt ma źródło (książka + strona) i odpowiedź no_data', () => {
    for (const f of KM.FACTS) {
      expect(f.source, f.id).toMatch(/s\. \d+|rozdz\.|ogniska/);
      expect(f.answers, f.id).toContain('no_data');
    }
  });
  test('próg sakralności pochodzi z modelu', () => {
    expect(KM.SACRAL_THRESHOLD).toBe(SHARED.thresholds.sacral);
    expect(KM.SACRAL_MARGIN).toBe(SHARED.thresholds.margin);
  });
});

test.describe('Klasyfikator: wspólne przypadki z backendem (s. 234)', () => {
  for (const c of CASES) {
    test(c.name, () => {
      const f = KM.resolveFacts(llm(c.facts), c.metrics || {}, c.raw_ratings || {});
      const cl = KM.classify(f);
      expect(cl.key).toBe(c.expected.key);
      expect(cl.status).toBe(c.expected.status);
      expect(KM.dashboardRows(f)).toEqual(c.expected.rows);
      const dev = KM.developmentStage(f);
      expect(dev.reached_index).toBe(c.expected.reached_index);
      expect(dev.stop).toBe(c.expected.stop);
      expect(Object.fromEntries(KM.similarity(f).map((x: any) => [x.key, x.pct]))).toEqual(c.expected.similarity);
    });
  }
});

test.describe('Arabska jest niesakralna (decyzja 2026-12-01, s. 208, 234)', () => {
  test('ścieżka: nie-sakralna → siły fizyczne → prawo prywatne → ustrój społeczny → poligamia', () => {
    const f = KM.resolveFacts(llm({ religion_governs_all_law: 'no', forces_supremacy: 'physical', public_law_separate: 'no', camp_order: 'social', marriage_form: 'polygamy' }), {}, {});
    const cl = KM.classify(f);
    expect(cl.key).toBe('arab');
    expect(cl.path.map((s: any) => s.fact)).toEqual(['religion_governs_all_law', 'forces_supremacy', 'public_law_separate', 'camp_order', 'marriage_form']);
  });
  test('negatywny: odpowiedź „religia obejmuje całe prawo” nigdy nie daje arabskiej', () => {
    for (const v of ['communal', 'caste', 'none', 'no_data']) {
      const f = KM.resolveFacts(llm({ religion_governs_all_law: 'yes', sacral_variant: v, marriage_form: 'polygamy' }), {}, {});
      expect(KM.classify(f).key).not.toBe('arab');
    }
  });
  test('etykieta „Arabska” bez „Sakralna uniwersalistyczna”', () => {
    expect(KM.label('arab', 'pl')).toBe('Arabska');
    expect(JSON.stringify(SHARED)).not.toContain('uniwersalistyczna');
  });
  test('profil arabski nie ma odpowiedzi „tak” na pytanie o prawo sakralne', () => {
    expect(SHARED.profiles.arab.religion_governs_all_law).not.toBe('yes');
  });
});

test.describe('Próg sakralności z indeksów: wartości brzegowe (0.45 ± 0.02)', () => {
  const answer = (s: number) => KM.resolveFacts({}, { sacrality_score: s }, {}).religion_governs_all_law.answer;
  test('0.43 → nie; 0.44–0.46 → blisko progu; 0.47 → tak', () => {
    expect(answer(0.43)).toBe('no');
    expect(answer(0.44)).toBe(KM.NEAR);
    expect(answer(0.45)).toBe(KM.NEAR);
    expect(answer(0.46)).toBe(KM.NEAR);
    expect(answer(0.47)).toBe('yes');
  });
  test('negatywny: brak danych (−1) → no_data, nie „nie”', () => {
    expect(answer(-1)).toBe('no_data');
  });
  test('odpowiedź z tekstu ma pierwszeństwo przed indeksem', () => {
    const f = KM.resolveFacts(llm({ religion_governs_all_law: 'no' }), { sacrality_score: 0.95 }, {});
    expect(f.religion_governs_all_law).toMatchObject({ answer: 'no', origin: 'text' });
  });
  test('negatywny: nieznana odpowiedź modelu → traktowana jak brak odpowiedzi z tekstu', () => {
    const f = KM.resolveFacts(llm({ marriage_form: 'maybe' }), {}, {});
    expect(f.marriage_form.origin).not.toBe('text');
  });
});

test.describe('Kierunek wskaźników (polaryzacja)', () => {
  test('bug: wskaźnik ujemny był uśredniany bez odwrócenia → teraz 1 − x, surowa ocena zostaje', () => {
    const out = KM.applyPolarity({ family_law_autonomy_scores: { polygamy_exists: { score: 0.9, explanation: 'x' }, lifelong_monogamy: { score: 0.8 } } });
    expect(out.family_law_autonomy_scores.polygamy_exists).toMatchObject({ score: 0.1, raw_score: 0.9, inverted: true, explanation: 'x' });
    expect(out.family_law_autonomy_scores.lifelong_monogamy).toEqual({ score: 0.8 });
  });
  test('idempotentna: drugie wywołanie nie odwraca ponownie', () => {
    const once = KM.applyPolarity({ personalism_scores: { LEGAL_MONISM_PRESENCE: 0.7 } });
    const twice = KM.applyPolarity(once);
    expect(twice.personalism_scores.LEGAL_MONISM_PRESENCE.score).toBeCloseTo(0.3, 5);
  });
  test('negatywny: brak danych (−1) nie jest odwracany', () => {
    const out = KM.applyPolarity({ personalism_scores: { LEGAL_MONISM_PRESENCE: { score: -1 } } });
    expect(out.personalism_scores.LEGAL_MONISM_PRESENCE).toEqual({ score: -1 });
  });
  test('lista wskaźników ujemnych zawiera klucze z audytu', () => {
    expect(KM.isNegativeIndicator('family_law_autonomy_scores', 'polygamy_exists')).toBe(true);
    expect(KM.isNegativeIndicator('law_source_pluralism_scores', 'SINGLE_LAW_SOURCE')).toBe(true);
    expect(KM.isNegativeIndicator('personalism_scores', 'LEGAL_MONISM_PRESENCE')).toBe(true);
    expect(KM.isNegativeIndicator('legal_dualism_scores', 'PRIVATE_RIGHTS_SPHERE')).toBe(false);
  });
});

test.describe('Podobieństwo i kroki rozwoju zamiast stałych procentów', () => {
  test('negatywny: bez odpowiedzi wszystkie podobieństwa to null (nic nie jest zmyślone)', () => {
    const sim = KM.similarity(KM.resolveFacts({}, {}, {}));
    expect(sim).toHaveLength(7);
    for (const s of sim) expect(s.pct).toBeNull();
  });
  test('podobieństwa nie sumują się do 100% (cywilizacje się nie sumują, s. 238–242)', () => {
    const sim = KM.similarity(KM.resolveFacts(llm(CASES[0].facts), {}, {}));
    const total = sim.reduce((a: number, s: any) => a + (s.pct || 0), 0);
    expect(total).not.toBe(100);
  });
  test('bug: „RODOW” w „NARODOWY” dawało etap ustroju rodowego → drabina bez słów kluczowych', () => {
    expect(contentJs).not.toMatch(/rawTextUpper\.includes\(/);
    expect(contentJs).not.toMatch(/includes\(['"]RODOW['"]\)/);
  });
  test('etap rozwoju z faktów: ród → … → naród', () => {
    const dev = KM.developmentStage(KM.resolveFacts(llm(CASES[0].facts), {}, {}));
    expect(dev.steps.map((s: any) => s.id)).toEqual(['clan', 'family_emancipation', 'public_law', 'society', 'spiritual_forces', 'nation']);
  });
  test('content.js: brak twardo wpisanej czystości metody 89%', () => {
    expect(contentJs).not.toMatch(/quincunxPurity[^\n]*['"]89/);
  });
});

test.describe('Quincunx i generalia', () => {
  test('sprzeczność kategorii (≤ 0.2 przy max ≥ 0.6) obniża wynik', () => {
    const calm = KM.quincunx({ good: 0.7, truth: 0.6, health: 0.6, prosperity: 0.6, beauty: 0.6 });
    const torn = KM.quincunx({ good: 0.7, truth: 0.6, health: 0.1, prosperity: 0.6, beauty: 0.6 });
    expect(torn.contradictions).toEqual(['health']);
    expect(torn.score).toBeLessThan(calm.score);
  });
  test('negatywny: mniej niż 4 z 5 kategorii → za mało danych na diagnozę', () => {
    expect(KM.quincunx({ good: 0.8, truth: 0.8, health: -1, prosperity: -1, beauty: 0.8 }).enough).toBe(false);
    expect(KM.quincunx({}).score).toBe(-1);
  });
  test('generalia: proporcja z dostępnych pojęć, min. 4 z 7', () => {
    expect(KM.generalia([1, 1, 1, 1, 1, 1, 1]).series).toBe('personalist');
    expect(KM.generalia([0, 0, 0, 0.1, -1, -1, -1]).series).toBe('collectivist');
    expect(KM.generalia([1, 1, 1, -1, -1, -1, -1]).series).toBe('no_data');
  });
});

test.describe('analyze() i silnik wtyczki', () => {
  test('analyze() używa faktów rozstrzygniętych przez silnik, gdy są w wyniku', () => {
    const resolved = KM.resolveFacts(llm(CASES[2].facts), {}, {});
    const a = KM.analyze({ koneczny_facts_resolved: resolved, sacrality_score: 0.99 });
    expect(a.classification.key).toBe('turanian');
  });
  test('applyKonecznyClassifier: klucz, kroki „Krok n” i fakty w wyniku', () => {
    const r = runEsm(`
      const e = await import('./extension/services/konecznyEngine.js');
      const res0 = { sacrality_score: 0.1 };
      const res = e.applyKonecznyClassifier('', res0, { religion_governs_all_law: { answer: 'no', evidence_quotes: [], explanation: '' }, forces_supremacy: { answer: 'physical', evidence_quotes: [], explanation: '' }, public_law_separate: { answer: 'no', evidence_quotes: [], explanation: '' }, camp_order: { answer: 'social', evidence_quotes: [], explanation: '' }, marriage_form: { answer: 'half_polygamy', evidence_quotes: [], explanation: '' } });
      console.log(JSON.stringify({ key: res.civ_key, gate: res.mantis_gates[0].name, label: res.mantis_gates[0].answer_label, status: res.classification.status, hasFacts: !!res.koneczny_facts_resolved }));
    `);
    expect(r.key).toBe('chinese');
    expect(r.gate).toMatch(/^Krok 1: /);
    expect(r.label).toBe('nie');
    expect(r.status).toBe('determined');
    expect(r.hasFacts).toBe(true);
  });
});

test.describe('Prompty: pytania o fakty i kierunek wskaźników', () => {
  test('tryb pełny dodaje zadanie koneczny_facts z cytatami', () => {
    const r = runEsm(`
      const p = await import('./extension/services/prompts.js');
      const t = p.buildTasksForAnalysis('Tekst testowy', 'full', null, false);
      const f = t.find(x => x.scoreKey === 'koneczny_facts');
      console.log(JSON.stringify({ has: !!f, schema: f && JSON.stringify(f.responseSchema) }));
    `);
    expect(r.has).toBe(true);
    expect(r.schema).toContain('evidence_quotes');
  });
  test('negatywny: analiza wybranych indeksów (częściowa) nie dodaje pytań o fakty', () => {
    const r = runEsm(`
      const p = await import('./extension/services/prompts.js');
      const t = p.buildTasksForAnalysis('Tekst', 'full', ['sacrality'], false);
      console.log(JSON.stringify({ has: t.some(x => x.scoreKey === 'koneczny_facts') }));
    `);
    expect(r.has).toBe(false);
  });
  test('prompt indeksu z wskaźnikami ujemnymi mówi modelowi, by oceniał obecność zjawiska', () => {
    const r = runEsm(`
      const p = await import('./extension/services/prompts.js');
      const t = p.buildTasksForAnalysis('Tekst', 'full', null, false);
      const fam = t.find(x => x.scoreKey === 'family_law_autonomy_scores');
      console.log(JSON.stringify({ prompt: fam ? fam.prompt : '' }));
    `);
    expect(r.prompt).toContain('polygamy_exists');
  });
  test('negatywny: prompt systemowy nie używa „chyżości” i nie hierarchizuje cywilizacji', () => {
    const src = fs.readFileSync(path.join(ROOT, 'extension/services/prompts.js'), 'utf8');
    expect(src).not.toContain('Chyżość historyczna:');
    expect(src).toContain('Cywilizacje są różne, nie „wyższe” i „niższe”');
  });
});

test.describe('Dashboard (statycznie): drzewko według klucza s. 234', () => {
  test('arabska w drzewie na gałęzi niesakralnej (ścieżka bez węzła „sacral”)', () => {
    const m = contentJs.match(/\{ id: 'arabska', key: 'arab'[^\n]*pathNodes: \[([^\]]*)\]/);
    expect(m).not.toBeNull();
    expect(m![1]).toContain("'nonsacral'");
    expect(m![1]).not.toContain("'sacral'");
  });
  test('stopka o tymczasowości systematyki (s. 211–213, 243–245)', () => {
    expect(contentJs).toContain('k-provisional-note');
    expect(contentJs).toContain('s. 211–213, 236, 243–245');
    expect(contentJs).toContain('tymczasowość z zastrzeżeniem');
  });
  test('negatywny: brak „Umma” / „Monizm Koranu” / „Sakralna uniwersalistyczna” w opisie arabskiej', () => {
    expect(contentJs).not.toContain('Umma');
    expect(contentJs).not.toContain('Monizm Koranu');
    expect(contentJs).not.toContain('Sakralna uniwersalistyczna');
  });
  test('podświetlenie drzewek wyłącznie z klucza klasyfikatora (bez dopasowania etykiety)', () => {
    expect(contentJs).not.toMatch(/primary_civilization\.toLowerCase\(\)\.includes\(/);
  });
});
