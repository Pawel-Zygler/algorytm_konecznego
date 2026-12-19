# Changelog - Algorytm Konecznego

Wszystkie znaczące zmiany w projekcie **Algorytm Konecznego** (metoda historiozoficzna badania cywilizacji) będą dokumentowane w tym pliku.

Format opiera się na zasadach [Keep a Changelog](https://keepachangelog.com/pl/1.0.0/).

## [Unreleased]

## [3.1.0] - 2026-12-20

### Kilka źródeł do każdego działu
- Kliknięcie głowy otwiera listę 7 działów (Trójprawo, Prawo publiczne i prywatne, Pięciomian, Etyka w życiu publicznym, Supremacja sił duchowych, Ustrój zbiorowości, Stosunek do czasu) i nic nie wysyła. Analizę uruchamia „Start” przy dziale albo „Analizuj wszystkie”.
- Do każdego działu można dodać kilka źródeł obok badanej strony: link do strony HTML lub PDF albo wklejony tekst (od 200 znaków). Dla frazy „Polska” wtyczka podpowiada po 3 akty prawne z ISAP (API Sejmu) na dział, dobrane do pytań działu.
- Przycisk działu zmienia się w miejscu: Zapisz → Start / Do kolejki → W kolejce → Analizuje… → „N z M z cytatem ▸”. Najwyżej 2 działy naraz, Stop zostawia gotowe działy. Gotowy dział da się przeczytać, zanim skończą się inne.
- Zapytanie działu: [ta strona][źródła działu][pytania]. Ta strona jest zawsze pierwsza, więc Gemini bierze ją z pamięci podręcznej. Źródło użyte w kilku działach i PDF strony są pobierane raz.
- Cytat w odpowiedzi ma nazwę źródła. Cytaty z PDF są oznaczone jako niesprawdzone (S-01).
- Po 7 działach dashboard z kolumną źródeł każdego działu. Źródła działów zostają zapamiętane dla adresu strony; wynik, jak dotąd, do odświeżenia strony.
- Błąd Gemini (klucz, limit) wstrzymuje kolejkę; „Spróbuj ponownie” puszcza resztę.

### Jeden silnik: v3 (2026-12-19)
- Wtyczka liczy już tylko algorytm v3 (macierz v3.0). Service worker wysyła do Gemini wyłącznie 7 porcji pytań v3 (131 stwierdzeń) i ewentualne dopytanie o SD-02; wcześniej każda analiza wysyłała drugie tyle zapytań dawnego silnika.
- Panel: u góry werdykt v3 („Cywilizacja”: cywilizacja albo mieszanka z przewagą, status, liczba odpowiedzi z cytatem, złamane weta, uwagi klasyfikatora), pod nim przewagi w działach, ścieżka diagramu i szuflady odpowiedzi. Wcześniej sekcja „Cywilizacja” pokazywała wynik dawnego klasyfikatora, który mógł przeczyć widokowi v3 (np. program PiS: „Nierozstrzygnięta” nad odpowiedziami v3 dającymi mieszankę).
- Popup: tylko klucz API i ustawienia głowy. Zniknęły „Wersja algorytmu” oraz tryby Mantis / Lite / Pełna z wyborem indeksów.
- Dawne ustawienia (`modelVersion`, `analysisMode`, `selectedIndices`, `koneczny_history`) są usuwane przy starcie service workera (`extension/services/settingsMigration.js`); zapisane „v2” albo „both” daje analizę v3.
- Eksport JSON: `werdykt`, `odpowiedzi_tekstu`, `zamienione_na_nieznane` zamiast pól dawnego dashboardu.
- Usunięte moduły: `modelSwitch.js`, `konecznyModel.js`, `konecznyEngine.js`, `prompts.js`, `resultCard.js`, `whyTooltip.js`, `historyStorage.js`; z `content.js` dashboard z zakładkami (sakralność, duch, generalia, chyżość, Quincunx), drzewa decyzyjne, tooltip „dlaczego”, natężenie cech, historia wyników i nieużywana animacja „czołgu”. Usunięte też `shared/koneczny_model.json`, skrypty synchronizacji, `ui_mockups/`, `examples/`, `preview_diagrams.html`, `DESIGN_DOC.md`, `docs/TEST_SCENARIOS.md`, `docs/v3/zrodla/algorytm-v2.md` i stare zrzuty v1.6.
- **Zmiana metody (rys. 1)**: silnik i wyrocznia macierzy idą za trzema regułami ustroju, dotąd oznaczonymi jako znane rozbieżności (`test.fail()`): R0.2 — węzeł Q2a pyta o kasty przez PP-18 albo US-18; R0.3 — SD-12 = T prowadzi do arabskiej półsakralnej także bez SD-11/PP-08 = P; R7.6a — władca-właściciel bez obozu (US-04 = T, US-01 = F) daje mieszankę z kandydatem bizantyńskim i turańską jako składnikiem (`mixture_reason: 'turanian_component'`). Macierz nie ma już testów `bug:`.
- Testy: usunięte testy dawnego silnika i dashboardu; nowe `tests/pw/unit/bezStaregoSilnika.unit.spec.ts`, `tests/pw/unit/settingsMigration.unit.spec.ts`, `e2e/specs/popup.spec.ts`, przepisane `e2e/specs/smoke.spec.ts` i `e2e/specs/v3-engine.spec.ts` (tylko zapytania v3, dawne ustawienia → v3).

### Stop analizy i wynik zachowany do odświeżenia strony (2026-12-19)
- **Stop**: w trakcie analizy obok głowy Konecznego i w panelu jest czerwony przycisk „■ Stop”. Zrywa port `koneczny-analyze`; service worker przerywa wszystkie trwające `fetch` do Gemini (`AbortController`) i nie wysyła kolejnych zadań ani prób na innych modelach. Po Stop jednym kliknięciem „↻ Uruchom ponownie”. Odświeżenie lub zamknięcie karty w trakcie analizy też zrywa zapytania.
- **Wynik zachowany**: gotowy wynik zostaje w pamięci content scriptu karty do odświeżenia strony. Zamknięcie panelu krzyżykiem lub głową i otwarcie popupu wtyczki nie kasują go; ponowne otwarcie pokazuje wynik bez zapytania. Nowa analiza tylko przyciskiem „↻ Analizuj ponownie” z informacją, kiedy powstał bieżący wynik.
- **Stany głowy**: brak wyniku (klik = analiza, zużywa tokeny), w toku (niebieski znaczek, przycisk Stop), gotowy (zielony ✓), zatrzymano (■, „Uruchom ponownie”), błąd (czerwony !). Tylko w stanie „brak wyniku” kliknięcie głowy wydaje tokeny; podpowiedź głowy zawsze to mówi. Druga analiza w trakcie pierwszej jest niemożliwa.
- Karta błędu czytelna na jasnym panelu, bez wzmianki o backendzie.
- Nowy moduł `extension/services/analysisSession.js`; testy: `tests/pw/unit/analysisSession.unit.spec.ts`, `tests/pw/unit/geminiAbort.unit.spec.ts`, `tests/pw/integration/geminiAbort.int.spec.ts`, `e2e/specs/analysis-stop.spec.ts` (`npm run test:e2e:stop`, część `test:pyramid`).

### Usunięty backend w Pythonie (2026-12-19)
- Wtyczka działa tylko w trybie bezpośrednim w Chrome (klucz Gemini w popupie). Z popupu zniknęły „Tryb Uruchomienia” i „Adres URL Backendu”, a z `content.js` ścieżka `POST /api/analyze`.
- Usunięte: katalog `backend/` (FastAPI, RAG, historia SQLite, `run_ocr.py`), `start.py`, `start.sh`, `stop.sh`, cele `make start/stop`, testy w Pythonie wymagające backendu i stare skrypty `test_*.py` z katalogu głównego.
- Testy E2E podstawiają wynik analizy w service workerze (`mockAnalyzeFixture` → `globalThis.__konecznyE2eAnalyze`) zamiast mockować `/api/analyze`.

## [3.0.0] - 2026-12-16

### Wersja 3.0: nowy dashboard v3 (wariant A, wybór Pawła 2026-12-16)
- W trybie v3 (domyślnym) dashboard to sekcja **Cywilizacja** z v2 (wynik, natężenie, diagnoza), a pod nią dwa panele obok siebie: **ścieżka diagramu przepływu** (węzły Q1–Q8 rys. 1, kroki K1–K4 rys. 2 i pytania sprawdzane tylko jako weta; przy każdym kroku koraliki jego pytań, węzły przebyte przez klasyfikator podświetlone) i **cztery szuflady odpowiedzi** tekstu: prawda, mieszanka, fałsz, nieznane. Klik w krok zawęża szuflady do jego pytań.
- Pod szufladami szczegóły pytania: cytat za i przeciw ze stroną, wzorzec, wiersz tablicy (7 cywilizacji, weta i ich kierunek), krok diagramu, źródło, uwaga i znacznik reguły spoza Konecznego („poprawka Pawła”, „etyka katolicka”, „reguła Pawła”).
- Widok nie liczy werdyktu: pokazuje odpowiedzi tekstu na 131 stwierdzeń. Silnik v3 (`konecznyModelV3.js`, `llmV3.js`) bez zmian.
- Reszta dashboardu v2, karta v3 z 2026-12-09 i zakładki 1–5 są w trybie v3 schowane; tryb v2 i „porównanie” w popupie pokazują je jak dotąd.
- Nowy moduł `extension/services/resultViewV3.js` (testy: `tests/pw/unit/v3/resultViewV3.unit.spec.ts`, `tests/pw/integration/v3/resultViewV3.int.spec.ts`, e2e w `e2e/specs/v3-engine.spec.ts`). Makieta: https://claude.ai/artifact/3wxDMV9sN3MfnyniGusABD.

### Pełny ekran: trzy sekcje dashboardu obok siebie (2026-12-03)
- Dashboard podzielony na sekcje **Wynik** (cywilizacja, diagnoza, wiersze, kroki rozwoju), **Klucz Konecznego** (drzewo decyzyjne) i **Profil** (podobieństwo do modeli, pajęczyna Quincunxa).
- Na pełnym ekranie sekcje stoją obok siebie (od 1400 px trzy kolumny, od 960 px dwie), a dashboard ma do 1920 px zamiast 1240 px. W panelu bocznym są jedna pod drugą; wiersze wyników są teraz nad drzewem.

### Karta wyniku — kompaktowy widok wyników dashboardu (2026-12-02)
- **Jeden wiersz na pytanie**: Cywilizacja, Prawo, Religia, Cele społeczeństwa i Emancypacja rodziny pokazują tylko aktywny wynik z ikoną ⓘ („dlaczego taki wynik”); nieaktywne opcje są schowane pod przyciskiem „+N”. Gradient natężenia karty cywilizacji bez zmian.
- **Etyka i Kategoria czasu** przeniesione z kafelków pod pajęczyną do tej samej tabeli. Kafelki Dominacja, Trójprawo i Osoba/Klan usunięte, bo dublowały wiersze Cywilizacja, Prawo i Emancypacja rodziny.
- **Kroki rozwoju zrzeszenia** jako jeden pasek 01–06 zamiast schodów; karta kroku otwiera się po kliknięciu. Czystość metody przy pasku kroków.
- Nowy moduł `extension/services/resultCard.js` (testy: `tests/pw/unit/resultCard.unit.spec.ts`, `tests/pw/integration/resultCard.int.spec.ts`).

### Metoda 2.0 (specyfikacja „Algorytm Konecznego 2.0 — metoda, audyt i specyfikacja”, 2026-12-01)
- **Klucz Konecznego zamiast progów jednego indeksu**: cywilizację rozstrzyga 5 kroków z tabeli w *O wielości cywilizacji* (Kraków 1935, s. 234) na podstawie 13 pytań o fakty, na które model odpowiada z cytatem z tekstu. Gdy tekst milczy, krok bierze odpowiedź z indeksów (oznaczoną), a gdy i tego brak — „brak danych”. Statusy: określona, częściowa, mieszanina, nieokreślona. Wynik to klucz cywilizacji, nie dopasowanie podłańcuchów w etykiecie.
- **Arabska jest cywilizacją niesakralną** (siły fizyczne → prawo prywatne → ustrój społeczny → poligamia, s. 234; sakralne tylko żydowska i bramińska, s. 208). Usunięto „Sakralna uniwersalistyczna”, „monizm sakralny” i „Umma” z opisu arabskiej.
- **Jedno źródło reguł** `shared/koneczny_model.json` dla wtyczki i backendu (synchronizacja: `scripts/sync_koneczny_model.py`, wspólne przypadki testowe `tests/fixtures/koneczny_model_cases.json`).
- **Kierunek wskaźników**: wskaźniki ujemne (np. `polygamy_exists`, `SINGLE_LAW_SOURCE`, `LEGAL_MONISM_PRESENCE`) są odwracane (1 − ocena) przed uśrednieniem; surowa ocena zostaje w `raw_score`.
- **Wiersze 2–5 dashboardu** (prawo, religia, cele, rodzina) są mierzone osobnymi pytaniami o fakty, a nie przypisywane z wyniku sekcji 1; każdy może pokazać „brak danych”.
- **Podobieństwo do modeli cywilizacji** (s. 234–237) zamiast spektrum sumującego się do 100% i stałych procentów.
- **Kroki rozwoju** (ród → emancypacja rodziny → prawo publiczne → społeczeństwo → siły duchowe → naród) zamiast drabiny ze słowami kluczowymi; naprawiono błąd, w którym „RODOW” trafiało w „NARODOW”.
- **Quincunx**: średnia geometryczna („iloczyn społeczny”, *Prawa dziejowe*, s. 121) z karą za sprzeczności i wymogiem min. 4/5 kategorii. **Generalia**: proporcja z dostępnych pojęć (min. 4/7). **Czas**: zwykła średnia bez wag, etap z pytania o fakt.
- **Drzewka**: zakładka 1 pokazuje klucz s. 234 i ścieżkę analizowanego tekstu, ze stopką o tymczasowości systematyki (s. 211–213, 243–245); zakładka 4: „rodzaj, nie szczebel” (s. 218).
- **Indeksy**: usunięto prywatną notatkę z `FAMILY_LAW_AUTONOMY_INDEX` pyt. 2, zdublowany `ORGANISM_MECHANISM_INDEX` w `SPIRIT_SUPREMACY_INDEX`, literówkę „Moraliść”; poprawiono `SACRALITY_INDEX` pyt. 8 (osobisty stosunek do Boga NIE jest cechą sakralną) i biegun 0.0 sakralności; poprawiono liczbę indeksów i pytań w README / DESIGN_DOC.

### Dodano (Added)
- **„Dlaczego taki wynik?” — tooltip na hover przy wynikach dashboardu**: w aktywnej karcie każdej z 5 sekcji (cywilizacja, prawo, religia, cele, rodzina) jest mała ikona ⓘ. Po najechaniu (lub fokusie klawiaturą) pokazuje: regułę z wartościami (np. „Dualizm prawny 33% < 48% → monizm”, bramki Mantis z wynikami), natężenie cech, maks. 3 pytania z indeksów, które przesądziły (nazwa indeksu, numer pytania, treść pytania, ocena, skrócone uzasadnienie modelu) oraz 1 pytanie przemawiające przeciw. Sekcje religia/cele/rodzina uczciwie informują, że są regułą przypisania z sekcji 1, a nie osobnym pomiarem. Logika w `extension/services/whyTooltip.js`.
- **Piramida testów Playwright**: projekty `unit` (bez przeglądarki), `integration` (Chromium bez wtyczki) i `chromium-extension` (e2e); skrypty `test:unit`, `test:integration`, `test:e2e:why`, `test:pyramid`; nowe kroki blokujące w CI. Zasady w `e2e/README.md`.
- **Gradient natężenia na karcie cywilizacji (dashboard, sekcja 1)**: aktywna karta jest wypełniona kolorem cywilizacji do poziomu wyniku wskaźnika przewodniego i opisana poziomem natężenia (np. „umiarkowane · 68 pkt”); pod kartą delikatna legenda. Progi (0–100 pkt): **słabe < 45**, **umiarkowane 45–69**, **silne ≥ 70** (dolny próg zgodny z progiem rozstrzygnięcia sakralności 0.45). Wskaźnik przewodni: łacińska → dualizm prawny; bizantyńska i chińska → monizm prawny (100 − dualizm); turańska → szereg gromadnościowy (100 − personalizm); warianty sakralne (uniwersalistyczny, wspólnotowo-rodowy, kastowy, nierozstrzygnięty) → sakralność; gdy wskaźnika brak (np. mieszanka) → udział cywilizacji w spektrum wpływów. Natężenie opisuje, jak wyraźnie tekst wykazuje cechy modelu, a nie jego wartość.

### Usunięto (Removed)
- Stare przyciski „ℹ Info” i „Dlaczego ten wynik?” wraz z dużym popoverem (przypinanie kliknięciem, cytaty z tekstu) — zastąpione tooltipem na hover.

### Naprawiono (Fixed)
- **Gradient natężenia był słabo widoczny lub niewidoczny**: zamiast twardej krawędzi (pasek postępu) jest płynny gradient z mocniejszym kolorem (słabe 0.38, umiarkowane 0.58, silne 0.82); w legendzie dodano ciągłą skalę 0–100 ze znacznikiem wyniku.
- **Aktywna karta poza ekranem**: przy wariantach sakralnych aktywna karta (z gradientem) była ucięta przez przewijany rząd; teraz rząd przewija się do aktywnej karty.
- **Mieszanka cywilizacyjna bez gradientu**: brak wskaźnika przewodniego → natężenie z najsilniejszego składnika spektrum.

### Zmieniono (Changed)
- **Usunięcie stereotypów z kluczy wskaźników**: `no_shylock_formalism` → `equity_over_strict_formalism`, `no_jewish_casuistry` → `principle_over_casuistry`, `no_byzantine_statolatry` → `no_state_above_ethics`, `no_camp_turanian_law` / `no_camp_turanian_coercion` / `no_turanian_camp_presentism` → `no_camp_rule_law` / `no_camp_rule_coercion` / `no_camp_presentism`. Usunięto diagnozę „kazuistyka talmudyczna”. Wcześniejsze wersje zawierały też inne niestosowne sformułowania o grupach (m.in. w tekstach loadera); zostały usunięte jako niestosowne.
- **Definicje indeksów (`indices/`)**: usunięto frazę „zażydzenie myśli społecznej” i przykłady przypisujące cechy „cywilizacji żydowskiej”; pytania opisują mechanizm, nie grupę.
- **Mantis, ścieżka sakralna**: wynik opisuje typ ustroju („Sakralna uniwersalistyczna / wspólnotowo-rodowa / kastowa”, nazwa Konecznego w nawiasie); dodano próg pewności (±0.02 oraz brak danych → „Sakralna (wariant nierozstrzygnięty)”); usunięto klasyfikację po słowach kluczowych (TORA / TALMUD / HALACHA itd.) w `content.js`.
- **Neutralne nazewnictwo**: diagnozy bez epitetów („mieszanka trująca”, „cywilizacja defektowna / ułomna”, „wegetacja”, „Nameless Horde”), opisy cywilizacji jako modele teorii Konecznego, neutralna paleta kolorów, skala opisana jako „zgodność z modelem łacińskim”, nie jakość.
- **Dokumentacja**: `DESIGN_DOC.md` i `preview_diagrams.html` bez emoji religijnych i stereotypowych etykiet; usunięto gałąź „Łacina + Żydowska” z modelu mieszanek.
- **`.gitignore`**: pliki PDF z korpusu (m.in. prace objęte prawem autorskim) nie mogą trafić do repozytorium.

---

## [1.6.0] - 2026-11-12

### Dodano (Added)
- **Samodzielny tryb wtyczki Chrome (bez backendu Pythona)**: Dodano pełny silnik analizy w Service Workerze MV3 (`extension/background.js`, `extension/services/konecznyEngine.js`, `extension/services/prompts.js`, `extension/services/geminiClient.js`, `extension/services/historyStorage.js`), który komunikuje się bezpośrednio z Gemini REST API i zapisuje historię w `chrome.storage.local`.
- **Natywna obsługa plików PDF w trybie Chrome**: Service Worker pobiera PDF z `pdf_url` i przekazuje go multimodalnie do Gemini (`inlineData` dla plików ≤ 12 MB oraz Gemini Files API `fileData` dla większych plików).
- **Wybór trybu pracy i link do klucza API w popupie**: Dodano przełącznik `Tryb Uruchomienia` (`Bezpośredni w Chrome` vs `Lokalny Backend`) oraz link `Jak zdobyć klucz?` w `extension/popup.html` / `popup.js`.
- **Testy jednostkowe trybu bezbackendowego**: Dodano `tests/unit/test_extension_standalone.py` weryfikujące silnik JS, schematy promptów, rotację modeli Gemini oraz ścieżki PDF/HTML.

### Naprawione (Fixed)
- **Aktualizacja listy modeli Gemini w kliencie JS**: Zastąpiono wycofane modele (`gemini-1.5-flash`, `gemini-2.0-flash`) aktualną listą zgodną z `backend/config.py` (`gemini-3.6-flash`, `gemini-3.5-flash`, `gemini-flash-latest` itd.).

---

## [1.5.0] - 2026-08-19

### Dodano (Added)
- **Wdrożenie Trybu Koneczny Lite (4-Krokowe Drzewo Decyzyjne)**: Dodano szybką, nisko-tokenową analizę cywilizacyjną opartą na 4 istniejących filarach (Sakralność, Supremacja Ducha, Szereg Personalistyczny, Quincunx).
- **Dashboard Podsumowujący w nakładce strony (`content.js`)**: Dodano wyeksponowaną sekcję na górze nakładki wyświetlającą rozpoznaną cywilizację oraz podsumowanie wyników liczbowych i procentowych dla wszystkich 5 kroków.
- **Wtyczka dwuzakładkowa i nagłówek z przyciskiem Zapisz**: Wprowadzono zakładki `⚡ Wersja Lite (Podstawowa)` oraz `📊 Pełna Wersja (28 Indeksów)` w `popup.html` i przeniesiono przycisk `Zapisz` do górnego nagłówka.
- **Dynamiczna czarna lista modeli Gemini (404 Blacklisting)**: Wprowadzono wykluczanie modeli zwracających kod `404` (`_DISABLED_GEMINI_MODELS`) oraz uporządkowano listę modeli w `config.py`.

---

## [1.4.6] - 2026-08-12

### Naprawione (Fixed)
- **Eliminacja fałszywych statusów `isUnderDev = false` oraz `0%` dla niewybranych indeksów**: Ustawiono domyślny wynik `-1` (N/A) dla nieprzeanalizowanych indeksów oraz włączono aktywne przyciski `Zapytaj (Pobierz dane)` dla wszystkich sfer Supremacji Ducha.

---

## [1.4.5] - 2026-08-12

### Naprawione (Fixed)
- **Naprawa błędu `ReferenceError: dualismScores is not defined`**: Zdefiniowano zmienną `dualismScores` w skrypcie `content.js`, eliminując awarię renderowania wyników dla sfery Dualizmu Prawnego po ukończeniu analizy.

---

## [1.4.4] - 2026-08-12

### Naprawione (Fixed)
- **Ochrona tekstu próbki (`TEKST DO ANALIZY`) przed obcięciem**: Naprawiono algorytm przycinania promptów dla Ollama tak, aby bezwzględnie zachowywał treść analizowanej strony internetowej i usuwał wyłącznie nagłówki RAG, gwarantując generowanie ocen w 3-4 sekundy.
- **Dodanie unit testu weryfikacji dostawcy Ollama**: Dodano dedykowany test jednostkowy `test_ollama_prompt_sample_text_preservation`, który testuje zachowanie promptów dla usługi Ollama bez posługiwania się tylko mockami matematycznymi.

---

## [1.4.3] - 2026-08-12

### Naprawione (Fixed)
- **Eliminacja błędu `Read timed out` (timeout=300s + priorytet sekwencyjny dla Ollama)**: Skrócono prompt wejściowy dla zapytań lokalnych, zwiększono limit czasowy HTTP z 180s do 300s oraz ustawiono sekwencyjną kolejkę (`workers=1`) dla lokalnych modeli, zapobiegając zakleszczaniu się gniazd sieciowych Ollama.

---

## [1.4.2] - 2026-08-11

### Naprawione (Fixed)
- **Dynamiczne wykrywanie zainstalowanych tagów Ollama (`/api/tags`)**: Dodano automatyczne odpytywanie lokalnego serwera Ollama o listę pobranych modeli (np. `glm4:latest` vs `glm4`), eliminując błędy braku modelu (np. `Model glm4:9b nie został odnaleziony`) i natychmiast łącząc z faktycznie obecnym w systemie modelem.

---

## [1.4.1] - 2026-08-11

### Naprawione (Fixed)
- **Optymalizacja wydajności zapytań lokalnych Ollama**: Wprowadzono automatyczne skracanie gigantycznych kontekstów RAG i dodano parametr `"num_ctx": 4096`, dzięki czemu wnioskowanie w usłudze Ollama trwa kilkanaście sekund zamiast kilku minut.
- **Wyświetlanie wyników dla pojedynczych indeksów (np. Prawo Aposterioryczne)**: Ukryto puste, niewybrane szablony wtyczki ("Indeks wyłączony") podczas pojedynczej analizy celowanej oraz zapewniono automatyczne wyciąganie wyjątków serwera zamiast zwracania pustego panelu.

---

## [1.4.0] - 2026-08-11

### Zmienione (Changed)
- **Rozszerzone okno popupu bez przewijania (No-scroll UI)**: Poszerzono okno wtyczki z `26rem` do `35rem` (560px) oraz usunięto limity wysokości `max-height`, sprawiając że wszystkie opcje są widoczne od razu bez paska przewijania.
- **Kroki Algorytmu Konecznego na początku listy**: Zreorganizowano checkboxy wtyczki, umieszczając najpierw 5 Głównych Kroków Algorytmu (Krok 1 - Krok 5), a pod nimi pod-indeksy w dwukolumnowym układzie grid.
- **Poprawione zachowanie przycisku 'Czystość'**: Naprawiono zapamiętywanie pustego wyboru checkboxów w Chrome Storage po kliknięciu przycisku 'Czystość'.

---

## [1.3.9] - 2026-08-11

### Dodane (Added)
- **Opis limitów Quota 429 dla Gemini API i sekcja instrukcji Ollama w README.md**: Sprecyzowano, że limity zapytań Quota 429 dotyczą darmowej wersji API Google Gemini oraz dodano osobną, rozwiniętą sekcję wyjaśniającą bezpłatną, lokalną analizę za pomocą narzędzia Ollama.

---

## [1.3.8] - 2026-08-11

### Dodane (Added)
- **Opis historiozoficzny w sekcji głównej (README.md)**: Zaktualizowano opis główny projektu na stronie głównej o sformułowanie charakteryzujące cyfrowe narzędzie jako praktyczny pomost od monografij do metody indukcyjnej badania quincunxa, trójprawa oraz ścierania się cywilizacyj i etyk w tekstach.

---

## [1.3.7] - 2026-08-11

### Zmienione (Changed)
- **Klucz API Label i Czystość Interfejsu**: Zmieniono etykietę w ustawieniach wtyczki na „Klucz API”, rozwinięto domyślnie zwinięte sekcje w dokumentacji `README.md` oraz usunięto zbędne dekoracyjne ikonki/emoji z interfejsu i dokumentacji.

---

## [1.3.6] - 2026-08-10

### Dodane (Added)
- **Obsługa Lokalnego Dostawcy LLM Ollama z Modelami GLM-5.2 / GLM-4 / Llama 3**: Dodano pełne wsparcie dla lokalnego wywoływania modeli LLM (bez limitów tokenów i zapytań 429) poprzez integrację REST API Ollama (`http://localhost:11434`), z możliwością wyboru modelu `glm-5.2` poprzez zmienną środowiskową `OLLAMA_MODEL` lub klucz `ollama:glm-5.2` we wtyczce.

---

## [1.3.5] - 2026-08-10

### Dodane (Added)
- **Eksport i Pobieranie Raportów Wyników w Formacie JSON**: Dodano przycisk `📥 Pobierz JSON` w nagłówku oraz stopce panelu wtyczki, pozwalający wyeksportować pełne wyniki analizy cywilizacyjnej wraz z metadanymi i surowymi ocenami do pliku `.json`.

---

## [1.3.4] - 2026-08-06

### Dodane (Added)
- **Scenariusz 5: Test negatywny dla Francji 2026 (Laïcité)**: Wdrożono test negatywny weryfikujący niski wskaźnik sakralności (`sacrality_score <= 0.20`) dla współczesnej świeckiej Republiki Francuskiej w 2026 r.

---

## [1.3.3] - 2026-08-06

### Dodane (Added)
- **Tabelaryczny podział testów w CI na kroki i oczekiwane rezultaty**: Zbudowano czytelne podsumowanie GitHub Actions podzielone na numerowane kroki z osobnymi kolumnami dla opisu operacji, oczekiwanego rezultatu oraz statusu.

---

## [1.3.2] - 2026-08-06

### Dodane (Added)
- **Scenariusze testowe PDF i Obrazka OCR (Polona2.pl)**: Wdrożono testy automatyczne dla pliku PDF z Senatu RP (Konstytucja RP) oraz transkrypcji OCR ze zbiorów cyfrowych Polona2.pl wraz ze szczegółową inspekcją API w CI.

---

## [1.3.1] - 2026-08-06

### Dodane (Added)
- **Prezentacja API Body i Result w wynikach CI**: Rozbudowano opisy scenariuszy oraz dodano sekcje JSON z pełną treścią zapytania (Request Body) i wyniku (Response Result) w podsumowaniu GitHub CI i konsoli testów.

---

## [1.3.0] - 2026-08-06

### Poprawione (Fixed)
- **Bezpieczna weryfikacja klucza API w CI**: Zabezpieczono ekstraktację klucza API w backendzie oraz scenariuszowych testach CI przed pustymi zmiennymi środowiskowymi `GEMINI_API_KEY=""`.

---

## [1.2.9] - 2026-08-06

### Dodane (Added)
- **Automatyzacja CI/CD i Scenariusze API**: Wdrożono automatyczne testy integracyjne API w pytest i GitHub Actions dla 2 scenariuszy (Happy Path Polska na Wikipedii vs Talibowie teokracja) z prezentacją wyników w GitHub Step Summary.

---

## [1.2.8] - 2026-08-02

### Poprawione (Fixed)
- **MIME types i nazwy plików podglądu offline**: Zmieniono rozszerzenia stylów z `.php` na `.css` i skorygowano nazwy ścieżek na czytelne dla CDN, co przywróciło pełne stylizowanie Wikipedii w podglądzie offline.

---

## [1.2.7] - 2026-08-02

### Poprawione (Fixed)
- **Izolacja CSS w podglądzie offline**: Przywrócono powłokę Shadow DOM w plikach raportów offline z automatyczną hydratacją JS, eliminując nakładanie się stylów wtyczki na oryginalne strony Wikipedia.

---

## [1.2.6] - 2026-08-02

### Poprawione (Fixed)
- **Renderowanie podglądu offline**: Rozwinięto znaleziska w plikach HTML z wyciszonego `<template shadowrootmode="open">` na bezpośrednio widoczny element z automatyczną interaktywnością zakładek i kart.

---

## [1.2.5] - 2026-08-02

### Zmienione (Changed)
- **Otwieranie raportów w nowej karcie**: Przekształcono linki w README.md na tagi HTML `target="_blank"` wraz z usugą `htmlpreview`, pozwalając otwierać wyrenderowane strony wyników w nowej karcie przeglądarki.

---

## [1.2.4] - 2026-08-02

### Dodane (Added)
- **Sekcja Trybu Offline w README.md**: Dodano bezpośrednie odnośniki do 6 gotowych raportów analitycznych HTML dla szybkiego podglądu działania bez instalacji.

---

## [1.2.3] - 2026-08-02

### Dodane (Added)
- **Przykłady offline w repozytorium**: Rozpakowano i udostępniono bez pakowania zbiór gotowych raportów analitycznych HTML dla Imperium Rzymskiego w folderze `examples/`.

---

## [1.2.2] - 2026-08-02

### Zmienione (Changed)
- **Rozmiary okien wtyczki**: Zwiększono szerokość panelu i okienka popup o 30% (panel z 600px na 780px, popup z 20rem na 26rem) oraz wysokość o 15% (max-height do 94vh).

---

## [1.2.1] - 2026-08-02

### Poprawione (Fixed)
- **Czytelność czcionek**: Usunięto zamazany text-shadow w loaderze, poprawiono kontrast czcionek i ustawiono stos fontów systemowych z antyaliasingiem.
- **Domyślne zakładki po analizie**: Zaimplementowano automatyczne przełączanie zakładek na wyliczony lub pierwszy wybrany indeks zaraz po zakończeniu analizy.
- **Status połączenia w popupie**: Dodano fallback IPv6/IPv4 (`localhost` vs `127.0.0.1`), czyszczenie URL oraz wydłużony timeout zapytań stanu serwera.
- **Obsługa Polona.pl i serwisów OCR**: Dodano analizę zaznaczonego tekstu (`window.getSelection()`), selektory OCR/transkrypcji dla archiwów cyfrowych oraz bezpieczne parsowanie JSON odpowiedzi Gemini API.

---

## [1.4.0] - 2026-07-28

### Dodane (Added)
- **Wskaźnik Kłamstwa Cywilizacyjnego (Civilizational Lie Index)**: Dodano eksperymentalny meta-indeks detekcji kłamstwa (na bazie punktu odniesienia *Civitas Dei*) z 5 wektorami składowymi i wykresem radarowym. Zintegrowano obsługę z poziomu checkboxa w UI.
- **Krok 4 Algorytmu (Chyżość Historyczna / Wydajność Cywilizacyjna)**: Zaimplementowano miarę zdolności badanej społeczności do kapitalizowania czasu (vs powrót *ab ovo*).
- **Krok 5 Algorytmu (Współmierność Quincunxa)**: Zrestrukturyzowano logikę harmonijnej spójności 5 sfer bytu poprzez wprowadzenie nowej, zaawansowanej formuły syntezy geometrycznej oraz wbudowano historię / pamięć analiz tekstu.
- **Alternatywne Warianty Interfejsu Graficznego (Mockupy)**: Zaprojektowano 6 gotowych, unikalnych koncepcji UI panelu wyników (w tym Mroczny Glassmorphism, Brutalizm Akademicki, Neumorfizm, Hacker HUD) z nowym wykresem półkolistym SVG (*semi-circle gauge*).
- **Skrypty Wydawnicze i Dystrybucyjne**: Stworzono skrypt `scripts/build_release.sh` oraz filtry `.gitattributes` drastycznie ułatwiające pakowanie i pobieranie czystej wersji wtyczki (pozbawionej testów i plików developerskich) z serwerów GitHuba. W README.md zawarto przykładowy pakiet analityczny offline (Imperium Rzymskie).

### Zmienione (Changed)
- Zastąpiono animację loadera (oczekiwania na odpowiedź) – z żartobliwej wizualizacji czołgu na elegancki, zarysowujący się portret Profesora.
- Poprawiono logikę i polaryzację ocen (naprawa błędu inwersji) dla Indeksu Sakralności.

### Usunięte (Removed)
- Wyrzucono z repozytorium przestarzałe "sieroty kodu" (martwe pliki `Score`, `isPersonalisticRow`, `Generalia_enum`) oraz odpowiadające im odwołania w backendzie.
- Oskubano plik instalacyjny `README.md` ze zbyt technicznej sekcji dla programistów (Dev Speedup).

## [1.3.0] - 2026-07-23

### Dodane (Added)
- **Krok 3 Algorithmu (Generalia Binarne)**: Zaimplementowano ocenę 7 binarnej niewiadomych etyki (0.0 = Szereg Gromadnościowy, 1.0 = Szereg Personalistyczny / Łaciński):
  1. `DUTY_SOURCE_PERSONALISTIC_INDEX` (Źródło Obowiązku: Etyka przed prawem vs Zewnętrzny przymus)
  2. `MOTIVATION_INDEX` (Motywacja: Bezinteresowność vs Utylitaryzm)
  3. `RESPONSIBILITY_TYPE_INDEX` (Rodzaj Odpowiedzialności: Osobista vs Zbiorowa)
  4. `JUSTICE_NATURE_INDEX` (Natura Sprawiedliwości: Słuszność etyczna vs Legalizm / Strictum ius)
  5. `CONSCIENCE_STATUS_INDEX` (Status Sumienia: Autonomia vs Heteronomia / litera)
  6. `TIME_MASTERY_INDEX` (Opanowanie Czasu: Historyzm / era vs Wegetacja)
  7. `WORK_ETHOS_INDEX` (Ethos Pracy: Uświęcenie / godność vs Przymus / jarzmo)
- **Nowy Plik Indeksu**: Utworzono [JUSTICE_NATURE_INDEX](file:///Users/pawelzygler/Documents/programowanie/algorytm_konecznego/indices/JUSTICE_NATURE_INDEX) z 16 pytaniami metodycznymi.
- **Alert Mieszanki Trującej (`MIXTURE_ALERT`)**: Wdrożono detekcję stanu acywilizacyjnego (kołobłędu etycznego) przy wyniku spójności `2.5 – 5.5`, informującym o zderzeniu etyk i paraliżu kultury czynu.
- **Interfejs Wtyczki (Zakładka #3)**: Dodano zakładkę **„Szereg Personalistyczny”** prezentującą `ethical_coherence_score` (0.0 - 7.0), diagnostyczny nagłówek oraz karty 7 generaliów.

### Zmienione (Changed)
- **Zaktualizowano [Generalia_enum](file:///Users/pawelzygler/Documents/programowanie/algorytm_konecznego/Generalia_enum)**: Ujednolicono nazwę `TIME_MASTERY_INDEX_v2` do `TIME_MASTERY_INDEX`.
- **Większa Spójność Pytaniowa**: Przekształcono pytania w plikach z folderu `indices/` na jednoznacznie dodatnią polaryzację.

---

## [1.2.0] - 2026-07-23

### Dodane (Added)
- **Animowany Loader Czołgu Konecznego (SVG Laser Arena)**: 
  - Zamieniono animację kręcącej się głowy na czołg z Profesorem Konecznym wyłaniającym się z włazu.
  - Zaimplementowano dynamiczny celownik lufy czołgu oraz laserowe pociski SVG strzelające i niszczące obcinające cywilizację przeszkody (`💥 GROMADNOŚĆ`, `💥 MECHANIZM`, `💥 STATOLATRIA`).
  - Zaimplementowano wchłanianie zielonych pojęć cywilizacyjnych (`⚡ PERSONALIZM`, `⚡ DUALIZM PRAWNY`, `⚡ ETYKA`).
- **Płynna Animacja Przycisków UI**: Główna ikona wtyczki (FAB) obraca się w czasie trwania zapytania RAG/LLM.

### Zaktualizowane (Updated)
- **Kolejność Modeli Gemini (`config.py`)**: Skorygowano listę `GEMINI_MODELS` do aktywnych aliasów (`gemini-2.0-flash`, `gemini-1.5-flash-latest`, `gemini-1.5-pro-latest`), eliminując 20-sekundowy opóźniający fallback błędu 404.

---

## [1.1.0] - 2026-07-22

### Dodane (Added)
- **Krok 2 Algorytmu (Supremacja Ducha - 12 Indeksów Składowych)**:
  - Zagregowano 12 indeksów: *Dualizm Prawny*, *Pluralizm Źródeł Prawa*, *Aposterioryzm*, *Organizm*, *Personalizm*, *Autonomia Rodziny*, *Niezależność Kościoła*, *Trwałość Własności*, *Ciągłość Dziedziczenia*, *Nadrzędność Moralności*, *Totalność Moralności Publicznej*, *Odpowiedzialność Urzędnicza*.
  - Utworzono kartę Hero Supremacji Ducha oraz Zakładkę #2 we wtyczce.

---

## [1.0.0] - 2026-07-10

### Dodane (Added)
- **Krok 1 Algorytmu (Indeks Sakralności - 13 Wskaźników)**: Mierzący czy porządek zrzeszenia posiada charakter sakralny czy świecko-etyczny.
- **Backend FastAPI i Wyszukiwanie RAG**: Wykorzystanie bazy wektorowej ChromaDB (51 plików z dziełami Konecznego, 18 612 fragmentów).
- **Chrome Extension UI**: Nakładka kontenerowa w postaci panelu bocznego (Shadow DOM) dla przeglądarki Chrome.
