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
  R71: { kod: 'R71', opis: 'ustroj R7.1: cywilizacja ze złamanym wetem nie może dominować; rys. 2 w silniku liczy przewagę wśród wszystkich 7, więc kandydat ze złamanym wetem zwykle wygrywa krok 1 (np. PiS: łacińska)' },
  R37: { kod: 'R37', opis: 'prawo R-37: łacińskie prawo prywatne + monizm publiczny → przewaga bizantyńska; silnik daje łacińską (krok 1, trójprawo identyczne z łacińskim)' },
  R74: { kod: 'R74', opis: 'ustroj R7.3–R7.4: praktyka (SD-04, SD-08) przed deklaracją; silnik rozstrzyga krokiem 1 (trójprawo) i daje łacińską' },
  MIX1: { kod: 'MIX1', opis: 'etyka MIX-1: etyka publiczna wyznacza kierunek; silnik rozstrzyga krokiem 1 i daje łacińską' },
  R76A: { kod: 'R76A', opis: 'ustroj R7.6a: US-04 = T przy US-01 = F to składnik turański mieszanki; silnik daje czystą bizantyńską „określoną”' },
  R02: { kod: 'R02', opis: 'ustroj R0.2: kasty (US-18 = T) przy SD-11 = T → bramińska; węzeł Q2a diagramu pyta o PP-18, więc silnik daje żydowską' },
  R03: { kod: 'R03', opis: 'ustroj R0.3: SD-12 = T → arabska półsakralna; diagram (Q2) wymaga też SD-11/PP-08 = P, więc silnik daje łacińską „określoną”' },
} satisfies Record<string, Rozbieznosc>;

/** id przypadku → kod rozbieżności z ROZBIEZNOSCI. */
export const ZNANE: Record<string, keyof typeof ROZBIEZNOSCI> = {};
