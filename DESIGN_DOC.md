# DESIGN DOCUMENT: ALGORYTM KONECZNEGO
### *Cyfrowe Narzędzie Analizy Historiozoficznej i Komparatystyki Cywilizacyjnej*

---

## 1. Wprowadzenie i Cel Systemu

**Algorytm Konecznego** to zaawansowany system analityczny oparty na metodzie historiozoficznej profesora Feliksa Konecznego (1862–1949). Narzędzie przekształca teoretyczne monografie badacza w indukcję cyfrową: analizuje dowolny tekst źródłowy (artykuły, ustawy, konstytucje, orzeczenia sądowe, manifesty, transkrypcje) i określa jego profil cywilizacyjny, stopień sakralizacji, supremację ducha, spójność etyczną (Siedem Niewiadomych), wydajność historyczną oraz współmierność Pięciomianu Bytu (Quincunx).

---

## 2. Architektura Wysokiego Poziomu (High-Level Architecture)

System składa się z trzech ściśle zintegrowanych warstw:
1. **Warstwa Klienta (Extension / Frontend Overlay)** – Rozszerzenie przeglądarki Chrome działające w izolowanym Shadow DOM, generujące interaktywny dashboard i wizualizacje.
2. **Warstwa Logiki i Serwera (FastAPI Backend Engine)** – Asynchroniczny silnik w Pythonie parsujący tekst, orchestrator zapytań LLM, walidator schematów Pydantic oraz moduł wyliczania metryk Konecznego.
3. **Warstwa Modelu Językowego i Pamięci (LLM & Data Tier)** – Integracja z Gemini API / Ollama / mockami deterministycznymi oraz baza ClickHouse / SQLite dla statystyk i pamiątek dziejowych.

```mermaid
graph TD
    User([Użytkownik / Przeglądarka]) -->|Zaznaczenie tekstu / Cała strona| Ext[Chrome Extension Content Script]
    Ext -->|Shadow DOM Isolation| UI[Panel Nakładki UI]
    
    Ext -->|POST /analyze JSON payload| Backend[FastAPI Backend Engine :8005]
    
    subgraph Backend Engine
        Parser[Text Extractor & Sanitizer] --> Chunk[Chunker & Prompt Builder]
        Chunk --> Orchestrator[LLM Multi-Prompt Orchestrator]
        Orchestrator --> LLM[Google Gemini API / Ollama Local]
        LLM --> Validator[JSON Schema & Pydantic Validator]
        Validator --> Metrics[Koneczny Historiosophy Math Engine]
        Metrics --> Cache[(ClickHouse / SQLite Cache)]
    end

    Metrics -->|Pełny raport JSON| Ext
    UI -->|Renderowanie| Dash[Dashboard & Quincunx Radar & Stepper Timeline]
    UI -->|Pobierz raport| Download[Eksport JSON]
```

---

## 3. Strumień Przetwarzania Historiozoficznego (Trzy Wersje Silnika i Specyfikacja Kroków)

Przetwarzanie tekstu w silniku analitycznym realizowane jest według założeń naukowej metody Feliksa Konecznego w trzech wyspecjalizowanych profilach wykonawczych: **Mantis** (Pareto 80/20), **Lite** (Szybka Eksploracja) oraz **Full** (Pełna Synteza Historiozoficzna).

```mermaid
flowchart LR
    Input([📄 Tekst Źródłowy]) --> ModeSelect{Wybór Profilu Silnika}
    ModeSelect -->|Mantis Pareto 80/20| MantisFlow[🦗 Mantis: klucz Konecznego s. 234\n13 pytań o fakty + 6 indeksów]
    ModeSelect -->|Lite Szybka Eksploracja| LiteFlow[⚡ Lite: 4 Kroki Główne\nNiskotokenowa orientacja]
    ModeSelect -->|Full Pełna Synteza| FullFlow[🏛️ Full: 5 Kroków Indukcji\n25 Indeksów + 13 Pytań o Fakty]
    MantisFlow --> Synthesis[Synteza Dziejowa & Dashboard UI]
    LiteFlow --> Synthesis
    FullFlow --> Synthesis
```

