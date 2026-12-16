# Testy macierzy v3.0: strategia, pokrycie, rozbieżności

Zestaw Playwright, który sprawdza, że silnik v3 (`extension/services/konecznyModelV3.js` + `stwierdzeniaV3.js`) rozstrzyga każdą cywilizację tak, jak każe macierz v3.0. To siatka bezpieczeństwa przed każdym merge'em. Wyniki liczbowe (tabela pokrycia, analiza mutacyjna) są w pliku generowanym `macierz-pokrycie-wyniki.md`.

## Uruchamianie

| Komenda | Co robi |
|---|---|
| `npm run test:v3:macierz` | cały zestaw: unit (`tests/pw/unit/v3/macierz`), integration (`tests/pw/integration/v3/macierz`), e2e (`e2e/specs/v3-macierz.spec.ts`) |
| `npm run test:pyramid` | zaczyna od `test:v3:macierz`, potem reszta piramidy (`test:unit` i `test:integration` pomijają tag `@macierz`, żeby nie liczyć dwa razy) |
| `npm run hooks:install` | raz na klon: włącza `.githooks/pre-merge-commit` i `.githooks/pre-push` (oba wołają `test:v3:macierz`) |
| `npm run test:v3:macierz:mutacje` | przebieg mutacyjny: 10 zmian w kopii macierzy + 5 w kopii roboczej silnika, każda musi wywalić test |
| `npm run test:v3:macierz:pokrycie` | tabela pokrycia i analiza mutacyjna wszystkich mutantów macierzy → `macierz-pokrycie-wyniki.md` |
| `npm run test:v3:macierz:pairwise` | odświeża `tests/fixtures/v3/macierz/pairwise.json` po zmianie listy stwierdzeń albo wet |

