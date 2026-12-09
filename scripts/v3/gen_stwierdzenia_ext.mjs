#!/usr/bin/env node
// Kopia danych v3 dla wtyczki: docs/v3/dane/stwierdzenia.json → extension/services/stwierdzeniaV3.js (UMD,
// globalThis.STWIERDZENIA_V3 w content script, module.exports w Node). Karta wyniku v3 bierze z niej treść stwierdzeń.
// Użycie:  node scripts/v3/gen_stwierdzenia_ext.mjs          → zapisuje plik
//          node scripts/v3/gen_stwierdzenia_ext.mjs --check  → kod 1, jeśli plik jest nieaktualny (test unit tego pilnuje)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = path.join(ROOT, 'docs/v3/dane/stwierdzenia.json');
const OUT = path.join(ROOT, 'extension/services/stwierdzeniaV3.js');

const spec = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const body = `// PLIK GENEROWANY — nie edytuj. Źródło: docs/v3/dane/stwierdzenia.json. Generator: scripts/v3/gen_stwierdzenia_ext.mjs
(function (root) {
  const data = ${JSON.stringify({ wersja: spec.wersja || null, stwierdzenia: spec.stwierdzenia })};
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.STWIERDZENIA_V3 = data;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;

if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== body) { console.error('Nieaktualny extension/services/stwierdzeniaV3.js. Uruchom: node scripts/v3/gen_stwierdzenia_ext.mjs'); process.exit(1); }
  console.log('Dane v3 we wtyczce aktualne.');
} else {
  fs.writeFileSync(OUT, body);
  console.log('Zapisano ' + path.relative(ROOT, OUT));
}
