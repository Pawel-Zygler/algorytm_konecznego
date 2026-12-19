# Plan migracji algorytmu Konecznego z v2.x do v3.0

Stan: 2026-12-19, migracja zakończona. PR16 („usunięcie v2”) wykonany: wtyczka ma jeden silnik v3, bez przełącznika wersji, dawnego silnika, dashboardu z zakładkami i ich testów (szczegóły w `CHANGELOG.md`). Ten plik zostaje jako zapis tego, jak przechodziliśmy z v2 do v3; części 4 i 5 opisują już nieistniejący przełącznik i porównanie.

Jedyne źródło prawdy dla v3 to `dane/stwierdzenia.json` (131 stwierdzeń × 7 cywilizacji, 82 weta) razem z regułami w `reguly/`, diagramem w `diagram/przeplyw.md` i kontraktem w `KONTRAKT.md`. Testy akceptacyjne v3 są już w repo jako `test.fail()`: opisują zachowanie docelowe i zaczną przechodzić dopiero wtedy, gdy kolejne PR-y je spełnią. Wtedy w tym samym PR zdejmuje się z nich `test.fail()`.

Zasady, które obowiązują w każdym PR tej migracji:

- Każde twierdzenie o metodzie ma źródło (dzieło + strona), jak w `zrodla/metoda.md`. Reguły spoza Konecznego są oznaczone: ET-19 „poprawka Pawła”, QX-07 w części o aborcji „etyka katolicka (KKK 2270–2279)”, SD-08 „reguła Pawła”, weto grzechów ciężkich „etyka katolicka (KKK 1858)”, salus animarum „KPK kan. 1752” (`reguly/uzupelnienia.md`, U-01…U-13).
- Tezy o narodach i cywilizacjach są tezami Konecznego i tak się je podaje („wg Konecznego, OWC s. …”). Cywilizacje są „po prostu różne”, bez hierarchii (W1, M56).
- Przy rozbieżności dzieł Konecznego wygrywa dzieło najnowsze (S-12; daty w `zrodla/metoda.md`, akapit „Daty głównych dzieł”).
- Każda zmiana zachowania ma test na właściwym poziomie piramidy (unit → integration → e2e), pozytywny i negatywny; każdy znaleziony błąd staje się nowym testem.
- Testy uruchamia się lokalnie przed każdym PR: `npm run test:pyramid`, `npm run test:v3`, `python -m pytest tests/unit`. CI na GitHubie startuje tylko ręcznie, na żądanie (decyzja Pawła z 2026-12-09), więc wynik testów lokalnych wpisuje się w opis PR.
- v2 działa bez zmian aż do PR15. Do tego czasu v3 jest tylko za przełącznikiem.

## 1. Co jest w tym PR (PR01)

| plik | co to jest |
|---|---|
| `dane/stwierdzenia.json` | 131 stwierdzeń, wartości T/F/P/? dla 7 cywilizacji, weta, źródła, pytanie do tekstu |
| `reguly/prawo.md`, `etyka.md`, `ustroj.md` | reguły wyznaczników ze źródłami |
| `reguly/uzupelnienia.md` | część A: reguły dodane decyzjami Pawła (U-01…U-13); część B: semantyka odpowiedzi tekstu (S-01…S-13) |
| `diagram/przeplyw.md` | rys. 1 (drzewo kandydata) i rys. 2 (weta i przewaga) w Mermaid, kroki ze źródłami |
| `KONTRAKT.md` | API `konecznyModelV3.classify`, przełącznik, renderer karty, niezmienniki |
| `widoki/*.md` | tabele generowane z danych (`node scripts/v3/gen_widoki.mjs`, `--check` w testach) |
| `zrodla/` | metoda (M1–M58), audyt 27 poprawek, mapa kodu v2, pytania, zgodność z encyklopedią, lektura programów partii |
| `tests/pw/unit/v3/specV3.unit.spec.ts` | testy spójności specyfikacji (przechodzą) |
| `tests/pw/unit/v3/konecznyModelV3.unit.spec.ts`, `modelSwitch.unit.spec.ts`, `tests/pw/integration/v3/`, `e2e/specs/v3-switch.spec.ts` | testy akceptacyjne v3 (199 unit + 4 integration + 1 e2e, wszystkie `test.fail()`) |
| `tests/fixtures/v3/partie.json` | odpowiedzi 9 programów partii z cytatami i stronami, oczekiwane wyniki |