W sandboksie: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium PW_HEADLESS=1 PW_NO_VIDEO=1`. `V3_MACIERZ=<plik>` podmienia macierz (test mutacyjny).

## Źródło prawdy

`tests/fixtures/v3/macierz/all.json` to kopia `audyt-v3/macierz/all.json` z 2026-12-16 (131 stwierdzeń, 7 wyznaczników, 82 weta). Reguły: `audyt-v3/macierz/{ustroj,prawo,etyka}-reguly.md` (w repo `docs/v3/reguly/`), semantyka T/F/P/?: `docs/v3/reguly/uzupelnienia.md` część B, diagram: `diagram.html` = `docs/v3/diagram/przeplyw.md`. Silnik trzyma własną kopię danych, więc testy porównują go z macierzą, a nie z nim samym.

## Jak pokryto przestrzeń 4^131

Pełne permutacje są niewykonalne, więc przestrzeń jest pokryta warstwami, a każda warstwa ma dowód kompletności w teście:

1. **Wyrocznia** (`tests/pw/unit/v3/macierz/wyrocznia.ts`): niezależny zapis diagramu jako tabeli węzłów i krawędzi, kroków rys. 2 i reguł S-02…S-08. Liczy werdykt z macierzy podanej w argumencie. Każdy przypadek porównuje 14 pól wyniku silnika z wyrocznią i sprawdza niezmienniki z `KONTRAKT.md` §4.
2. **Dane** (`dane.unit.spec.ts`): 131 testów, po jednym na stwierdzenie, 7 wartości i 7 pól weta silnika = macierz.
3. **Profile** (`profile.unit.spec.ts`): 7 kolumn jako odpowiedzi tekstu dają czystą postać; 21 par profili ma różny klucz i ścieżkę.
4. **Komórki** (`komorki.unit.spec.ts`): 917 testów, po jednym na komórkę; komórka w profilu swojej cywilizacji dostaje kolejno 3 pozostałe odpowiedzi z T/F/P/? (2751 przypadków). Dodatkowo 859 komórek ma „remis S-06” (2577 przypadków): tekst zgadza się z dwiema kolumnami wszędzie poza tą komórką, a węzeł Q2 ma „?”, więc o kandydacie decyduje tylko ona. Bez tego komórki, które wpływają wyłącznie na liczby zgodności (S-06, kroki rys. 2), łapałby tylko test danych. Pozostałe 58 komórek to stwierdzenia węzłów, które wymuszają remis (QX-13, SD-11, PP-08, SD-01, SD-02), albo takie, gdzie żadna para kolumn nie ma 5 zgodnych stwierdzeń; one mają pokrycie przez węzły diagramu i test danych.
5. **Weta** (`weta.unit.spec.ts`): każde z 82 wet przy T, F, P, ? (przy SD-01 = P z SD-02 = T/P/F), dwa razy: pełny werdykt i jawna semantyka S-02/S-03/S-04/S-08.
6. **Mieszanki** (`mieszanki.unit.spec.ts`): 42 uporządkowane pary × (7 wyznaczników z B w profilu A + pół na pół) = 336; dodatkowo dowód, że każda para daje coś innego niż czysta postać A.
7. **Diagram** (`diagram.unit.spec.ts`): każdy z 11 węzłów rys. 1 przy wszystkich kombinacjach T/F/P/? swoich stwierdzeń (Q2 z SD-12, Q3 z SD-02), z 1–3 baz, które dochodzą do węzła; test pokrycia wymaga przebycia każdej krawędzi rys. 1 i każdego wyniku rys. 2 (kroki 1, 2, 3, 4, 5, 0, mieszanka bez przewagi, S-05, cztery rodzaje sił, błąd S-08). Kroki 0, 4 i 5 mają ręczne przypadki (`rys2()`), bo profile nie remisują.
8. **Mało odpowiedzi** (`malo.unit.spec.ts`): S-05, profile obcięte do 0…7 odpowiedzi.
9. **Pairwise** (`pairwise.unit.spec.ts`, biblioteka `covertable`): 67 wierszy pokrywa każdą parę (stwierdzenie, odpowiedź) ze 131 × T/F/P/?; 41 wierszy dla 17 stwierdzeń węzłów diagramu × 7 profili; weta każdej cywilizacji parami. Test sprawdza pokrycie par i aktualność pliku.
10. **Negatywne** i **reguły** (`negatywne.unit.spec.ts`, `reguly.unit.spec.ts`): błąd S-08, złe id i wartości, reguły rozstrzygalne z plików reguł.
11. **Integration** (Chromium): silnik ładowany jak w content scripcie daje ten sam werdykt; widok `ResultViewV3` zaznacza dokładnie węzły ścieżki i krok przewagi; węzły i kroki widoku = diagram.
12. **E2E** (wtyczka): service worker ma macierz v3.0 i rozstrzyga profile, weta i mieszankę jak wyrocznia.

## Test mutacyjny (przebieg 2, `npm run test:v3:macierz:mutacje`)

Każda mutacja to jedna ręczna zmiana w kopii macierzy (`V3_MACIERZ`) albo w kopii roboczej silnika (przywracanej). Przebieg kończy się po 25 padniętych testach, więc „25” znaczy „co najmniej 25”. Kolumna „poza testem danych” liczy testy zachowania (werdykt), a nie porównanie komórek. Pierwsze uruchomienie przepuściło E1 (próg S-05 6 → 5); dopisałem przypadki graniczne 5/6 odpowiedzi dla S-05 i S-06 (`rys2()`), teraz każda mutacja pada.

| Mutacja | Opis | Padło testów | W tym poza testem danych | Przykład |
|---|---|---|---|---|
| M1 | TP-01 × łacińska: T→P (komórka z wetem) | 25 | 23 | diagram.unit.spec.ts › rys. 2 — krok 5: remis łacińska/bizantyńska na TP-01, wygrywa wschodnia |
| M2 | PP-03 × bizantyńska: T→F (węzeł Q4) | 25 | 23 | komorki.unit.spec.ts › komórka TP-02 × łacińska (macierz: T): odpowiedzi F/P/? + remis S-06 z byzantine (T/F/P) rozstrzygnięte jak w macierz |
| M3 | QX-02 × łacińska: weto brak→wyklucza usunięte | 25 | 22 | diagram.unit.spec.ts › węzeł Q1 (QX-13) z bazy „byzantine”: 4 kombinacji T/F/P/? jak na diagramie |
| M4 | ET-14 × łacińska: T→F | 25 | 23 | komorki.unit.spec.ts › komórka TP-01 × łacińska (macierz: T): odpowiedzi F/P/? + remis S-06 z jewish (T/F/P) rozstrzygnięte jak w macierzy |
| M5 | SD-12 × arabska: T→P (węzeł Q2b) | 12 | 10 | komorki.unit.spec.ts › komórka SD-12 × łacińska (macierz: F): odpowiedzi T/P/? + remis S-06 z arab (T/F/P) rozstrzygnięte jak w macierzy |
| M6 | CZ-07 × żydowska: weto obecnosc→brak (odwrócone) | 25 | 23 | diagram.unit.spec.ts › węzeł Q1 (QX-13) z bazy „latin”: 4 kombinacji T/F/P/? jak na diagramie |
| M7 | US-14 × chińska: weto usunięte | 25 | 22 | diagram.unit.spec.ts › węzeł Q1 (QX-13) z bazy „latin”: 4 kombinacji T/F/P/? jak na diagramie |
| M8 | US-05 × turańska: wartość zmieniona (komórka bez weta) | 25 | 23 | komorki.unit.spec.ts › komórka TP-03 × łacińska (macierz: F): odpowiedzi T/P/? + remis S-06 z turanian (T/F/P) rozstrzygnięte jak w macierzy |
| M9 | ET-05 × chińska: wartość zmieniona (komórka bez weta, tylko zgodność S-06) | 25 | 23 | komorki.unit.spec.ts › komórka TP-06 × łacińska (macierz: F): odpowiedzi T/P/? + remis S-06 z chinese (T/F/P) rozstrzygnięte jak w macierzy |
| M10 | TP-05 × bizantyńska: nowe weto brak→wyklucza | 25 | 22 | diagram.unit.spec.ts › węzeł Q1 (QX-13) z bazy „byzantine”: 4 kombinacji T/F/P/? jak na diagramie |
| E1 | S-05: próg 6 odpowiedzi → 5 | 2 | 2 | diagram.unit.spec.ts › rys. 2 — granica S-05: mieszanka przy 5 odpowiedziach to nieokreślone |
| E2 | S-03: SD-17 łamie weto także przy P | 25 | 25 | diagram.unit.spec.ts › węzeł Q1 (QX-13) z bazy „byzantine”: 4 kombinacji T/F/P/? jak na diagramie |
| E3 | Q5: PP-02 = ? idzie dalej zamiast „żaden monizm” | 16 | 16 | diagram.unit.spec.ts › węzeł Q5 (PP-02) z bazy „turanian”: 4 kombinacji T/F/P/? jak na diagramie |
| E4 | Rys. 2: krok 2 (SD-04, SD-08) bez SD-08 | 4 | 4 | pairwise.unit.spec.ts › pairwise globalne / 10: werdykt jak w macierzy |
| E5 | S-07: obcy składnik może być przewagą | 3 | 3 | diagram.unit.spec.ts › węzeł Q4 (PP-03) z bazy „turanian”: 4 kombinacji T/F/P/? jak na diagramie |

Analiza wszystkich 4585 mutantów macierzy (każda komórka na 3 pozostałe wartości, każde pole weta na 2 pozostałe rodzaje) jest w `macierz-pokrycie-wyniki.md`: test danych zabija 100%, testy zachowania 99,1% mutantów wartości i 99,9% mutantów weta.

## Interpretacje (źródła milczą, przyjęto zachowanie silnika)

Te punkty nie są rozbieżnościami, tylko wyborem tam, gdzie diagram i S-xx nic nie mówią. Wyrocznia przyjmuje je jawnie (tabela `RYS1`):

- Q1: QX-13 = P to mieszanka jak F; QX-13 = ? idzie dalej (S-06, wyjątek).
- Węzeł „albo” (Q2, Q8): T > P > F > ?, więc F przy „?” daje F. Węzeł „i” (Q4a, Q6, Q7): F > ? > P, T tylko gdy oba T.
- Q2 = P bez SD-12 = T idzie do Q3. Q2a: PP-18 = P daje żydowską.
- Q4: PP-03 = P jak T (do Q4a). Q4a = P daje bizantyńską. Q5: PP-02 = P idzie dalej. Q6–Q8: tylko T rozstrzyga, P idzie dalej (Q8 = P → nieokreślone).
- S-06 (kandydat ze zgodności kolumn) obniża status do „częściowa”.
- SD-01 = P z przewagą duchowych (`mixed_spiritual`) łamie weta „obecnosc→wyklucza” SD-01 (bizantyńska, turańska).
- Rys. 2 krok 4 to trzy kolejne podkroki: wszystkie SD-*, potem US-*, potem CZ-*. Remis we wszystkich krokach przy kandydacie w puli daje krok 0 (zostaje kandydat). Obcy składnik nie obejmuje kandydata ani przewagi.

## Rozbieżności

### Silnik ≠ reguły (testy `bug:` z `test.fail()`, `reguly.unit.spec.ts`)

Silnik idzie za diagramem; reguły z plików `*-reguly.md` mówią coś innego. Silnika ani macierzy nie zmieniano.

| Kod | Reguła | Przypadek | Reguła mówi | Silnik daje |
|---|---|---|---|---|
| R71 | ustroj R7.1 | profil łaciński, QX-07 = P | cywilizacja ze złamanym wetem nie może dominować | mieszanka z przewagą łacińskiej (krok 1) |
| R37 | prawo R-37 | profil łaciński, PP-03 = T | przewaga bizantyńska | przewaga łacińska (krok 1) |
| R74 | ustroj R7.3–R7.4 | profil łaciński, SD-04 = SD-08 = T | dominuje praktyka (bizantyńska/turańska) | przewaga łacińska (krok 1) |
| MIX1 | etyka MIX-1 | profil łaciński, ET-01 = F | przewaga metody publicznej | przewaga łacińska (krok 1) |
| R76A | ustroj R7.6a | profil bizantyński, US-04 = T, US-01 = F | turańska składnikiem mieszanki | czysta bizantyńska „określona” |
| R02 | ustroj R0.2 | profil żydowski, US-18 = T | bramińska (kasty) | żydowska (Q2a pyta o PP-18, nie US-18) |
| R03 | ustroj R0.3 | profil łaciński, SD-12 = T | arabska półsakralna | łacińska „określona” (Q2 wymaga też SD-11/PP-08 = P) |

R71, R37, R74 i MIX1 mają wspólną przyczynę: krok 1 rys. 2 (zgodność trójprawa) liczy przewagę wśród wszystkich 7 cywilizacji, więc gdy tekst ma trójprawo kandydata, kandydat wygrywa przewagę mimo złamanego weta, a reguły, które każą rozstrzygać praktyką albo etyką publiczną, nigdy nie dochodzą do głosu. To decyzja o metodzie, nie poprawka kodu.

### Silnik ≠ macierz w przypadkach generowanych

Brak. Wszystkie przypadki generowane (7148, w tym 4 graniczne S-05/S-06 dodane po teście mutacyjnym) daje werdykt silnika identyczny z wyrocznią (lista `ZNANE` w `znane-rozbieznosci.ts` jest pusta).

### Źródła między sobą (bez testu `bug:`, silnik nie ma tu wyboru)

- Weta bez reguły „VETO/wyklucza” w `docs/v3/reguly/*.md`: SD-05 (łacińska), SD-07 (łacińska), SD-09 (łacińska), SD-13 (żydowska, bramińska), US-18 (bramińska). Są w macierzy z podstawą w polu `zrodlo`.
- ustroj R2.9 (SD-17 = P → bizantyńska) przeczy S-03 (SD-17 = P nie łamie weta). Silnik idzie za S-03, nowszą decyzją Pawła (2026-12-09).
- ustroj R3.6: weto łacińskie US-06 tylko przy rodowości trwałej z poligamią; macierz ma weto bezwarunkowe.
- Kolejność wierszy w `docs/v3/dane/stwierdzenia.json` i w silniku różni się od `all.json` (PP-20…PP-23); treść identyczna, wynik niezależny od kolejności.
- Widok `ResultViewV3` nie ma węzła dla kroków 5 i 0 rys. 2, więc przy takiej przewadze nie zaznacza żadnego kroku.
