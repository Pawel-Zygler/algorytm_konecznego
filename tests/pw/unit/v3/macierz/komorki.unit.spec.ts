/**
 * @macierz — KOMÓRKI: każda z 917 komórek macierzy (7 cywilizacji × 131 stwierdzeń) ma własny test.
 * W profilu cywilizacji komórka dostaje kolejno każdą odpowiedź T/F/P/? różną od wartości macierzy (3 przypadki),
 * a pełny werdykt silnika musi się zgadzać z wyrocznią liczoną z macierzy (tests/pw/unit/v3/macierz/wyrocznia.ts).
 * Do tego remis S-06 (generator.ts, remisy): ta sama komórka rozstrzyga remis zgodności kolumn z inną cywilizacją.
 */
import { test } from '@playwright/test';
import { CIV_PL, M, type Civ } from './macierz';
import { komorki, remisy } from './generator';
import { testyGrup } from './porownaj';

test.describe('[v3 macierz] Komórki cywilizacja × stwierdzenie', () => {
  testyGrup([...komorki(), ...remisy()], (g, cs) => {
    const [, id, civ] = g.split('/');
    const vals = cs.filter((c) => c.rodzina === 'komorka').map((c) => c.id.split('=').pop()).join('/');
    const rem = cs.filter((c) => c.rodzina !== 'komorka');
    const tie = rem.length ? ` + remis S-06 z ${rem[0].id.split('vs-')[1]} (T/F/P)` : '';
    return `komórka ${id} × ${CIV_PL[civ as Civ]} (macierz: ${M.byId[id]?.wartosci[civ as Civ]}): odpowiedzi ${vals}${tie} rozstrzygnięte jak w macierzy`;
  });
});
