# Algorytm Konecznego
Narzędzie badawczo-edukacyjne oparte na historyczno-filozoficznej metodzie porównawczej prof. Feliksa Konecznego (1862–1949). Teoria cywilizacji Feliksa Konecznego w formie aplikacji i wtyczki do przeglądarki która podda analizie dowolnie wybrany tekst. Wyświetli ocenę metody cywilizacyjnej.

![Analiza Algorytmem Konecznego v3.1.0 - wynik analizy „Polska” z kilkoma źródłami na dział: werdykt, kolumna źródeł każdego działu i przewagi cywilizacji w działach](docs/zrzuty/zrodla-dzialow/polska-wynik-ze-zrodlami.png)
![Analiza Algorytmem Konecznego v3.1.0 - analiza Wikipedii „Polska” z własnymi źródłami do każdego działu (Konstytucja, kodeksy, Konkordat, ustawy z ISAP): działy w kolejce, gotowe działy z liczbą odpowiedzi z cytatem](docs/zrzuty/zrodla-dzialow/polska-dzialy-w-toku.png)
![Analiza Algorytmem Konecznego v3.0.0 - wynik na artykule Wikipedii „Polska”: przewagi cywilizacji w działach, ścieżka diagramu przepływu i odpowiedzi tekstu](docs/zrzuty/czarno-zolty/wynik.png)
![Analiza Algorytmem Konecznego v3.0.0 - analiza w toku: postęp 7 wyznaczników i zapytania do Gemini](docs/zrzuty/czarno-zolty/analiza-w-toku.png)
![Analiza Algorytmem Konecznego v3.0.0 - wynik na PDF „Dzieje Polski za Piastów” (413 stron): mieszanka z przewagą cywilizacji turańskiej, przewagi w działach i ścieżka diagramu](docs/zrzuty/czarno-zolty/wynik-dzieje-polski-pdf.png)

## Start

Wtyczka działa w przeglądarce i łączy się z modelem Gemini.