---

### Szczegółowa specyfikacja kroków dla 3 wersji silnika:

#### 1. 🦗 Wersja Mantis (Drapieżna Modliszka Decyzyjna — Reguła Pareto 80/20)
*Mantis* to ultra-precyzyjny silnik klasyfikacji o najwyższej efektywności zasobowej. Zamiast analizować wszystkie indeksy naraz, wykorzystuje Zasadę Pareto: **20% kluczowych indeksów rozstrzyga ponad 80% przypadków**, redukując zapytania LLM o ~75% i eliminując ryzyko przekroczenia limitów tokenów/minutę (RPM).

**Klasyfikacja 2.0 (wszystkie tryby): klucz Konecznego.** Od wersji 2.0 cywilizację rozstrzyga nie próg pojedynczego indeksu, lecz odpowiedzi modelu na 13 pytań o fakty (z cytatem z tekstu), ułożone tak jak tabela Konecznego (*O wielości cywilizacji*, Kraków 1935, s. 234). Jedno źródło reguł: `shared/koneczny_model.json` (wtyczka: `extension/services/konecznyModel.js`, backend: `backend/koneczny_model.py`; zgodność sprawdza wspólny zestaw przypadków `tests/fixtures/koneczny_model_cases.json`). Gdy tekst nie odpowiada na pytanie, krok bierze odpowiedź z indeksów (oznaczoną „z indeksów”), a gdy i tego brak — „brak danych”.

1. **Krok 1: czy religia obejmuje całe prawo?** Sakralne są tylko dwie cywilizacje (s. 208): **żydowska** (prawo całej wspólnoty) i **bramińska** (kasty). Bez rozstrzygnięcia wariantu → „Sakralna (wariant nierozstrzygnięty)”. Próg indeksu sakralności dla odpowiedzi z indeksów: 0.45 ± 0.02.
2. **Krok 2: supremacja sił duchowych czy fizycznych?** Siły duchowe → **łacińska**, pod warunkami koniecznymi: emancypacja rodziny, odrębne prawo publiczne, prawo publiczne pod etyką.
3. **Krok 3: prawo publiczne odrębne czy wywiedzione z prywatnego?** Odrębne → **bizantyńska**.
4. **Krok 4: ustrój obozowy czy społeczny?** Obozowy → **turańska**.
5. **Krok 5: forma małżeństwa.** Poligamia → **arabska** (cywilizacja NIESAKRALNA w kluczu Konecznego, s. 234); półpoligamia → **chińska**.

Statusy: określona, częściowa (brak części odpowiedzi), mieszanina (odpowiedzi wskazują różne cywilizacje), nieokreślona. Nazwy cywilizacji są terminami teorii Konecznego i opisują metodę ustroju życia zbiorowego, nie współczesne narody ani wyznawców religii. Sam Koneczny nazywa tę systematykę tymczasową („próbowanie systematyki”, s. 211–213, 243–245).

Tryb Mantis różni się od Full tylko liczbą indeksów zadawanych modelowi (mniej zapytań); klucz i pytania o fakty są te same.

```mermaid
flowchart TD
    Start([Tekst]) --> K1{1. Religia obejmuje całe prawo?}
    K1 -- "tak" --> KV{wariant}
    KV -- "wspólnota" --> CivJew["ŻYDOWSKA"]
    KV -- "kasty" --> CivBra["BRAMIŃSKA"]
    KV -- "brak danych" --> CivSac["SAKRALNA (wariant nierozstrzygnięty)"]
    K1 -- "nie" --> K2{2. Supremacja sił}
    K2 -- "duchowych" --> CivLatin["ŁACIŃSKA"]
    K2 -- "fizycznych" --> K3{3. Prawo publiczne}
    K3 -- "odrębne" --> CivByz["BIZANTYŃSKA"]
    K3 -- "z prawa prywatnego" --> K4{4. Ustrój}
    K4 -- "obozowy" --> CivTur["TURAŃSKA"]
    K4 -- "społeczny" --> K5{5. Forma małżeństwa}
    K5 -- "poligamia" --> CivArab["ARABSKA"]
    K5 -- "półpoligamia" --> CivChina["CHIŃSKA"]
```

