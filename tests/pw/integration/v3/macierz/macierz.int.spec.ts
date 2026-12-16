/**
 * @macierz — ŚRODEK PIRAMIDY: silnik v3 i widok v3 w prawdziwym Chromium (bez wtyczki), tak jak ładuje je content script
 * (UMD → globalThis). Sprawdza, że w przeglądarce macierz rozstrzyga tak samo jak w Node i jak wyrocznia,
 * a widok (ResultViewV3) pokazuje dokładnie tę ścieżkę diagramu i ten krok rys. 2, które wybrał silnik.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { ROOT, CIVS, CIV_PL, M, profile } from '../../../unit/v3/macierz/macierz';
import { wyrocznia, tylkoWerdykt, RYS1, RYS2_KROKI } from '../../../unit/v3/macierz/wyrocznia';
import { rys2, NODE_IDS, type Przypadek } from '../../../unit/v3/macierz/generator';
import { TAG } from '../../../unit/v3/macierz/porownaj';

const SVC = (f: string) => path.join(ROOT, 'extension/services', f);

async function load(page: any) {
  await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body style="background:#0b1120;width:1100px"><div id="v"></div></body></html>');
  for (const f of ['stwierdzeniaV3.js', 'konecznyModelV3.js', 'resultViewV3.js']) await page.addScriptTag({ path: SVC(f) });
}

/** Próbka: 7 profili, pierwsze weto każdej cywilizacji złamane, przypadki kroków rys. 2. */
function probka(): Przypadek[] {
  const out: Przypadek[] = CIVS.map((c) => ({ id: `profil/${c}`, rodzina: 'profil', grupa: '', answers: profile(c) }));
  for (const c of CIVS) {
    const v = M.vetoes.find((x) => x.civ === c && x.id !== 'SD-01')!;
    out.push({ id: `weto/${v.id}/${c}`, rodzina: 'weto', grupa: '', answers: { ...profile(c), [v.id]: v.kind === 'brak→wyklucza' ? 'F' : 'T' } });
  }
  return [...out, ...rys2()];
}

test.describe('[v3 macierz] Chromium: silnik i widok', () => {
  test('silnik w przeglądarce (globalThis.KonecznyModelV3) = wyrocznia z macierzy na próbce profili, wet i kroków rys. 2', TAG, async ({ page }) => {
    await load(page);
    for (const c of probka()) {
      const r = await page.evaluate((a: any) => (window as any).KonecznyModelV3.classify(a), c.answers);
      const o = tylkoWerdykt(wyrocznia(c.answers));
      expect({ key: r.key, status: r.status, candidate: r.candidate, dominant: r.dominant, step: r.dominance_step?.step ?? null }, c.id)
        .toEqual({ key: o.key, status: o.status, candidate: o.candidate, dominant: o.dominant, step: o.dominance_step });
      expect(r.path.map((p: any) => `${p.node}:${p.answer}`), c.id).toEqual(o.path);
    }
  });

  test('widok ma te same węzły rys. 1 (id stwierdzeń) i te same kroki rys. 2 co diagram w wyroczni', TAG, async ({ page }) => {
    await load(page);
    const fig1 = await page.evaluate(() => (window as any).ResultViewV3.FIG1.map((n: any) => ({ node: n.node, ids: n.ids })));
    expect(fig1).toEqual(['Q1', 'Q2', 'Q2a', 'Q2b', 'Q3', 'Q4', 'Q4a', 'Q5', 'Q6', 'Q7', 'Q8'].map((n) => ({ node: n, ids: n === 'Q2' ? RYS1.Q2.ids : NODE_IDS[n] })));
    const steps = await page.evaluate(() => (window as any).ResultViewV3.buildSteps((window as any).STWIERDZENIA_V3.stwierdzenia));
    const all = steps.flatMap((s: any) => s.ids);
    expect(all.sort(), 'każde ze 131 stwierdzeń jest w dokładnie jednym kroku widoku').toEqual(M.rows.map((r) => r.id).sort());
    for (const st of steps.filter((s: any) => s.fig === 2)) {
      for (const id of st.ids) expect(RYS2_KROKI.some((k) => k.step === st.step && k.only(id)), `${id} w kroku K${st.step}`).toBe(true);
    }
  });

  for (const c of [...CIVS.map((civ) => ({ id: `profil/${civ}`, answers: profile(civ), name: `profil ${CIV_PL[civ]}` })), ...rys2().map((x) => ({ id: x.id, answers: x.answers, name: x.id.slice(5) }))]) {
    test(`widok: ${c.name} — odwiedzone węzły i krok przewagi = wynik silnika`, TAG, async ({ page }) => {
      await load(page);
      const r = await page.evaluate(([a, rows]: any) => {
        const res = (window as any).KonecznyModelV3.classify(a);
        (window as any).ResultViewV3.render(document.getElementById('v'), res, rows, Object.fromEntries(Object.entries(a).map(([k, v]) => [k, { odp: v }])));
        return res;
      }, [c.answers, (await page.evaluate(() => (window as any).STWIERDZENIA_V3.stwierdzenia))]);
      const visited = await page.locator('.kv3-node[data-visited="true"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-node')));
      const fig1 = r.path.map((p: any) => p.node).filter((n: string) => n !== 'S-06');
      const step = r.dominance_step?.step;
      const k = step >= 1 && step <= 4 ? [`K${step}`] : []; // kroki 5 i 0 nie mają węzła w widoku
      expect([...new Set(visited)].sort()).toEqual([...new Set([...fig1, ...k])].sort());
      await expect(page.locator('.kv3-bead')).toHaveCount(M.rows.length);
    });
  }
});
