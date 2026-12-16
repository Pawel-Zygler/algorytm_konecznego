/**
 * @macierz — DANE: silnik ma dokładnie macierz v3.0 (131 stwierdzeń × 7 cywilizacji, wartości T/F/P/? i 82 weta).
 * Każde stwierdzenie ma własny test (7 wartości + 7 pól weta). Źródło: tests/fixtures/v3/macierz/all.json
 * (kopia /mnt/project-files/audyt-v3/macierz/all.json), silnik: extension/services/stwierdzeniaV3.js.
 */
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { M, CIVS, ROOT, engineData, CIV_PL } from './macierz';
import { TAG } from './porownaj';

const SPEC_COUNTS: Record<string, number> = {
  'Trójprawo': 19, 'Prawo publiczne i prywatne': 23, Quincunx: 16, 'Etyka w życiu publicznym': 21,
  'Supremacja sił duchowych / religia i Kościół': 18, 'Stosunek do czasu': 13, 'Ustrój zbiorowości': 21,
};

test.describe('[v3 macierz] Dane silnika = macierz v3.0', () => {
  test('macierz: 131 stwierdzeń w 7 wyznacznikach, 82 weta, tylko T/F/P/? i dwa rodzaje weta', TAG, () => {
    expect(M.rows).toHaveLength(131);
    expect(Object.fromEntries(M.wyznaczniki.map((w) => [w, M.rows.filter((r) => r.wyznacznik === w).length]))).toEqual(SPEC_COUNTS);
    expect(M.vetoes).toHaveLength(82);
    expect(new Set(M.rows.map((r) => r.id)).size).toBe(131);
    for (const r of M.rows) for (const c of CIVS) {
      expect(['T', 'F', 'P', '?'], `${r.id}/${c}`).toContain(r.wartosci[c]);
      expect([null, 'brak→wyklucza', 'obecnosc→wyklucza'], `${r.id}/${c}`).toContain(r.veto[c]);
    }
  });

  test('silnik ma ten sam zbiór 131 id stwierdzeń (kolejność bez znaczenia)', TAG, () => {
    expect(engineData().stwierdzenia.map((s: any) => s.id).sort()).toEqual(M.rows.map((r) => r.id).sort());
  });

  test('docs/v3/dane/stwierdzenia.json (źródło generatora wtyczki) = macierz v3.0', TAG, () => {
    const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/v3/dane/stwierdzenia.json'), 'utf8')).stwierdzenia;
    const strip = (r: any) => ({ id: r.id, wartosci: r.wartosci, veto: r.veto });
    const byId = (rows: any[]) => Object.fromEntries(rows.map((r) => [r.id, strip(r)]));
    expect(byId(spec)).toEqual(byId(M.rows));
  });

  for (const r of M.rows) {
    test(`${r.id} (${r.wyznacznik}): 7 wartości i 7 pól weta w silniku jak w macierzy`, TAG, () => {
      const s = engineData().stwierdzenia.find((x: any) => x.id === r.id);
      expect(s, `${r.id} brak w silniku`).toBeTruthy();
      for (const c of CIVS) {
        expect(s.wartosci[c], `${r.id} × ${CIV_PL[c]}: wartość`).toBe(r.wartosci[c]);
        expect(s.veto[c] ?? null, `${r.id} × ${CIV_PL[c]}: weto`).toBe(r.veto[c] ?? null);
      }
    });
  }
});