## 2. Mapa v2 → v3

### 2.1. Co zostaje

- Rozszerzenie Chrome, backend FastAPI i dashboard jako trzy części jednej aplikacji. Wywołanie LLM (Claude, Ollama) i limit kosztów zostają.
- Zasada W1 (brak hierarchii cywilizacji) i atrybucja tez (decyzje z audytu kontrowersji).
- Siedem cywilizacji Konecznego i podział na sakralne (żydowska, bramińska), półsakralną arabską (osobna ścieżka, OWC s. 208, S-11) i niesakralne (OWC s. 208, 234).
- Quincunx jako pięć kategorii bytu (dobro, prawda, zdrowie, dobrobyt, piękno; M7) i iloczyn społeczny jako idea (PD s. 119, 121), ale jako ocena jakościowa (poprawka 20).
- Indeksy `indices/` jako materiał pomocniczy do pytań (369 pytań), ale nie jako jedyne źródło pytań (poprawka 25).
- Piramida testów Playwright i dotychczasowe testy v2. Wszystkie muszą przechodzić aż do PR16.

### 2.2. Co się zmienia

| v2 | v3 | źródło |
|---|---|---|
| 13 faktów w `shared/koneczny_model.json` | 131 stwierdzeń w `dane/stwierdzenia.json`, odpowiedzi T/F/P/? z cytatem | audyt, część „Szkic v3.0” |
| klasyfikator `classify()` (drzewo na faktach) + `similarity()` (zgodność 10 faktów) jako dwa niezależne wyniki | jeden werdykt: rys. 1 wybiera kandydata, rys. 2 sprawdza jego weta, przy złamanym wecie „mieszanka z przewagą Y” | `diagram/przeplyw.md`; PD s. 221–222, 259–260 |
| siły „mixed” prowadzą do bizantyńskiej | `mixed_spiritual` (łacińska najwyżej „częściowa”) albo `mixed_physical` (łamie weto łacińskie) | S-08, decyzja Pawła 2026-12-08 |
| fakty pytają o formę etyki w życiu publicznym | dochodzi treść etyki: weta QX-07 (życie od poczęcia), TP-01/TP-02 (małżeństwo), ET-19 (nauczanie papieskie), grzechy ciężkie | U-01…U-05 |
| „partly” przechodzi warunki konieczne łacińskiej | „P” łamie weto (S-02), status „częściowa” przy „?” (S-04) | poprawka 8 |
| trójprawo poza klasyfikacją | trójprawo w drzewie (TP-03, TP-04) i w przewadze mieszanki (prawo prywatne) | poprawka 12; OCL s. 27; PD s. 221–222 |
| backend czyta 15 stron PDF i wkleja 3000 znaków indeksów | etap LLM odpowiada na pytania do tekstu z cytatem i stroną, cały tekst w porcjach | poprawki 4, 24; ryzyko R10 |
| kalendarz → cykle | cykl → kalendarz → era, bez skali porządkowej | poprawka 5; OWC s. 214–215 |

### 2.3. Co znika z v2.0

Paweł zdecydował 2026-12-09, że mapa tego, co znika, ma być w tym PR. Każdy element znika dopiero w PR16, a do tego czasu jest widoczny w trybie v2.