---

#### 2. ⚡ Wersja Lite (Szybka Eksploracja 4-Krokowa)
Tryb dedykowany natychmiastowej orientacji w profilu tekstu. Łączy analizę 4 kluczowych zagadnień w zaledwie 3–4 promptach LLM:

1. **Krok 1: Weryfikacja Sakralności (`sacrality`)** – weryfikuje uświęcenie instytucji państwowych i prymat norm religijnych.
2. **Krok 2: Czterofilary Supremacji Ducha (`dualism`, `aposteriori`, `family`, `church`)** – bada obecność dualizmu prawnego, empiryzmu prawnego, suwerenności rodziny i niezależności Kościoła.
3. **Krok 3: Spójność Etyczna 7 Generaliów (`generalia`)** – oblicza zagregowaną spójność etyczną (`ethical_coherence_score` w skali 0.0 - 7.0).
4. **Krok 4: Zwięzły Quincunx (`quincunx`)** – orientacyjna weryfikacja obecności i harmonii 5 sfer bytu.

---

#### 3. 🏛️ Wersja Full (Pełna Synteza Historiozoficzna — 5 Kroków Indukcji, 25 Indeksów, 13 Pytań o Fakty)
Kompletne cyfrowe odwzorowanie całokształtu dorobku Feliksa Konecznego. Obejmuje 5 kolejnych kroków indukcyjnych:

```mermaid
flowchart LR
    Input([📄 Tekst Źródłowy]) --> Step1[Krok 1: Indeks Sakralności\n13 Wskaźników]
    Step1 --> Step2[Krok 2: Supremacja Ducha\n12 Indeksów Prawno-Ustrojowych]
    Step2 --> Step3[Krok 3: Szereg Personalistyczny\n7 Generaliów Etyki]
    Step3 --> Step4[Krok 4: Opanowanie Czasu\nChyżość Historyczna]
    Step4 --> Step5[Krok 5: Quincunx Bytu\nWspółmierność 5 Sfer]
    Step5 --> Synthesis[🏛️ Pełna Synteza Historiozoficzna\n& Spektrum 7 Cywilizacji]
```

1. **Krok 1: Indeks Sakralności (`SACRALITY_INDEX` - 13 wskaźników szczegółowych)**:
   - Mierzy stopień uświęcenia prawa i państwa, hierarchię prawa religijnego wobec stanowionego, dogmatyzm kazuistyczny oraz odrzucenie statolatrii i cezaropapizmu.
2. **Krok 2: Supremacja Ducha (Agregacja 12 pod-indeksów ustrojowych)**:
   - Mierzy przewagę sił duchowych nad fizyczną przymusowością w 12 obszarach ustrojowych:
     - **Dualizm Prawny** (`LEGAL_DUALISM_INDEX`)
     - **Pluralizm Źródeł Prawa** (`LAW_SOURCE_PLURALISM_INDEX`)
     - **Prawo Aposterioryczne vs Apriori** (`APOSTERIORI_APRIORI_INDEX`)
     - **Organizm vs Mechanizm Społeczny** (`ORGANISM_MECHANISM_INDEX`)
     - **Personalizm** (`PERSONALISM_INDEX`)
     - **Autonomia i Emancypacja Rodziny** (`FAMILY_LAW_AUTONOMY_INDEX`)
     - **Niezależność Kościoła** (`CHURCH_INDEPENDENCE_INDEX`)
     - **Stabilność Własności Prywatnej** (`PROPERTY_RIGHTS_STABILITY_INDEX`)
     - **Ciągłość Dziedziczenia** (`INHERITANCE_CONTINUITY_INDEX`)
     - **Supremacja Moralności** (`MORALITY_SUPREMACY_INDEX`)
     - **Totalność Moralności Publicznej** (`PUBLIC_MORALITY_TOTALITY_INDEX`)
     - **Odpowiedzialność Urzędnicza** (`ADMINISTRATIVE_RESPONSIBILITY_INDEX`)
