# Algorytm Konecznego – Playwright E2E Automation Framework

## Piramida testów

| Poziom | Gdzie | Ile | Co sprawdza | Uruchomienie |
| :--- | :--- | :--- | :--- | :--- |
| **Unit** (podstawa) | `tests/pw/unit/*.unit.spec.ts` | dużo, milisekundy | czyste funkcje (`extension/services/*.js`) i reguły kodu (np. „stare przyciski info nie wracają”) | `npm run test:unit` |
| **Integration** (środek) | `tests/pw/integration/*.int.spec.ts` | średnio | moduł + DOM + CSS w prawdziwym Chromium, bez wtyczki (hover, focus, pozycjonowanie, gradient) | `npm run test:integration` |
| **E2E** (szczyt) | `e2e/specs/*.spec.ts` | mało | wtyczka załadowana w Chromium; Gemini z nagranymi odpowiedziami v3 w service workerze (`e2e/fixtures/v3-setup.ts`) albo gotowy wynik v3 (`mockAnalyzeResult` + `v3Result()`) | `npm run test:smoke`, `npm run test:e2e:stop`, `npm run test:e2e:v3`, `npm run test:e2e` (wszystkie) |

Całość od dołu: `npm run test:pyramid` (lub `make test-pyramid`): najpierw macierz v3 (`test:v3:macierz`, musi być w 100% zielona), potem unit, integration i e2e. Testy w Pythonie (`pytest tests/unit`) uruchamiają service worker i klienta Gemini w Node.

### Zasady
1. **Każda funkcja ma nowy test** — logikę wydzielamy do czystego modułu w `extension/services/` i pokrywamy testem unit; zachowanie w DOM testem integration; jeden scenariusz użytkownika testem e2e.
2. **Każdy bug = nowy test albo reguła** — nazwa testu zaczyna się od `bug:`. Reguły kodu (statyczne) są w `tests/pw/unit/bezStaregoSilnika.unit.spec.ts` (jeden silnik v3, bez przełącznika wersji i dawnego dashboardu).
3. **Testy pozytywne i negatywne** — każdy blok ma przypadki z prefiksem `negatywny:` (brak danych, `-1`, złe wejście, XSS).
4. **Znany, nienaprawiony bug** — test z `test.fail()` i opisem; gdy ktoś go naprawi, test zrobi się czerwony i trzeba zdjąć oznaczenie.

### Uruchamianie lokalnie bez `playwright install`
`PW_CHROMIUM_PATH=/ścieżka/do/chromium` wskazuje własną binarkę, `PW_HEADLESS=1` uruchamia wtyczkę bez okna, `PW_NO_VIDEO=1` wyłącza nagrywanie wideo (gdy brak ffmpeg).

**Gdzie uruchamiać:** testy uruchamiamy lokalnie (`npm run test:pyramid`, `npm run test:v3`, `python -m pytest tests/unit`). CI na GitHubie nie startuje samo przy push ani PR; uruchamia się je ręcznie, na żądanie (Actions → „Run workflow”).

---

Kompleksowy framework testów automatycznych End-to-End dla wtyczki Chromium i Dashboardu **Algorytmu Konecznego** napisany w TypeScript w oparciu o silnik Playwright.

Zaprojektowany według 4 fundamentalnych filarów inżynierii testów automatycznych:
1. **Repeatability (Powtarzalność)**
2. **Easy Resumption (Łatwe Wznawianie)**
3. **Diagnosis & Debugging Data (Diagnostyka i Logi)**
4. **Ease of Use (Łatwość Użycia)**

---

## 4 Filary Architektury Frameworka

### 1. Repeatability (Powtarzalność)
> *Każde uruchomienie testu musi być w 100% czyste, bez potrzeby jakichkolwiek manualnych czynności sprzątających przed kolejnym wciśnięciem `<ENTER>`.*

- **Efemeryczne profile Chromium:** Każdy test tworzy dedykowany, tymczasowy katalog profilu przeglądarki w katalogu tymczasowym systemu (`os.tmpdir()/pw-koneczny-profile-*`).
- **Automatyczny Teardown:** Blok `finally` we fixture zamyka kontekst i bezwzględnie usuwa profil (`fs.rmSync(userDataDir, { recursive: true, force: true })`).
- **Brak kolizji i blokad:** Zero problemów z `SingletonLock`, wyciekami cookies czy sesjami `chrome.storage`.
- **Weryfikacja powtarzalności:**
  ```bash
  make test-repeat
  # lub
  npm run test:repeat
  ```
  *(Wykonuje 3 pełne powtórzenia każdego przypadku testowego = 9 testów z rzędu w izolowanych środowiskach).*

---

### 2. Easy Resumption (Łatwe Wznawianie)
> *Gdy zestaw testów wyłoży się w połowie, tester nie traci czasu na powtarzanie testów, które już przeszły – wznawia dokładnie od miejsca błędu.*

