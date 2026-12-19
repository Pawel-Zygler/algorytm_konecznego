/**
 * UNIT (reguły kodu) — wtyczka ma jeden silnik: v3 (macierz v3.0). Testy negatywne pilnują, żeby kod
 * dawnego silnika, przełącznik wersji i jego testy nie wróciły.
 */
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../../..');
const EXT = path.join(ROOT, 'extension');
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), 'utf8');

function walk(dir: string, filter: (f: string) => boolean): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : walk(p, filter);
    return filter(p) ? [p] : [];
  });
}
const extCode = walk(EXT, (f) => /\.(js|html|css|json)$/.test(f));
/** Jedyny plik, który zna nazwy dawnych kluczy storage: usuwa je (settingsMigration.js). */
const MIGRATION = path.join(EXT, 'services/settingsMigration.js');
const extCodeBezMigracji = extCode.filter((f) => f !== MIGRATION);

const REMOVED_FILES = [
  'extension/services/modelSwitch.js', 'extension/services/konecznyModel.js', 'extension/services/konecznyEngine.js',
  'extension/services/prompts.js', 'extension/services/resultCard.js', 'extension/services/whyTooltip.js',
  'extension/services/historyStorage.js', 'shared/koneczny_model.json', 'scripts/sync_koneczny_model.py', 'scripts/gen_model_cases.js',
  'e2e/specs/v3-switch.spec.ts', 'e2e/specs/why-tooltip.spec.ts', 'e2e/specs/regression.spec.ts',
  'tests/pw/unit/v3/modelSwitch.unit.spec.ts', 'tests/pw/unit/konecznyModel.unit.spec.ts', 'tests/unit/test_tabs_contract.py',
];

/** Identyfikatory, które istniały tylko w dawnym silniku i jego dashboardzie. */
const FORBIDDEN = [
  'ModelSwitch', 'modelVersion', 'model_version', 'KonecznyModel.', 'KonecznyWhy', 'KonecznyResultCard',
  'buildTasksForAnalysis', 'calculateKonecznyMetrics', 'applyKonecznyClassifier', 'applyMantisGates', 'recordAndGetHistoryStats',
  'raw_ratings', 'selectedIndices', 'analysisMode', 'target_indices', 'quincunx_coherence_score', 'sacrality_score',
  'tab-sacrality', 'decision-tree-container', 'koneczny-v2-hidden', 'why-tip-trigger', 'ENGINES_META', 'Mantis',
];

test.describe('[unit] negatywne: jeden silnik v3, bez śladu dawnego', () => {
  for (const f of REMOVED_FILES) {
    test(`plik usunięty: ${f}`, () => {
      expect(fs.existsSync(path.join(ROOT, f))).toBe(false);
    });
  }

  for (const word of FORBIDDEN) {
    test(`kod wtyczki nie zawiera „${word}”`, () => {
      const hits = extCodeBezMigracji.filter((f) => fs.readFileSync(f, 'utf8').includes(word)).map((f) => path.relative(ROOT, f));
      expect(hits).toEqual([]);
    });
  }

  test('kod wtyczki nie mówi o „v2” ani o „both” jako wersji', () => {
    const hits: string[] = [];
    for (const f of extCode) {
      fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        if (/\bv2\b|\bV2\b|wersj\w* 2|['"]both['"]/.test(line)) hits.push(`${path.relative(ROOT, f)}:${i + 1}`);
      });
    }
    expect(hits).toEqual([]);
  });

  test('dawne klucze storage występują tylko w settingsMigration.js, na liście do usunięcia', () => {
    const src = fs.readFileSync(MIGRATION, 'utf8');
    expect(src).toContain("const OBSOLETE_KEYS = ['modelVersion', 'analysisMode', 'selectedIndices', 'koneczny_history'];");
    expect(src).not.toMatch(/\.set\(/);
  });

  test('manifest ładuje tylko moduły v3 i wspólne, każdy plik z listy istnieje', () => {
    const m = JSON.parse(read('extension/manifest.json'));
    const js: string[] = m.content_scripts[0].js;
    expect(js).toEqual(['services/fabPosition.js', 'services/analysisSession.js', 'services/stwierdzeniaV3.js',
      'services/resultCardV3.js', 'services/resultViewV3.js', 'services/sectionQueue.js', 'services/zrodlaSugestie.js', 'content.js']);
    for (const f of js) expect(fs.existsSync(path.join(EXT, f)), f).toBe(true);
    expect(m.background.service_worker).toBe('background.js');
  });

  test('każdy moduł w extension/services jest używany (manifest, background.js albo popup)', () => {
    const users = [read('extension/manifest.json'), read('extension/background.js'), read('extension/popup.html'),
      read('extension/services/geminiClient.js')].join('\n');
    for (const f of fs.readdirSync(path.join(EXT, 'services'))) {
      expect(users.includes(`services/${f}`) || users.includes(`./services/${f}`), f).toBe(true);
    }
  });

  test('background.js importuje tylko klienta Gemini i moduły v3', () => {
    const imports = [...read('extension/background.js').matchAll(/^import .*?'(\.\/services\/[^']+)'/gm)].map((x) => x[1]).sort();
    expect(imports).toEqual(['./services/geminiClient.js', './services/konecznyModelV3.js', './services/llmV3.js',
      './services/settingsMigration.js', './services/sourceFetch.js', './services/stwierdzeniaV3.js']);
  });

  test('popup nie ładuje żadnego skryptu poza popup.js', () => {
    const scripts = [...read('extension/popup.html').matchAll(/<script src="([^"]+)"/g)].map((x) => x[1]);
    expect(scripts).toEqual(['popup.js']);
  });

  test('w testach nie ma odwołań do usuniętych modułów', () => {
    const files = [...walk(path.join(ROOT, 'tests'), (f) => /\.(ts|py)$/.test(f)), ...walk(path.join(ROOT, 'e2e'), (f) => /\.ts$/.test(f))]
      .filter((f) => !f.endsWith('bezStaregoSilnika.unit.spec.ts'));
    const mods = ['modelSwitch.js', 'konecznyModel.js', 'konecznyEngine.js', 'prompts.js', 'resultCard.js', 'whyTooltip.js', 'historyStorage.js'];
    const hits = files.flatMap((f) => mods.filter((m) => fs.readFileSync(f, 'utf8').includes(`services/${m}`)).map((m) => `${path.relative(ROOT, f)} → ${m}`));
    expect(hits).toEqual([]);
  });
});
