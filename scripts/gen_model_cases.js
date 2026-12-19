// Generuje tests/fixtures/koneczny_model_cases.json z wejść w tests/fixtures/koneczny_model_cases.input.json
// przy pomocy modelu JS. Wyniki trzeba przejrzeć ręcznie względem klucza z O wielości cywilizacji, s. 234;
// Playwright (tests/pw/unit/konecznyModel.unit.spec.ts) sprawdza te przypadki.
const fs = require('fs');
const path = require('path');
const M = require('../extension/services/konecznyModel.js');
const root = path.resolve(__dirname, '..');
const cases = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/koneczny_model_cases.input.json'), 'utf8'));
const out = cases.map((c) => {
  const llm = {};
  for (const [k, v] of Object.entries(c.facts)) llm[k] = { answer: v, evidence_quotes: [], explanation: '' };
  const f = M.resolveFacts(llm, c.metrics || {}, c.raw_ratings || {});
  const cl = M.classify(f);
  const dev = M.developmentStage(f);
  const sim = M.similarity(f);
  return {
    ...c,
    expected: {
      key: cl.key,
      status: cl.status,
      rows: M.dashboardRows(f),
      reached_index: dev.reached_index,
      stop: dev.stop,
      similarity: Object.fromEntries(sim.map((x) => [x.key, x.pct]))
    }
  };
});
fs.writeFileSync(path.join(root, 'tests/fixtures/koneczny_model_cases.json'), JSON.stringify({
  about: 'Wspólne przypadki klasyfikatora 2.0 dla testów JS (Playwright unit) i Python (pytest). Oczekiwane wyniki przejrzane ręcznie względem klucza z O wielości cywilizacji, s. 234.',
  cases: out
}, null, 2) + '\n');
for (const o of out) console.log(o.expected.key.padEnd(13), o.expected.status.padEnd(13), o.name);
