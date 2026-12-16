#!/usr/bin/env node
/**
 * Generuje tablice pairwise dla testów macierzy v3 (tests/fixtures/v3/macierz/pairwise.json).
 * Biblioteka: covertable (npm, czysty TypeScript, deterministyczna przy stałej soli).
 *
 *   node scripts/v3/gen-pairwise-macierzy.mjs           # zapis
 *   node scripts/v3/gen-pairwise-macierzy.mjs --check   # kod 1, gdy plik nie zgadza się z macierzą
 *
 * Ograniczenie: SD-01 = P wymaga SD-02 ≠ ? (S-08: inaczej klasyfikator rzuca brak_przewagi_sil; ten przypadek
 * ma osobne testy negatywne), więc ta jedna para jest wyłączona z tablic.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { make, criteria } from 'covertable';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MACIERZ = process.env.V3_MACIERZ || path.join(ROOT, 'tests/fixtures/v3/macierz/all.json');
const OUT = path.join(ROOT, 'tests/fixtures/v3/macierz/pairwise.json');
const CIVS = ['latin', 'byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese'];
const A = ['T', 'F', 'P', '?'];
const ROUTING = ['QX-13', 'SD-11', 'PP-08', 'SD-12', 'PP-18', 'SD-01', 'SD-02', 'PP-03', 'US-01', 'US-04', 'PP-02', 'PP-17', 'PP-04', 'SD-13', 'TP-04', 'PP-19', 'TP-03'];

const rows = JSON.parse(fs.readFileSync(MACIERZ, 'utf8'));
const constraint = (ids) => (ids.includes('SD-01') && ids.includes('SD-02')
  ? [{ operator: 'not', condition: { operator: 'and', conditions: [
      { operator: 'eq', left: 'SD-01', value: 'P' }, { operator: 'eq', left: 'SD-02', value: '?' }] } }]
  : []);

function gen(ids, salt) {
  const factors = Object.fromEntries(ids.map((id) => [id, A]));
  const out = make(factors, { strength: 2, salt, criterion: criteria.simple, constraints: constraint(ids) });
  // stała kolejność kluczy = kolejność macierzy (czytelny diff)
  return out.map((r) => Object.fromEntries(ids.map((id) => [id, r[id]])));
}

const data = {
  opis: 'Tablice pokrywające każdą parę (stwierdzenie, odpowiedź T/F/P/?). Generowane: scripts/v3/gen-pairwise-macierzy.mjs. Nie edytuj ręcznie.',
  generator: 'covertable@3.4.0 make(strength 2, criterion simple, salt v3-macierz)',
  globalne: gen(rows.map((r) => r.id), 'v3-macierz'),
  routing: { ids: ROUTING, wiersze: gen(ROUTING, 'v3-macierz-routing') },
  weta: Object.fromEntries(CIVS.map((c) => {
    const ids = rows.filter((r) => r.veto[c]).map((r) => r.id);
    const withDeps = ids.includes('SD-01') && !ids.includes('SD-02') ? [...ids, 'SD-02'] : ids;
    if (withDeps.length >= 2) return [c, gen(withDeps, `v3-macierz-weta-${c}`)];
    return [c, withDeps.length === 1 ? A.map((x) => ({ [withDeps[0]]: x })) : []];
  })),
};

const text = JSON.stringify(data, null, 1) + '\n';
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== text) { console.error(`pairwise.json nieaktualny względem ${MACIERZ}: uruchom node scripts/v3/gen-pairwise-macierzy.mjs`); process.exit(1); }
  console.log('pairwise.json aktualny');
} else {
  fs.writeFileSync(OUT, text);
  console.log(`zapisano ${OUT}: globalne ${data.globalne.length}, routing ${data.routing.wiersze.length}, weta ${CIVS.map((c) => `${c} ${data.weta[c].length}`).join(', ')}`);
}