3. **Krok 3: Szereg Personalistyczny (Generalia Etyki — 7 Niewiadomych)**:
   - Wylicza wskaźnik spójności etycznej (`ethical_coherence_score` 0.0 - 7.0) oraz diagnozuje **Szereg Personalistyczny** (Cywilizacja Łacińska) vs **Szereg Gromadnościowy** vs **niespójność norm** (wg Konecznego: mieszanka cywilizacyjna).
   - Obejmuje 7 pod-indeksów etycznych:
     - **Personalistyczne Źródło Obowiązku** (`duty_source` - 13 wskaźników)
     - **Motywacja i Bezinteresowność** (`motivation` - 14 wskaźników)
     - **Natura Sprawiedliwości** (`justice_nature` - 16 wskaźników)
     - **Status Sumienia: Autonomia vs Heteronomia** (`conscience_status` - 15 wskaźników)
     - **Opanowanie Czasu i Historyzm** (`time_mastery` - 15 wskaźników)
     - **Ethos Pracy i Uświęcenie** (`work_ethos` - 14 wskaźników)
     - **Odpowiedzialność Osobista**
4. **Krok 4: Chyżość Historyczna (Wydajność Cywilizacyjna)**:
   - Mierzy zdolność zrzeszenia do **kapitalizowania i oszczędzania czasu** dla przyszłych pokoleń, akumulacji dorobku dziejowego oraz uniknięcia powracania do stanu pierwotnego *ab ovo*.
5. **Krok 5: Współmierność Pięciomianu Bytu (Quincunx - 5 Sfer Bytu)**:
   - Matematyczna weryfikacja harmonijnej spójności 5 sfer bytu (Dobro, Prawda, Zdrowie, Dobrobyt, Piękno) wyliczana za pomocą średniej geometrycznej $\sqrt[5]{D \cdot P \cdot Z \cdot Db \cdot Pi}$, mnożnika spójności $Consistency\_Factor$ oraz kary za zwichnięcie hegemonii etyki ($Hegemony\_Penalty$).

---

## 4. Architektura UI Dashboardu i Modułów Wizualnych

Dashboard w nakładce Chrome (`extension/content.js`) jest podzielony na ergonomiczne sekcje informacyjne:

