/**
 * @macierz — PAIRWISE (covertable, tests/fixtures/v3/macierz/pairwise.json):
 *  globalne — każda para (stwierdzenie, odpowiedź) × (stwierdzenie, odpowiedź) spośród 131 × T/F/P/? w ≥ 1 wierszu;
 *  routing  — stwierdzenia węzłów diagramu parami, reszta z profilu każdej z 7 cywilizacji;
 *  weta     — weta każdej cywilizacji parami (interakcje złamanych wet), reszta z jej profilu.
 */
import { test, expect } from '@playwright/test';
import fs from 'fs';
import { execFileSync } from 'child_process';
import path from 'path';
import { M, ROOT, ANSWERS, CIVS } from './macierz';
import { pairwise, PAIRWISE_PATH } from './generator';
import { testyGrup, TAG } from './porownaj';

const PW = JSON.parse(fs.readFileSync(PAIRWISE_PATH, 'utf8'));

function uncovered(rows: Record<string, string>[], ids: string[]): string[] {
  const miss: string[] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (const x of ANSWERS) for (const y of ANSWERS) {
    const [a, b] = [ids[i], ids[j]];
    if (((a === 'SD-01' && x === 'P' && b === 'SD-02' && y === '?') || (b === 'SD-01' && y === 'P' && a === 'SD-02' && x === '?'))) continue; // S-08: testy negatywne
    if (!rows.some((r) => r[a] === x && r[b] === y)) miss.push(`${a}=${x},${b}=${y}`);
  }
  return miss;
}

test.describe('[v3 macierz] Pairwise', () => {
  test('tablice są aktualne względem macierzy (gen-pairwise-macierzy.mjs --check)', TAG, () => {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/v3/gen-pairwise-macierzy.mjs'), '--check'], { env: { ...process.env, V3_MACIERZ: M.path } });
  });
  test(`globalne: ${PW.globalne.length} wierszy pokrywa każdą parę odpowiedzi 131 stwierdzeń`, TAG, () => {
    expect(uncovered(PW.globalne, M.rows.map((r) => r.id)).slice(0, 10)).toEqual([]);
  });
  test(`routing: ${PW.routing.wiersze.length} wierszy pokrywa każdą parę odpowiedzi ${PW.routing.ids.length} stwierdzeń diagramu`, TAG, () => {
    expect(uncovered(PW.routing.wiersze, PW.routing.ids).slice(0, 10)).toEqual([]);
  });
  for (const c of CIVS) {
    test(`weta ${c}: każda para odpowiedzi na wetach tej cywilizacji pokryta`, TAG, () => {
      const ids = M.vetoes.filter((v) => v.civ === c).map((v) => v.id);
      const all = ids.includes('SD-01') ? [...ids, 'SD-02'] : ids;
      expect(uncovered(PW.weta[c], [...new Set(all)]).slice(0, 10)).toEqual([]);
      if (ids.length === 1) expect(PW.weta[c].map((r: any) => r[ids[0]]).sort()).toEqual([...ANSWERS].sort());
    });
  }

  testyGrup(pairwise(), (g) => `pairwise ${g.split('/').slice(1).join(' / ')}: werdykt jak w macierzy`);
});
