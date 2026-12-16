/**
 * Znane rozbieżności silnika z macierzą v3.0 i jej regułami. Silnika ani macierzy nie poprawiamy w tym zestawie:
 * test przypadku z tej listy dostaje prefiks „bug:” i test.fail(). Gdy ktoś naprawi silnik albo zmieni macierz,
 * test.fail() zacznie padać („expected to fail, but passed”) i trzeba będzie zdjąć wpis.
 *
 * Opis każdej rozbieżności: docs/v3/testy/macierz-pokrycie.md, część „Rozbieżności”.
 * ZNANE: przypadki generowane (id z generator.ts), w których silnik ≠ wyrocznia. Dziś pusta: 4567 przypadków zgodnych.
 * Gdy pojawi się rozbieżność, dopisz tu id przypadku i kod (zamiast poprawiać silnik w tym samym PR).
 */
export interface Rozbieznosc { kod: string; opis: string }

export const ROZBIEZNOSCI = {
  R76A: { kod: 'R76A', opis: 'ustroj R7.6a: US-04 = T przy US-01 = F to składnik turański mieszanki; silnik daje czystą bizantyńską „określoną”' },
  R02: { kod: 'R02', opis: 'ustroj R0.2: kasty (US-18 = T) przy SD-11 = T → bramińska; węzeł Q2a diagramu pyta o PP-18, więc silnik daje żydowską' },
  R03: { kod: 'R03', opis: 'ustroj R0.3: SD-12 = T → arabska półsakralna; diagram (Q2) wymaga też SD-11/PP-08 = P, więc silnik daje łacińską „określoną”' },
} satisfies Record<string, Rozbieznosc>;

/** id przypadku → kod rozbieżności z ROZBIEZNOSCI. */
export const ZNANE: Record<string, keyof typeof ROZBIEZNOSCI> = {};