```mermaid
graph TD
    Root["Panel Nakładki Algorytmu Konecznego v1.4.6"]
    
    Root --> Header["Górny Pasek: Tytuł + Wersja + 💾 Zapisz Wyniki + ⛶ Pełny Ekran + Zamknij"]
    Root --> Dash["Koneczny Dashboard"]
    Root --> Tabs["Nawigacja Zakładkowa 1-6"]
    Root --> Details["Widoki Szczegółowe Zakładek z Kartami Akordeonowymi"]

    subgraph SG_Dash["Dashboard Podsumowujący"]
        Dash --> R1["Rząd 1: Cywilizacja<br/>Chipy + Spektrum Wpływów + Moduł Drzew (5 Zakładek) + Zaawansowanie Zrzeszenia"]
        Dash --> R2["Rząd 2: Prawo<br/>Dualizm vs Monizm Państwowy/Prywatny/Sakralny"]
        Dash --> R3["Rząd 3: Religia<br/>Uniwersalna / Plemienna / Sakralna / Kastowa / Świecka"]
        Dash --> R4["Rząd 4: Cele Społeczeństwa<br/>Spoza Walki o Byt / Ustrój Obozowy / Machina / Formalizm"]
        Dash --> R5["Rząd 5: Emancypacja Rodziny<br/>Monogamia i Własność / Ustrój Rodowy / Poligamia / Statolatria"]
        Dash --> Kpi["5 Boksów KPI Kroków 1-5"]
        Dash --> Radar["Pajęczyna Quincunxa 5 Sfer + 6 Kart Statusu"]
    end

    subgraph SG_Trees["Moduł Drzew Decyzyjnych (5 Zakładek w Rzędzie 1)"]
        R1 --> DTab1["Zakładka 1: 🌿 Drzewo Decyzyjne Mantis<br/>Algorytm Pareto 80/20 & Bramki Informacyjne"]
        R1 --> DTab2["Zakładka 2: 🏛️ Schemat Feliksa Konecznego<br/>Klasyczny Podział od Cech Najwyższej Wagi / Ducha"]
        R1 --> DTab3["Zakładka 3: 🧬 Metoda Odwrotna Konecznego<br/>Od Ustroju Rodowego ku Emancypacji Sił Duchowych"]
        R1 --> DTab4["Zakładka 4: ⏳ Stosunek do Czasu Konecznego<br/>Od Czasomiernictwa do Historycyzmu i Chyżości Dziejowej"]
        R1 --> DTab5["Zakładka 5: ⚖️ Cechy Łączące i Dzielące<br/>Systematyka Feliksa Konecznego z Pionem Łacińskim"]
    end

    subgraph SG_Steps["Zaawansowanie Cywilizacyjne Zrzeszenia - Mountain Climber Steps"]
        R1 --> M6["Poziom 06: Naród Organiczny - 100%"]
        R1 --> M5["Poziom 05: Personalizm i Dualizm - 91%"]
        R1 --> M4["Poziom 04: Emancypacja Rodziny - 82%"]
        R1 --> M3["Poziom 03: Pętla Monizmu - 73%"]
        R1 --> M2["Poziom 02: Ród Imienny - 64%"]
        R1 --> M1["Poziom 01: Etap przedrodowy - 55%"]
        R1 --> SDetail["Interaktywny Panel Szczegółów Szczebla"]
    end
```

---

## 5. Matryca Klasyfikacji Cywilizacji i Ustrojów

Poniższa tabela przedstawia, jak algorytm odwzorowuje typy ustroju z teorii Konecznego. Kolumny opisują strukturę prawną i społeczną w ujęciu tej teorii; nie są ocenami wartościującymi ani opisem współczesnych narodów czy wyznawców religii. Wynik niski na skali „zgodności z modelem łacińskim” oznacza inny model, a nie gorszy.

| Typ (wg Konecznego) | Supremacja Ducha | Sakralność | Prawo | Religia a państwo | Rodzina i majątek | Czas |
| :--- | :---: | :---: | :--- | :--- | :--- | :--- |
| **Łacińska** | Wysoka (>50%) | Niska (<30%) | **Dualizm prawny** (prywatne + publiczne) | Religia niezależna od państwa | Monogamia, własność indywidualna | Historyzm, era liniowa |
| **Bizantyńska** | Niska (<45%) | Niska | **Monizm prawa publicznego** | Religia powiązana z państwem | Rodzina regulowana przez administrację | Era, prawo stanowione |
| **Turańska** | Bardzo niska (<30%) | Niska | **Monizm prawa prywatnego władcy** | Religia poza porządkiem prawnym | Ustrój obozowy | Czas bieżący |
| **Arabska** (niesakralna, s. 234) | Niska (siły fizyczne) | Niska | **Prawo publiczne wywiedzione z prywatnego**, ustrój społeczny | Władza poddana zwierzchnictwu Koranu | Poligamia, ustrój rodowy | Era |
| **Sakralna wspólnotowo-rodowa** (żydowska) | — | Wysoka (>50%) | **Monizm prawno-sakralny**, zasięg wspólnotowy | Prawo religijne wspólnoty | Tradycja rodowa | Kalendarz religijny |
| **Sakralna kastowa** (bramińska) | Niska | Wysoka | **Monizm kastowo-rytualny** | Porządek kastowy | Ustrój rodowo-wielorodzinny | Czas cykliczny |
| **Chińska** | Niska | Niska | **Monizm etykietalno-rodowy** | Kult przodków, rytuał | Ustrój rodowy | Czas cykliczny |


