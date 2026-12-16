/**
 * @macierz — SZCZYT PIRAMIDY: silnik v3 w service workerze prawdziwej wtyczki (extension/background.js importuje
 * stwierdzeniaV3.js i konecznyModelV3.js). Sprawdza, że wtyczka w Chromium ma macierz v3.0 i rozstrzyga 7 czystych
 * profili, po jednym złamanym wecie każdej cywilizacji i mieszankę tak, jak każe wyrocznia z macierzy.
 */
import { test, expect } from '../fixtures/extension.fixture';
import { CIVS, M, profile } from '../../tests/pw/unit/v3/macierz/macierz';
import { wyrocznia, tylkoWerdykt } from '../../tests/pw/unit/v3/macierz/wyrocznia';

const TAG = { tag: '@macierz' };

test.describe('[v3 macierz] E2E: silnik w service workerze wtyczki', () => {
  test('wtyczka ma macierz v3.0 i rozstrzyga profile, weta i mieszankę jak wyrocznia', TAG, async ({ context }) => {
    let sw = context.serviceWorkers()[0];
    if (!sw) sw = await context.waitForEvent('serviceworker');
    await expect.poll(() => sw.evaluate(() => Boolean((globalThis as any).KonecznyModelV3 && (globalThis as any).STWIERDZENIA_V3))).toBe(true);

    const data = await sw.evaluate(() => (globalThis as any).STWIERDZENIA_V3.stwierdzenia.map((s: any) => ({ id: s.id, wartosci: s.wartosci, veto: s.veto })));
    const byId = (rows: any[]) => Object.fromEntries(rows.map((r) => [r.id, { wartosci: r.wartosci, veto: r.veto }]));
    expect(byId(data)).toEqual(byId(M.rows));

    const cases: { id: string; answers: any }[] = CIVS.map((c) => ({ id: `profil/${c}`, answers: profile(c) }));
    for (const c of CIVS) {
      const v = M.vetoes.find((x) => x.civ === c && x.id !== 'SD-01')!;
      cases.push({ id: `weto/${v.id}/${c}`, answers: { ...profile(c), [v.id]: v.kind === 'brak→wyklucza' ? 'F' : 'T' } });
    }
    cases.push({ id: 'mieszanka/byzantine+turanian', answers: { ...profile('byzantine'), 'US-01': 'T', 'US-04': 'T' } });

    const got = await sw.evaluate((cs: any[]) => cs.map((c) => {
      const r = (globalThis as any).KonecznyModelV3.classify(c.answers);
      return { id: c.id, key: r.key, status: r.status, dominant: r.dominant, path: r.path.map((p: any) => `${p.node}:${p.answer}`) };
    }), cases);
    for (const [i, c] of cases.entries()) {
      const o = tylkoWerdykt(wyrocznia(c.answers));
      expect(got[i], c.id).toEqual({ id: c.id, key: o.key, status: o.status, dominant: o.dominant, path: o.path });
    }
    for (const c of CIVS) expect(got.find((g: any) => g.id === `profil/${c}`)!.key).toBe(c);
  });
});
