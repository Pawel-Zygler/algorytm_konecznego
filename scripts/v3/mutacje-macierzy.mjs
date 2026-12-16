#!/usr/bin/env node
/**
 * Test mutacyjny zestawu testów macierzy v3 (przebieg 2): ręcznie wybrane zmiany w KOPII macierzy (V3_MACIERZ)
 * i w kopii roboczej silnika (plik przywracany po każdym przebiegu). Dla każdej mutacji uruchamia testy @macierz
 * z projektu unit i sprawdza, że coś padło; osobno liczy testy, które padły poza testem danych (zachowanie).
 *
 *   node scripts/v3/mutacje-macierzy.mjs              # wszystkie mutacje
 *   node scripts/v3/mutacje-macierzy.mjs M1 E2        # wybrane
 *
 * Kod wyjścia 1, gdy któraś mutacja przeżyła (żaden test nie padł).
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MACIERZ = path.join(ROOT, 'tests/fixtures/v3/macierz/all.json');
const ENGINE = path.join(ROOT, 'extension/services/konecznyModelV3.js');

const cell = (id, civ, val) => (rows) => { rows.find((r) => r.id === id).wartosci[civ] = val; };
const veto = (id, civ, kind) => (rows) => { rows.find((r) => r.id === id).veto[civ] = kind; };

/** Mutacje macierzy: po jednej na każdy wyznacznik, weta usunięte, dodane i odwrócone, węzły diagramu. */
const MACIERZ_MUT = {
  M1: ['TP-01 × łacińska: T→P (komórka z wetem)', cell('TP-01', 'latin', 'P')],
  M2: ['PP-03 × bizantyńska: T→F (węzeł Q4)', cell('PP-03', 'byzantine', 'F')],
  M3: ['QX-02 × łacińska: weto brak→wyklucza usunięte', veto('QX-02', 'latin', null)],
  M4: ['ET-14 × łacińska: T→F', cell('ET-14', 'latin', 'F')],
  M5: ['SD-12 × arabska: T→P (węzeł Q2b)', cell('SD-12', 'arab', 'P')],
  M6: ['CZ-07 × żydowska: weto obecnosc→brak (odwrócone)', veto('CZ-07', 'jewish', 'brak→wyklucza')],
  M7: ['US-14 × chińska: weto usunięte', veto('US-14', 'chinese', null)],
  M8: ['US-05 × turańska: wartość zmieniona (komórka bez weta)', (rows) => { const r = rows.find((x) => x.id === 'US-05'); r.wartosci.turanian = r.wartosci.turanian === 'T' ? 'F' : 'T'; }],
  M9: ['ET-05 × chińska: wartość zmieniona (komórka bez weta, tylko zgodność S-06)', (rows) => { const r = rows.find((x) => x.id === 'ET-05'); r.wartosci.chinese = r.wartosci.chinese === 'T' ? 'F' : 'T'; }],
  M10: ['TP-05 × bizantyńska: nowe weto brak→wyklucza', veto('TP-05', 'byzantine', 'brak→wyklucza')],
};

/** Mutacje silnika (kopia robocza, przywracana): każda łamie jedną regułę S-xx albo krok diagramu. */
const SILNIK_MUT = {
  E1: ['S-05: próg 6 odpowiedzi → 5', 'const MIN_COMPARISONS = 6;', 'const MIN_COMPARISONS = 5;'],
  E2: ['S-03: SD-17 łamie weto także przy P', "if (id === 'SD-17') return answer === 'F';", "if (id === 'SD-17') return answer === 'F' || answer === 'P';"],
  E3: ['Q5: PP-02 = ? idzie dalej zamiast „żaden monizm”', 'if (!yes(pp02)) return', "if (pp02 === 'F') return"],
  E4: ['Rys. 2: krok 2 (SD-04, SD-08) bez SD-08', "f: (s) => s.id === 'SD-04' || s.id === 'SD-08' }", "f: (s) => s.id === 'SD-04' }"],
  E5: ['S-07: obcy składnik może być przewagą', 'foreign = foreign.filter((c) => c !== dominant);', ''],
};

function runTests(env) {
  const out = spawnSync('npx', ['playwright', 'test', '--project=unit', 'tests/pw/unit/v3/macierz', '--reporter=json', '--max-failures=25'], {
    cwd: ROOT, env: { ...process.env, NODE_OPTIONS: '--import tsx', ...env }, encoding: 'utf8', maxBuffer: 1 << 30,
  });
  const json = JSON.parse(out.stdout.slice(out.stdout.indexOf('{')));
  const failed = [];
  const walk = (suite, file) => {
    for (const s of suite.suites || []) walk(s, file);
    for (const sp of suite.specs || []) if (!sp.ok) failed.push(`${path.basename(file)} › ${sp.title}`);
  };
  for (const s of json.suites) walk(s, s.file);
  return { failed, total: json.stats.expected + json.stats.unexpected + json.stats.flaky + json.stats.skipped };
}

const pick = process.argv.slice(2);
const want = (k) => !pick.length || pick.includes(k);
const results = [];

for (const [k, [opis, f]] of Object.entries(MACIERZ_MUT)) {
  if (!want(k)) continue;
  const rows = JSON.parse(fs.readFileSync(MACIERZ, 'utf8'));
  f(rows);
  const p = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v3-mutant-')), 'all.json');
  fs.writeFileSync(p, JSON.stringify(rows));
  const r = runTests({ V3_MACIERZ: p });
  results.push({ k, opis, ...r });
  console.log(`${k} ${opis}: padło ${r.failed.length}`);
}

const original = fs.readFileSync(ENGINE, 'utf8');
try {
  for (const [k, [opis, from, to]] of Object.entries(SILNIK_MUT)) {
    if (!want(k)) continue;
    if (!original.includes(from)) throw new Error(`${k}: nie znaleziono „${from}” w silniku`);
    fs.writeFileSync(ENGINE, original.replace(from, to));
    const r = runTests({});
    results.push({ k, opis, ...r });
    console.log(`${k} ${opis}: padło ${r.failed.length}`);
  }
} finally {
  fs.writeFileSync(ENGINE, original);
}

console.log('\n(Przebieg przerywany po 25 padniętych testach: „25” znaczy „co najmniej 25”.)\n| Mutacja | Opis | Padło testów | W tym poza testem danych | Przykład |');
console.log('|---|---|---|---|---|');
let survived = 0;
for (const r of results) {
  const behav = r.failed.filter((t) => !t.startsWith('dane.unit.spec.ts'));
  if (!r.failed.length) survived++;
  console.log(`| ${r.k} | ${r.opis} | ${r.failed.length} | ${behav.length} | ${(behav[0] || r.failed[0] || '— PRZEŻYŁA').replace(/\|/g, '/').slice(0, 140)} |`);
}
process.exit(survived ? 1 : 0);
