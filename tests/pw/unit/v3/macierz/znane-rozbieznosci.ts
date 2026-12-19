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

/** Dziś pusta: R76A, R02 i R03 naprawione 2026-12-19 (reguły ustroju wpisane w rys. 1). */
export const ROZBIEZNOSCI = {
} satisfies Record<string, Rozbieznosc>;

/** id przypadku → kod rozbieżności z ROZBIEZNOSCI. */
export const ZNANE: Record<string, keyof typeof ROZBIEZNOSCI> = {};