### 1. Stwórz konto na Google AI i pobierz darmowy klucz API
1. Sciągnij pliki repozytorium na dysk (zakładka 'Code', kliknij zielony przycisk 'Code', potem 'Download ZIP')
1. Wejdź na stronę [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Zaloguj się swoim zwykłym kontem Google (Gmail)
3. Kliknij niebieski przycisk **Create API key** (Utwórz klucz API)
4. Skopiuj wygenerowany ciąg znaków (to Twój klucz API — zachowaj go, wkleisz go w kroku 3). *(Klucz jest bezpłatny i służy do łączenia się ze sztuczną inteligencją Gemini).*

### 2. Zainstaluj wtyczkę w Chrome / Edge / Brave
1. Uruchom przeglądarkę, otwórz stronę `chrome://extensions/` w przeglądarce
2. Włącz suwak **Tryb dewelopera** (w prawym górnym rogu)
3. Kliknij przycisk **Załaduj rozpakowane** (Load unpacked) i wskaż katalog `extension/` z tego repozytorium

### 3. Wklej klucz API w opcjach wtyczki
1. Kliknij ikonę wtyczki **Koneczny Civilization Analyzer** na pasku rozszerzeń przeglądarki (obok paska adresu).
2. Wklej swój klucz w polu **Klucz Gemini API** i kliknij **Zapisz konfigurację**.

### 4. Znajdź tekst i kliknij głowę profesora
1. Otwórz dowolny artykuł lub stronę w przeglądarce, np. w Wikipedii:
   - [Law of Russia](https://en.wikipedia.org/wiki/Law_of_Russia)
   - [Polska](https://pl.wikipedia.org/wiki/Polska)
   - [German Confederation](https://en.wikipedia.org/wiki/German_Confederation)
   - lub dowolny dokument PDF
2. Kliknij **portret prof. Feliksa Konecznego** w prawym dolnym rogu strony. Otworzy się lista 7 działów (samo otwarcie nic nie wysyła).
3. Opcjonalnie dodaj do działu własne źródła: link do strony albo PDF, albo wklejony tekst. Dla frazy „Polska” wtyczka podpowiada po 3 akty prawne z ISAP na dział. Kliknij **Zapisz**, potem **Start** przy dziale albo **Analizuj wszystkie**.
4. Gotowy dział rozwiniesz zielonym przyciskiem „N z M z cytatem”, zanim skończą się inne. Po 7 działach panel pokazuje dashboard cywilizacyjny z kolumną źródeł.

<details>
<summary><b>Quick Start Guide (English)</b></summary>

### Quick Start (4 simple steps)

The extension runs directly in your browser (Direct Chrome Mode) and connects to the Gemini model.

#### 1. Create a Google AI account and get a free API key
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Sign in with your standard Google account (Gmail). If it's your first time, accept the terms of service.
3. Click the blue **Create API key** button.
4. Copy the generated key string (keep it handy — you will paste it in Step 3). *(The key is completely free and used to communicate with Gemini AI).*

#### 2. Install the extension in Chrome / Edge / Brave
1. Navigate to `chrome://extensions/` in your browser.
2. Enable the **Developer mode** toggle in the top-right corner.
3. Click **Load unpacked** and select the `extension/` directory from this repository.

#### 3. Paste the API key into the extension options
1. Click the **Koneczny Civilization Analyzer** icon in your browser toolbar (next to the address bar).
2. Paste your API key into the **Gemini API Key** field and click **Save Configuration**.

#### 4. Find any text and click the Professor's portrait
1. Open any article or page in your browser, for example on Wikipedia:
   - [Law of Russia](https://en.wikipedia.org/wiki/Law_of_Russia)
   - [Polska](https://pl.wikipedia.org/wiki/Polska)
   - [German Confederation](https://en.wikipedia.org/wiki/German_Confederation)
   - or any PDF document
2. Click the floating **portrait of Prof. Feliks Koneczny** in the bottom-right corner of the page. A list of the 7 sections opens (opening sends nothing).
3. Optionally add your own sources to a section: a link to a page or PDF, or pasted text. Click **Zapisz** (Save), then **Start** on a section or **Analizuj wszystkie** (Analyse all).
4. Open a finished section with its green „N z M z cytatem” button while others run. After all 7 sections the panel shows the civilizational dashboard with a sources column.

</details>

---

<details>
<summary><b>Jak działa analiza (algorytm 3.0)</b></summary>

Wtyczka ma jeden silnik: v3, oparty na macierzy v3.0 (131 stwierdzeń × 7 cywilizacji, 82 weta; `docs/v3/dane/stwierdzenia.json`).

1. **Pytania do tekstu:** service worker wysyła do Gemini 131 pytań w 7 porcjach (po jednej na wyznacznik: trójprawo, prawo publiczne i prywatne, quincunx, etyka w życiu publicznym, siły duchowe, ustrój, czas). Każda odpowiedź to T / F / P / ? z cytatem i stroną.
2. **Weryfikacja cytatów (S-01):** odpowiedź, której cytatu nie ma w tekście strony, staje się „?”.
3. **Klasyfikator v3:** rysunek 1 wybiera kandydata, rysunek 2 sprawdza jego weta; przy złamanym wecie wynik to „mieszanka z przewagą” (`docs/v3/diagram/przeplyw.md`).
4. **Panel:** werdykt (cywilizacja, status, złamane weta), przewagi cywilizacji w działach, ścieżka diagramu przepływu i cztery szuflady odpowiedzi z cytatami.

Specyfikacja: [docs/v3/docs-index.md](docs/v3/docs-index.md).

> Nazwy cywilizacji to terminy teorii Konecznego (lata 30. XX w.) opisujące typy ustroju prawnego. Nie opisują współczesnych narodów ani wyznawców religii, a inny wynik oznacza inny model, nie gorszy.

</details>

<details>
<summary><b>Testy automatyczne (Playwright E2E & Unit)</b></summary>

Automatyzacja w TypeScript (`e2e/`). Testy uruchamiamy lokalnie; CI na GitHubie (`.github/workflows/ci.yml`) startuje tylko ręcznie, na żądanie:
- **Powtarzalność:** czyste profile tymczasowe bez blokad.
- **Wznawianie:** `make test-resume` (wznawia tylko nieudane testy).
- **Diagnostyka:** logi ze znacznikami czasu, zrzuty ekranu, HTML Shadow DOM i trace.
- **Polecenia:**
  - `npm run test:pyramid` – cała piramida (macierz v3, unit, integration, e2e)
  - `npm run test:v3` – testy specyfikacji i silnika v3
  - `make test-smoke` – szybki test wtyczki
  - `make test-logs` – uruchomienie z logami zdarzeń na żywo
  - `make test-resume` – wznowienie od błędu (`--last-failed`)
  - `make test-repeat` – 3 cykle powtórzeń (stabilność)
  - `make test-ui` – interfejs graficzny Playwright
  - `make test-trace` – generowanie `trace.zip`
  - `make test-report` – raport HTML
  - `make test-all` – testy jednostkowe + E2E

Szczegóły: [e2e/README.md](e2e/README.md).

</details>
