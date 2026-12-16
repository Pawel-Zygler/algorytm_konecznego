/**
 * @macierz — MIESZANKI: każda uporządkowana para cywilizacji (42) jako profil A z jednym wyznacznikiem
 * wziętym z profilu B (7 wyznaczników) oraz pół na pół (co drugie stwierdzenie z B). Werdykt (czysta postać,
 * mieszanka z przewagą i krokiem rys. 2, obce składniki, nieokreślone) = wyrocznia z macierzy.
 */
import { test, expect } from '@playwright/test';
import { CIV_PL, type Civ } from './macierz';
import { mieszanki } from './generator';
import { testyGrup, sprawdz, TAG } from './porownaj';

test.describe('[v3 macierz] Mieszanki par cywilizacji', () => {
  testyGrup(mieszanki(), (g) => {
    const [, pair, w] = g.split('/');
    const [a, b] = pair.split('+') as Civ[];
    return `mieszanka ${CIV_PL[a]} + ${CIV_PL[b]}: ${w === 'pół-na-pół' ? 'pół na pół' : `wyznacznik „${w}” z ${CIV_PL[b]}`}`;
  });

  test('mieszanki są wykrywane: każda para daje co najmniej jeden wynik inny niż czysta postać A', TAG, () => {
    const byPair = new Map<string, string[]>();
    for (const c of mieszanki()) {
      const pair = c.id.split('/')[1];
      const e = sprawdz(c).e;
      byPair.set(pair, [...(byPair.get(pair) || []), String(e.key)]);
    }
    const undetected = [...byPair].filter(([pair, keys]) => keys.every((k) => k === pair.split('+')[0])).map(([p]) => p);
    expect(undetected, 'pary, których domieszka nigdy nie zmienia wyniku').toEqual([]);
  });
});