---

## 6. Model Danych Wyjściowych (JSON Schema Export) i Odwzorowanie w Dashboardzie UI

Przycisk **`💾 Zapisz wyniki`** w nagłówku wtyczki (`extension/content.js`) generuje i pobiera pełny plik raportu JSON. Struktura eksportu odzwierciedla całościowy stan analityczny i wizualny dashboardu:

### 6.1. Pełna Struktura Pliku JSON (Export Payload)

```json
{
  "meta": {
    "aplikacja": "Algorytm Konecznego - Analiza Cywilizacyjna",
    "metoda": "Historiozoficzna metoda Feliksa Konecznego",
    "wersja": "1.4.6",
    "data_analizy": "2026-10-18T19:45:00.000Z",
    "url": "https://pl.wikipedia.org/wiki/Rzeczpospolita",
    "tytuł_strony": "Rzeczpospolita Obojga Narodów"
  },
  "klasyfikacja_dashboard": {
    "cywilizacja_główna": "Łacińska",
    "diagnoza_cywilizacyjna": "Dominacja norm personalistycznych i dualizm prawny",
    "sakralność": 0.08,
    "supremacja_ducha": 0.88,
    "etyka_7_generaliów": 6.8,
    "diagnoza_generaliów": "SZEREG PERSONALISTYCZNY (Cywilizacja Łacińska)",
    "chyżość_historyczna_oponowanie_czasu": 0.85,
    "quincunx_pięciomian_bytu": 0.92,
    "diagnoza_quincunxa": "PEŁNIA CYWILIZACJI ŁACIŃSKIEJ (Harmonia 5/5 sfer Pięciomianu pod przodownictwem Etyki)"
  },
  "kategorie_pięciomianu_quincunx": {
    "dobro": 0.95,
    "prawda": 0.92,
    "zdrowie": 0.84,
    "dobrobyt": 0.88,
    "piekno": 0.82
  },
  "surowe_oceny_indeksów": {
    "sacrality_scores": {
      "theocratic_authority": { "score": 0.05, "rationale": "Władza oparta na elekcji i prawie ziemskim" },
      "sacral_monism": { "score": 0.10, "rationale": "Rozdział sfery sacrum i profanum" }
    },
    "spirit_scores": {
      "legal_dualism": { "score": 0.95, "rationale": "Neminem captivabimus nisi iure victum" }
    },
    "generalia_scores": {
      "duty_source": { "score": 1.0 },
      "motivation": { "score": 0.95 }
    },
    "quincunx_scores": {
      "good_above_force": { "score": 0.95 },
      "natural_truth": { "score": 0.90 }
    }
  },
  "pełne_dane_wynikowe": {
    "mode": "mantis",
    "primary_civilization": "Łacińska",
    "civilization_diagnosis": "Dominacja norm personalistycznych i dualizm prawny",
    "mantis_gates": [
      {
        "gate": 1,
        "name": "Bramka 1: Sakralność vs Świeckość (SACRALITY_INDEX)",
        "score": 0.08,
        "decision": "Ścieżka Świecko-Rozumowa (Łacińska / Bizantyńska / Turańska)"
      },
      {
        "gate": 2,
        "name": "Bramka 2: Dualizm vs Monizm Prawa (LEGAL_DUALISM_INDEX)",
        "score": 0.92,
        "decision": "Dualizm Prawny -> Cywilizacja Łacińska (Prymat etyki i prawa prywatnego)"
      }
    ],
    "sacrality_score": 0.08,
    "spirit_supremacy_score": 0.88,
    "legal_dualism_score": 0.92,
    "law_source_pluralism_score": 0.85,
    "aposteriori_apriori_score": 0.82,
    "organism_mechanism_score": 0.90,
    "personalism_score": 0.94,
    "family_law_autonomy_score": 0.86,
    "church_independence_score": 0.89,
    "property_rights_stability_score": 0.88,
    "inheritance_continuity_score": 0.84,
    "morality_supremacy_score": 0.91,
    "public_morality_totality_score": 0.87,
    "administrative_responsibility_score": 0.80,
    "duty_source_personalistic_score": 0.92,
    "motivation_altruism_score": 0.89,
    "justice_equity_score": 0.95,
    "conscience_autonomous_score": 0.93,
    "time_mastery_history_score": 0.85,
    "work_ethos_sanctification_score": 0.88,
    "ethical_coherence_score": 6.8,
    "quincunx_coherence_score": 0.92,
    "history_stats": {
      "total_runs": 3,
      "avg_quincunx": 0.90
    }
  }
}
```