| element v2.0 | czym jest zastąpiony w v3 | PR |
|---|---|---|
| paski podobieństwa i „Wariant 1 / Wariant 2” w karcie wyniku | werdykt jako macierz cywilizacje × weta (wariant 1B) | PR12 |
| „silne · 100 pkt” i procenty pewności | status `determined` / `partial` / `mixed` / `undetermined` z liczbą odpowiedzi z cytatem | PR12 |
| radar Quincunxa ze stałymi 0.90/0.78/0.82/0.75 | współmierność 5 działów w układzie piątki z dobrem w środku (wariant 3B) | PR02 (naprawa radaru w v2), PR09, PR12 |
| wiersz „emancypacja rodziny” jako osobny fakt | trójprawo jako trzy filary ze spójnością (wariant 2B) | PR07, PR12 |
| ścieżka decyzji bez cytatów | pytania kluczowe po jednym, z dowodami za i przeciw (wariant 4C) | PR08, PR12 |
| zakładki 1–5 z kartami indeksów 0–1 | odpowiedzi na pytania jako mapa kwadratów (wariant 5B) | PR08, PR12 |
| „szczebel rozwoju” z krokiem „#01 Ustrój rodowy” przy braku danych | „Kroki emancypacji (OWC s. 234–236)”, przy braku danych napis „brak danych” | PR11 (poprawka 14) |
| zakładka „Pion Łaciński / PION ODNIESIENIA” | nazwa neutralna, tezy z atrybucją | PR11 (poprawka 21) |
| domyślne podświetlenie łacińskiej przy `mixed` / `undetermined` / `sacral` | brak podświetlenia | PR11 (poprawka 15) |
| `arab` w `SACRAL_CIVS` | arabska jako ścieżka półsakralna | PR13 (poprawka 16) |
| „mieszanka” z trzech niezależnych sygnałów (klasyfikator, generalia, Quincunx) | jeden werdykt mieszanki, generalia jako dowód | PR07 (poprawka 13) |
| martwy kod (`schema_1_spirit`, progi 0.48/0.25, `test_logic.py`, `test_model.py`) | usunięty | PR14 (poprawka 26) |
| moduły `konecznyModel.js`, `backend/koneczny_model.py`, fakty w `shared/koneczny_model.json` | `konecznyModelV3.js` i odpowiednik w Pythonie | PR16 |

### 2.4. Dashboard v3: wybrane warianty