- **Pamięć ostatniego uruchomienia:** Playwright automatycznie rejestruje status i identyfikatory niespełnionych asercji w pliku `.last-run.json`.
- **Wznawianie jednym poleceniem:**
  ```bash
  make test-resume
  # lub
  npm run test:resume
  ```
  *(Uruchamia wyłącznie te przypadki testowe, które zgłosiły błąd w poprzednim przebiegu).*
- **Granularność testów:** Przypadki testowe w `e2e/specs/` są podzielone na niezależne jednostki (np. Krok 1: Inicjalizacja, Krok 2: Werdykt v3, Krok 3: Eksport JSON). Awaria w Kroku 3 pozwala po poprawce wznowić tylko Krok 3 w czasie poniżej 6 sekund.

---

### 3. Diagnosis & Debugging Data (Dane Diagnostyczne)
> *W momencie wystąpienia błędu framework automatycznie gromadzi pełny zestaw artefaktów diagnostycznych ze znacznikami czasu.*

Gdy jakikolwiek test nie przejdzie, w katalogu `test-results/` oraz w raporcie HTML automatycznie dołączane są:

1. **`browser-console.log`**: Wszystkie komunikaty konsoli przeglądarki (`console.log`, `warn`, `error`) opatrzone precyzyjnymi znacznikami czasu ISO 8601 (`[2026-10-21T15:00:23.123Z]`).
2. **`network-failures.json`**: Strukturalny zrzut wszystkich nieudanych żądań sieciowych HTTP z metodą, URL-em i powodem błędu sieci.
3. **`extension-shadow-dom-dump.html`**: Pełny zrzut kodu HTML drzewa Shadow DOM wstrzykniętej wtyczki (`#koneczny-extension-root.shadowRoot`).
4. **Zrzuty ekranu (`screenshot`)**: Automatyczny screenshot stanu strony w milisekundzie awarii asercji.
5. **Nagranie wideo (`video`)**: Odtwarzalny zapis wideo całej sesji testowej.
6. **Playwright Trace (`trace.zip`)**: Kompletny interaktywny ślad wykonania ze zrzutami DOM przed/po każdej akcji, siecią i czasem trwania (`playwright show-trace`).

---

### 4. Ease of Use (Łatwość Użycia)
> *Framework jest gotowy do uruchomienia od ręki przez każdego członka zespołu za pomocą prostych, standardowych poleceń.*

#### Podstawowa ściągawka poleceń:

| Zadanie | Makefile | NPM Script |
|---|---|---|
| **Cała piramida** | `make test-pyramid` | `npm test` lub `npm run test:pyramid` |
| **Smoke Suite** | `make test-smoke` | `npm run test:smoke` |
| **Wszystkie testy e2e wtyczki** | `make test-e2e` | `npm run test:e2e` |
| **Uruchomienie z logami zdarzeń na żywo** | `make test-logs` | `npm run test:logs` |
| **Uruchomienie z wewnętrznymi logami API silnika** | `make test-api-logs` | `npm run test:api-logs` |
| **Wznowienie po poprawce błędu** | `make test-resume` | `npm run test:resume` |
| **Weryfikacja powtarzalności (x3)** | `make test-repeat` | `npm run test:repeat` |
| **Wymuszenie zapisu trace.zip** | `make test-trace` | `npm run test:trace` |
| **Interaktywny UI Runner z podglądem** | `make test-ui` | `npm run test:ui` |
| **Krokowe debugowanie (Inspector)** | `make test-debug` | `npm run test:debug` |
| **Podgląd raportu i artefaktów HTML** | `make test-report` | `npm run test:report` |
| **Wszystkie testy (Unit + Playwright)** | `make test-all` | – |

---

## Struktura Katalogów

```
e2e/
├── fixtures/
│   ├── extension.fixture.ts     # profil, izolacja, logi, zrzuty; mockAnalyzeResult (wynik w service workerze)
│   ├── v3-setup.ts              # strona z cytatami PiS, Gemini z odpowiedziami v3, dziennik zapytań, v3Result()
│   └── mock_polska.html         # strona testowa dla smoke
├── specs/
│   ├── smoke.spec.ts            # wtyczka, werdykt v3, nagłówek (JSON, licznik, pełny ekran), język
│   ├── v3-engine.spec.ts        # cała droga v3, tylko zapytania v3, dawne ustawienia → v3
│   ├── v3-macierz.spec.ts       # silnik w service workerze = wyrocznia macierzy (@macierz)
│   ├── v3-visual.spec.ts        # visual regression panelu
│   ├── popup.spec.ts            # popup bez przełącznika wersji, dawne ustawienia
│   ├── analysis-stop.spec.ts    # Stop, wynik do odświeżenia strony
│   └── fab-position.spec.ts     # przesuwanie i ukrywanie głowy
└── README.md
```