### 6.2. Odwzorowanie Modelu Danych w Komponentach Dashboardu UI

Dane zawarte w obiekcie eksportu zasilają poszczególne panele wizualne nakładki wtyczki:

1. **Główny Banner Wyniku i Kwalifikacji**:
   - `cywilizacja_główna` oraz `diagnoza_cywilizacyjna` determinują motyw kolorystyczny, ikonę zrzeszenia oraz główny nagłówek raportu.
2. **Pasek Spektrum Cywilizacyjnego**:
   - Wylicza procentowy udział wpływów 7 cywilizacji w badanym tekście (np. 88% Łacińska, 8% Bizantyńska, 4% Turańska) na podstawie wag pod-indeksów.
3. **Drabina Zaawansowania Cywilizacyjnego Zrzeszenia (Poziomy 01–06)**:
   - Wizualizuje etapy rozwoju zrzeszenia w modelu Konecznego, od etapu przedrodowego po personalizm i naród:
     - **Poziom 01: Etap przedrodowy** – brak nazwisk dziedzicznych i utrwalonej genealogii.
     - **Poziom 02: Ród Imienny** – ukształtowanie tożsamości rodowej, kult przodków.
     - **Poziom 03: Pętla Monizmu / Cezaryzmu** – próba wchłonięcia rodu przez machinę państwową / władcę.
     - **Poziom 04: Emancypacja Rodziny** – indywidualna własność majątkowa, monogamia dożywotnia.
     - **Poziom 05: Personalizm** – emancypacja osoby ludzkiej, prymat sumienia, dualizm prawny.
     - **Poziom 06: Naród** – dobrowolne zrzeszenie nadrzędne złączone wspólnym etosem i kulturą duchową.