Paweł wybrał 2026-12-09 warianty z makiet (https://claude.ai/artifact/78DZ3RiSH8y85Ex46WQThF):

| sekcja | wariant | dane z kontraktu |
|---|---|---|
| 1. Werdykt | 1B: macierz cywilizacje × weta | `key`, `status`, `vetoes_by_civ` pogrupowane po wyznaczniku, `broken_vetoes` |
| 2. Trójprawo | 2B: trzy filary (rodzina, własność, spadek) ze spójnością | odpowiedzi TP-01…TP-19, TP-18 (jedno trójprawo) |
| 3. Współmierność | 3B: quincunx w układzie piątki, dobro w środku | odpowiedzi QX-*, dla każdego działu: jedna metoda czy kilka, rozwinięty czy zaniedbany |
| 4. Pytania kluczowe | 4C: po jednym pytaniu, z dowodami za i przeciw | `path` (węzły rys. 1) i weta kandydata, `cytat`, `cytat_przeciw` |
| 5. Odpowiedzi | 5B: mapa kwadratów | `answered` i odpowiedzi na wszystkie pytania |

Stan 2026-12-09: sekcje 1B, 2B, 3B, 4C, 5B i diagram UML pod przyciskiem ⓘ są w `extension/services/resultCardV3.js` (decyzja Pawła: „5. implementuj, pytania kluczowe C, współmierność B, trójprawo B, macierz wet B”). Sekcja 6 „Ścieżka decyzji” odłożona, panel drzewa v2 zostaje. Karta rysuje się w dashboardzie tylko, gdy wynik niesie `data.v3 = { result, answers }`, czyli po PR05–PR08.

Otwarte: makiety zostały potem przebudowane na Macierz, Tablicę decyzyjną i Diagram przepływu. Doszła sekcja 6 „Ścieżka decyzji” w miejsce pięciu zakładek drzew v2 (Klucz s. 234, Schemat klasyczny, Metoda odwrotna, Czas, Pion łaciński). Sekcja 5 pokazuje 131 stwierdzeń, a czy 369 pytań indeksów zostaje jako drugi poziom, nie jest jeszcze ustalone. Paweł nie wybrał jeszcze wariantów nowej wersji makiet. PR12 zaczyna się od tej decyzji, a do tego czasu obowiązuje wybór powyżej.

### 2.5. 13 faktów v2 → stwierdzenia v3

| fakt v2 | stwierdzenia v3 | uwaga |
|---|---|---|
| `religion_governs_all_law` | SD-11, PP-08, QX-03 | sakralność = religia stanowi całość prawa (OWC s. 208, 234); poprawka 3 |
| `sacral_variant` | PP-18, US-18, SD-14 | arabska osobno przez SD-12 (S-11) |
| `forces_supremacy` | SD-01, SD-02 | `mixed_spiritual` / `mixed_physical` (S-08) |
| `family_emancipation` | TP-07 | arabska `F` (poprawka 6) |
| `marriage_form` | TP-01, TP-03, TP-04 | TP-02 nierozerwalność dochodzi jako weto łacińskie |
| `public_law_separate` | PP-01 | weto łacińskiej, bizantyńskiej, turańskiej, chińskiej |
| `public_law_under_ethics` | ET-01, ET-04 | bizantyńska wymaga `F` (poprawka 7) |
| `camp_order` | US-01, PP-17 | PP-03 → „obóz i władca-właściciel” → mieszanka z tłem turańskim (R7.6b) |
| `society_strata` | US-08 | |
| `nation` | US-14 | naród tylko w łacińskiej, wg Konecznego (OWC s. 229–233) |
| `religion_type` | SD-11, SD-12, SD-13, SD-15 | areligijność jako sygnał chińskiej (poprawka 10) |
| `society_goal` | US-11 | |
| `time_stage` | CZ-01…CZ-07 | cykl → kalendarz → era, bez drabiny (poprawka 5) |

Pełne przypisanie wszystkich 131 stwierdzeń do PR-ów jest w `widoki/przypisanie-stwierdzen.md` (generowane). Stan: PR05 16, PR06 34, PR07 58, PR09 12, PR10 11. Każde stwierdzenie wchodzi też do PR04 (dane w runtime) i PR08 (pytanie do tekstu).

## 3. Lista PR-ów

Każdy PR jest mały, lokalnie przechodzi wszystkie testy v2 i zdejmuje `test.fail()` tylko z tych testów v3, które spełnia.

| PR | nazwa | zakres | poprawki | testy v3, które zaczynają przechodzić |
|---|---|---|---|---|
| PR01 | specyfikacja v3 | ten PR: dane, reguły, diagram, kontrakt, testy | — | `specV3` (przechodzi od razu) |
| PR02 | błędy P0 w v2 | radar Quincunxa, nota polaryzacji w backendzie, biegun sakralności, kontekst właściwego indeksu | 1, 2, 3, 4 (tymczasowo) | brak (testy v2 typu `bug:`) |
| PR03 | przełącznik i porównanie | `modelSwitch.js`, popup `#modelVersion`, `model_version` w backendzie, `scripts/v3/porownaj.mjs` | — | `modelSwitch.unit`, `v3-switch` e2e |
| PR04 | dane v3 w runtime | `stwierdzenia.json` ładowane przez rozszerzenie i backend, walidacja odpowiedzi | — | testy „nieznane id lub wartość” |
| PR05 | rys. 1: kandydat | drzewo kandydata, zgodność kolumn przy „?” (S-06), ścieżka półsakralna | 10, 11 | profile, S-06, S-11, QX-13 |
| PR06 | weta | rys. 2: weta kandydata, S-02…S-05, `vetoes_by_civ` | 7, 8, 9 | 164 testy wet, partie PiS i KKP |
| PR07 | przewaga w mieszance i trójprawo | przewaga po prawie prywatnym, obce składniki, jeden werdykt mieszanki, S-08 | 12, 13 | S-08, R7.6b, pozostałe partie |
| PR08 | etap LLM: pytania do tekstu | odpowiedzi T/F/P/? z cytatem i stroną (S-01), cały tekst, parytet JS i Python | 4 (docelowo), 24, 25 | partie z tekstu programów (test integracyjny z nagranymi odpowiedziami) |
| PR09 | quincunx i współmierność | 5 działów: jedna metoda czy kilka, rozwinięty czy zaniedbany; bez kary za różnicę poziomów | 17, 18, 20 | testy QX |
| PR10 | stosunek do czasu | cykl → kalendarz → era, opisy czasu z jednego profilu | 5, 19 | testy CZ |
| PR11 | kroki emancypacji i atrybucja | „Kroki emancypacji (OWC s. 234–236)”, „brak danych”, neutralne nazwy, bez podświetlania łacińskiej | 14, 15, 21 | testy UI v2 typu `bug:` |
| PR12 | karta wyniku v3 | `resultCardV3.js`, sekcje 1B/2B/3B/4C/5B, tooltip i gradient | 16 | `resultCardV3.int` |
| PR13 | arabska i dwa monizmy | profil arabski (`family_emancipation` = no), monizm prywatny i publiczny osobno | 6, 27 | profil arabski |
| PR14 | porządki | źródło iloczynu, README, martwy kod | 22, 23, 26 | — |
| PR15 | v3 domyślnie | `modelVersion` domyślnie `v3`, v2 dostępna w przełączniku | — | e2e z domyślnym v3 |
| PR16 | usunięcie v2 | usunięcie elementów z części 2.3, testów v2 zastąpionych przez v3 | — | — |

Stan 2026-12-09 (silnik v3, wątek „Zbuduj silnik v3 algorytmu”): w jednym PR weszły PR03 (przełącznik, popup `#modelVersion`), PR05–PR07 (klasyfikator `konecznyModelV3.js`, wszystkie 194 testy akceptacyjne bez `test.fail()`) i PR08 w części JS (etap LLM `llmV3.js` w trybie bezpośrednim wtyczki). Bez zmian zostały: backend (`model_version`, `koneczny_model_v3.py`, parytet JS i Python), `scripts/v3/porownaj.mjs`, PR09–PR16. Paweł zdecydował 2026-12-09, że v3 jest domyślne od razu (część PR15 wcześniej), żeby karta v3 była widoczna po aktualizacji wtyczki; v2 zostaje w popupie. Decyzja Pawła 2026-12-09: PiS łamie trzy weta łacińskie (QX-07, ET-19, ET-01), zgodnie z S-02.

Kolejność ma powód. PR02 naprawia v2 przed porównaniem, bo inaczej każda różnica v2/v3 wynikałaby z błędu P0. PR03 przed logiką v3, bo każdy następny PR ma od razu raport porównania.

## 4. Przełącznik v2/v3

- Rozszerzenie: `ModelSwitch.resolveVersion(config)` czyta `modelVersion` z `chrome.storage`; wartości `v2`, `v3` (domyślnie od 2026-12-09), `both`. Popup: `<select id="modelVersion">`.
- Backend: pole `model_version` w `POST /api/analyze` i zmienna `KONECZNY_MODEL_VERSION`, te same wartości. Pole w żądaniu wygrywa ze zmienną.
- Tryb `both` (tryb cienia): liczy obie wersje, pokazuje v2, a wynik v3 zapisuje w `result.v3` i w historii (`history.db`) do porównania. Użytkownik nie widzi różnicy, dopóki sam nie przełączy na `v3`.
- Wycofanie: przełącznik na `v2` przywraca stare zachowanie bez wdrożenia, aż do PR16.

## 5. Porównanie wyników

- `ModelSwitch.compare(v2, v3)` zwraca `{same, v2:{key,status}, v3:{key,status}, diffs}`.
- `scripts/v3/porownaj.mjs` uruchamia obie wersje na zestawie wejść: 9 programów partii (`tests/fixtures/v3/partie.json` i teksty z `zrodla/partie/`), 7 profili cywilizacji, przypadki z `docs/TEST_SCENARIOS.md`. Zapisuje raport `docs/v3/raporty/porownanie-RRRR-MM-DD.md`: tabela wejście × (v2, v3, różnica, wyjaśnienie).
- Każda różnica musi mieć wyjaśnienie: numer poprawki audytu (1–27), regułę U-nn albo S-nn, albo decyzję Pawła z datą. Różnica bez wyjaśnienia to błąd v3 albo luka w specyfikacji i blokuje PR.
- Kryteria przełączenia na v3 domyślnie (PR15): wszystkie testy akceptacyjne v3 bez `test.fail()`; raport porównania bez niewyjaśnionych różnic; wyniki partii zgodne z oczekiwanymi (PiS mieszanka, KKP łacińska); parytet JS i Python na tych samych odpowiedziach; Paweł zatwierdził raport.

## 6. Poprawki audytu

Pełna treść: `zrodla/audyt-logiki-v3.md`. Każda poprawka ma jeden PR, który ją zamyka.

| nr | poprawka | źródło | PR |
|---|---|---|---|
| 1 | Radar Quincunxa czyta nieistniejące klucze i pokazuje stałe | M7 | PR02 |
| 2 | Backend bez noty polaryzacji kluczy rodziny | M16, M17 | PR02 |
| 3 | Backend nie definiuje bieguna sakralności | M4, M30 (OWC s. 208, 234) | PR02 |
| 4 | Backend wkleja tylko 3000 znaków indeksów | — | PR02 (tymczasowo), PR08 (docelowo) |
| 5 | Kolejność czasu: cykl przed kalendarzem | M36 (OWC s. 214–215) | PR10 |
| 6 | Arabska: rodzina niewyemancypowana | M17 (OLH s. 15; PD s. 31; OWC s. 220–221) | PR13 |
| 7 | Bizantyńska nie sprawdza podległości prawa publicznego etyce | M25, M26 (OWC s. 225–227) | PR06 |
| 8 | Łacińska „rozstrzygnięta” mimo „partly” | M20 (PD s. 159–160, 186) | PR06 |
| 9 | Turańska bez formy małżeństwa, sakralna bez kontroli spójności | M16, M3 | PR06 |
| 10 | Chińskiej nie da się rozpoznać, areligijność nieużyta | M32 (OWC s. 206), M16 | PR05 |
| 11 | Profil żydowski ma 2 fakty | M16 (OWC s. 239) | PR05 |
| 12 | Trójprawo poza klasyfikacją, przewaga po prawie prywatnym | M13, M14, M53 (OCL s. 27; OWC s. 69; PD s. 221–222) | PR07 |
| 13 | Mieszanka z trzech niepowiązanych sygnałów | M47, M49 (PD s. 259–260) | PR07 |
| 14 | Drabina „szczebel rozwoju” wspólna i łacińska | M39, M44, M45 (OCL s. 121; CB2 s. 336–337; OWC s. 229–233) | PR11 |
| 15 | Domyślne podświetlanie łacińskiej | M44, W1 | PR11 |
| 16 | `arab` w `SACRAL_CIVS` (tooltip, gradient) | M30 | PR12 |
| 17 | Opis formuły Quincunxa niezgodny z kodem | M9 (OCL s. 61) | PR09 |
| 18 | Podwójnie liczone klucze Zdrowia i Piękna | — | PR09 |
| 19 | Opisy czasu i małżeństwa niespójne | M16 (OWC s. 82–83, 187–189) | PR10 |
| 20 | Liczby bez zaznaczenia, że to miara aplikacji | M10 (PD s. 119) | PR09 |
| 21 | Tezy wartościujące bez atrybucji | M56, W1 | PR11 |
| 22 | Sprzeczne źródło iloczynu (s. 72 vs s. 121) | M10, M11 | PR14 |
| 23 | README ze starym diagramem | M30 | PR14 |
| 24 | Pytania indeksów bez źródła | M57 | PR08 |
| 25 | Liczba pytań ≠ liczba kluczy LLM | — | PR08 |
| 26 | Martwy kod | — | PR14 |
| 27 | Dwa monizmy połączone w jednym kluczu | M21, M24 (PD s. 86–88, 140–141) | PR13 |

## 7. Ryzyka

| nr | ryzyko | skutek | co robimy |
|---|---|---|---|
| R1 | `test.fail()` maskuje błąd w samym teście: test źle napisany też „oczekiwanie pada” | test nigdy nie zacznie przechodzić albo przejdzie z złego powodu | prototyp poza repo przeszedł wszystkie 199 testów akceptacyjnych (testy da się spełnić i nie przeczą sobie); `specV3` sprawdza fikstury niezależnie od modelu |
| R2 | nadmiar wet (82): prawie każdy realny tekst wychodzi jako mieszanka | spada użyteczność wyniku | raport porównania liczy udział mieszanek; „?” nie łamie weta (S-04); przegląd wet z Pawłem, jeśli udział mieszanek w partiach wyjdzie powyżej oczekiwanych |
| R3 | reguły Pawła odbiegają od Konecznego (ET-19 wbrew HET s. 2, PPL s. 100–101, OCL s. 91; weto aborcji; grzechy ciężkie) | zarzut, że to nie metoda Konecznego | znacznik `.v3-rule-origin` w karcie wyniku i podpis „poprawka Pawła” / „etyka katolicka” (KONTRAKT §6) |
| R4 | tezy o narodach i cywilizacjach odbierane jako oceny | zarzut wartościowania | atrybucja „wg Konecznego” z dziełem i stroną; W1, M56; poprawka 21 |
| R5 | koszt i czas LLM: 131 pytań do każdego tekstu | wolne i drogie analizy | pytania w porcjach po wyznaczniku, cache odpowiedzi, najpierw węzły rys. 1 i weta kandydata, reszta tylko na żądanie |
| R6 | LLM wymyśla cytat | fałszywe dowody | S-01: odpowiedź bez cytatu staje się „?”; sprawdzanie, że cytat występuje w tekście (dosłownie) przed użyciem |
| R7 | TP-02 (nierozerwalność) a rozwód cywilny w prawie polskim: programy go nie podważają, ale go też nie znoszą | „P” łamałoby weto każdej polskiej partii | w fiksturze PiS TP-02 celowo „?”; do decyzji Pawła przed PR06: czy milczenie o rozwodzie to „?” czy „P” |
| R8 | ET-19 a kara śmierci w programach RN i KKP (KKK 2267, zmiana z 2018) | RN i KKP mogłyby stracić łacińską | ET-19 dla RN i KKP celowo „?” (status „częściowa”); do decyzji Pawła przed PR06 |
| R9 | 6 nieprzeczytanych dzieł, numeracja stron z OCR, parafrazy w notatkach | błędne strony albo reguły do zmiany | S-12 (najnowsze dzieło wygrywa); każda zmiana źródła przez `stwierdzenia.json` i `gen_widoki --check` |
| R10 | backend czyta tylko 15 stron PDF (`main.py`) | odpowiedzi „?” dla treści dalej w tekście | PR08 usuwa limit, tekst w porcjach |
| R11 | rozjazd JS i Pythona | różny wynik w rozszerzeniu i backendzie | jeden zestaw fikstur dla obu, test parytetu w PR08 |
| R12 | rozjazd artefaktów HTML (Macierz, Tablica, Diagram) z plikami w repo | dwa źródła prawdy | od PR01 źródłem jest repo; artefakty generuje się z `stwierdzenia.json` |
| R13 | sygnały „tylko z macierzy” (28 stwierdzeń bez reguły, S-06) | słabsze uzasadnienie | w karcie wyniku jako dowód, nie jako warunek; do uzupełnienia regułami po lekturze kolejnych dzieł |

## 8. Kontrola pokrycia

Testy `specV3` sprawdzają automatycznie, że:

- każde z 131 stwierdzeń ma wiersz z PR w `widoki/przypisanie-stwierdzen.md`, a widoki są aktualne względem danych;
- każda z 27 poprawek ma wiersz z PR w części 6;
- każdy z 13 faktów v2 ma odpowiednik w części 2.5;
- reguły i diagram odwołują się tylko do istniejących stwierdzeń, a węzły rys. 1 zgadzają się z generatorem;
- fikstury partii mają cytaty obecne w lekturze, a oczekiwane weta wynikają z odpowiedzi.

Uruchomienie: `npm run test:v3` (spec + testy akceptacyjne; akceptacyjne są raportowane jako oczekiwane porażki).