4. **Matryca Czwórmianu Ustrojowego i Klasyfikacji Cywilizacyjnej (Interaktywne Przyciski Info ℹ️)**:
   - Każda z 5 sekcji dashboardu posiada dedykowany przycisk `ℹ Info` na aktywnym chipie wyniku oraz w nagłówku sekcji (`ℹ Dlaczego ten wynik?`):
     - **Sekcja 1: Cywilizacja** (`civ`): Łacińska, Bizantyńska, Turańska, Chińska, Arabska, Żydowska, Bramińska, Sakralna (wariant nierozstrzygnięty), Nieokreślona, Mieszanina cywilizacyjna — rozstrzygane kluczem Konecznego (s. 234).
     - **Sekcja 2: Prawo** (`legal`): `Dualizm Prawny` vs `Monizm Prawa Publicznego` (państwowy) vs `Monizm Prawa Prywatnego` (władcy) vs `Monizm Sakralny`.
     - **Sekcja 3: Religia** (`rel`): `Uniwersalna (Etyczna)` vs `Plemienna / Narodowa` vs `Państwowa / Sakralna` vs `Kastowa` vs `Areligijność / Świeckość`.
     - **Sekcja 4: Cele Społeczeństwa** (`goal`): `Spoza Walki o Byt (Naród & Osoba)` vs `Walka o Byt (Ustrój Obozowy)` vs `Machina Państwowa (Biurokracja)` vs `Formalizm / Rytuał` vs `Kultywowanie Rodu`.
     - **Sekcja 5: Emancypacja Rodziny** (`fam`): `Pełna Emancypacja (Monogamia i Własność Indywidualna)` vs `Klany Rodowe` vs `Poligamia / Brak Emancypacji` vs `Statolatria / Kolektywizm`.
   - **Interaktywny Popover Analityczny (Hover / Click Pinning)**:
     - Wyświetla pełne historiozoficzne uzasadnienie wg prof. Feliksa Konecznego.
     - **Kryterium Rozróżniające (Kontrastowe):** jednoznacznie wyjaśnia, dlaczego przypisano badaną cywilizację, a nie inną konkurującą (np. dlaczego żydowska, a nie bramińska – prawo sakralne wspólnoty vs. porządek kastowy; dlaczego Łacińska, a nie Bizantyńska – nienaruszalny dualizm prawa prywatnego i personalizm vs. omnipotencja państwa i etatyzm; dlaczego nie sakralna itd.).
     - Wskazuje **najbardziej dominujący wskaźnik** w analizowanym tekście wraz z jego wynikiem (%) oraz uzasadnieniem LLM.
     - Podaje **dokładnie 2 faktyczne, dosłowne cytaty źródłowe (verbatim) z badanego tekstu w estetyce NotebookLM**: długie, wielozdaniowe fragmenty tekstu z kontekstem źródłowym, plakietkami dowodowymi i historiozoficznym uzasadnieniem korelacji.
5. **Karty Kroku 1 do 5 (Wskaźniki Szczegółowe)**:
   - Wyświetlają kafelki metryczne: Sakralność (`sakralność`), Supremacja Ducha (`supremacja_ducha`), Generalia Etyki (`etyka_7_generaliów`), Chyżość Historyczna (`chyżość_historyczna_oponowanie_czasu`) oraz Quincunx (`quincunx_pięciomian_bytu`).
6. **Pajęczyna Quincunxa (Wykres Radarowy SVG)**:
   - Dynamiczny pięciokąt rozpięty na osiach: Dobro, Prawda, Zdrowie, Dobrobyt, Piękno, obrazujący harmonię Pięciomianu Bytu.

---

## 7. Testy i Walidacja Jakościowa

Projekt utrzymuje 100% pokrycia kluczowych scenariuszy historycznych testami jednostkowymi (`pytest tests/unit`):
- `test_poland_wikipedia_scenario`: Weryfikacja cywilizacji łacińskiej, wysokiej supremacji ducha i dualizmu prawnego dla tradycji Rzeczypospolitej.
- `test_taliban_wikipedia_scenario`: Weryfikacja monizmu sakralnego i cywilizacji arabsko-sakralnej dla teokracji szariatu.
- `test_prl_scenario`: Weryfikacja przypisania totalitarnego państwa komunistycznego do cywilizacji bizantyńsko-turańskiej i monizmu państwowego (zamiast łacińskiej).
- `test_france_2026_laicite_scenario`: Weryfikacja ustroju laickiego i rozdzielności prawa świeckiego.
- `test_polona_digital_library_scenario`: Test ekstrakcji i analizy druków ulotkowych i zdigitalizowanych zasobów dziedzictwa.
