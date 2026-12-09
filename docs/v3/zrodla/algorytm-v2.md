# Algorytm Konecznego w aplikacji — opis implementacji (materiał do audytu)

Stan: kopia `/home/user/a3` (main, model `version: "2.0.0"`). Opis tego, co kod **robi**, bez oceny zgodności z Konecznym. Odesłania `plik:linia` względem `/home/user/a3/`.
Weryfikacja wykonana przy pisaniu: (1) `python3 scripts/sync_koneczny_model.py --check` → zgodne (blok danych w `konecznyModel.js` = `shared/koneczny_model.json`); (2) 20 000 losowych zestawów faktów + 5 000 losowych zestawów Quincunxa przepuszczonych przez `backend/koneczny_model.py` i `extension/services/konecznyModel.js` → 0 różnic w `classify`, `similarity`, `development_stage`, `dashboard_rows`, `quincunx`; (3) zrzut promptów backendu (z atrapą wywołania Gemini). W kopii `a3` brak katalogu `tests/` (np. `tests/fixtures/koneczny_model_cases.json`, na który powołują się `backend/koneczny_model.py:6` i `konecznyModel.js:6`); istnieje w `/home/user/algorytm_konecznego/tests/fixtures/`.

---

## 1. Przepływ danych

### 1.1 Wejście i wybór ścieżki
- Treść strony (`extractCleanText()`) albo `pdf_url` → `extension/content.js:1976-1992`. Tryb analizy `config.analysisMode` (domyślnie `'mantis'`, `content.js:1981`, `popup.js:99`); `target_indices` wysyłane tylko w trybie `full` (`content.js:1985,1991`).
- Wybór ścieżki: `useDirectMode = executionMode === 'direct' || (!executionMode && apiKey)` (`content.js:1994-1995`; popup domyślnie `'direct'`, `popup.js:93`).
  - **Ścieżka A — rozszerzenie (JS, „chrome-direct”)**: port `koneczny-analyze` → `extension/background.js:20-58`.
  - **Ścieżka B — backend (Python, FastAPI)**: `POST {backendUrl}/api/analyze` (domyślnie `http://localhost:8005`, `content.js:1969,2053`) → `backend/main.py:100-169`.
- Niezależnie od ścieżki dashboard **ponownie liczy model po stronie klienta**: `KM.analyze(data)` (`content.js:3465`), przy czym `civ_key` z serwera ma pierwszeństwo (`content.js:3468`), a fakty z `koneczny_facts_resolved` (`konecznyModel.js:1128-1142`).

### 1.2 Co robi LLM
LLM (Gemini; opcjonalnie Ollama tylko w backendzie) zwraca **wyłącznie** dwie rzeczy:
1. **Oceny wskaźników** 0.0–1.0 (lub −1.0 = brak danych) + `explanation` + `news_examples` dla każdego wskaźnika indeksu (schemat `indicator_item`, `backend/analyzer.py:44-52`; `INDICATOR_ITEM_SCHEMA`, `extension/services/prompts.js:11-29`). Jedno zapytanie na indeks.
2. **Odpowiedzi na 13 pytań faktowych** (`koneczny_facts`) z enumem dozwolonych odpowiedzi, cytatami `evidence_quotes` i `explanation` (`shared/koneczny_model.json:17-191`; schemat `backend/koneczny_model.py:438-451`, `konecznyModel.js:1103-1121`).

Modele i parametry:
- Backend: `config.GEMINI_MODELS` = `gemini-3.6-flash, gemini-3.5-flash, gemini-3.5-flash-lite, gemini-3.1-pro-preview, gemini-3-flash-preview, gemini-3-pro-preview, gemini-flash-latest, gemini-pro-latest` (`backend/config.py:17-26`), `temperature 0.1`, `maxOutputTokens 8192`, `responseSchema` (`analyzer.py:203-212`); rotacja kluczy/modeli przy 429/404/400/403/5xx (`analyzer.py:216-293`). Ollama gdy `LLM_PROVIDER=ollama` lub klucz zawiera „ollama”, domyślny model `glm-5.2` (`config.py:29-31`, `analyzer.py:177-183`). Równolegle 2 wątki (1 dla Ollamy) (`analyzer.py:2209-2211`).
- Rozszerzenie: `GEMINI_MODELS` w innej kolejności — pierwszy `gemini-3-flash-preview` (`extension/services/geminiClient.js:6-15`), `temperature 0.1`, bez limitu tokenów (`geminiClient.js:113-120`), współbieżność 2 (`background.js:38`).

Prompty:
- **Backend**: dla każdego indeksu osobny `sys_inst_*` („Jesteś ekspertem historiozofii Feliksa Konecznego. Skala 0.0–1.0 mierzy zgodność z modelem łacińskim w ujęciu Konecznego; niski wynik oznacza inny model cywilizacyjny, a nie gorszy…”, np. `analyzer.py:914, 937, 959, 981, 1003, 1025, 1046, 1068, 1089, 1110, 1131, 1152, 1227, 1305, 1420, 1479, 1548, 1620, 1712, 1801, 1871, 1937, 2009, 2063, 2117`) + `prompt_*` z „Kontekstem metodologicznym Konecznego”: `indices_context[:3000]` (generalia `[:3500]`, `analyzer.py:1433`) + fragmenty RAG + pełny tekst. Większość schematów ma dodatkowe pola `*_news_1..3`, `*_justification`. Pytania faktowe: osobne zapytanie (`analyzer.py:2192-2203`).
- **Rozszerzenie**: jeden wspólny `KONECZNY_SYSTEM_BASE` (`prompts.js:31-45`) + krótki prompt per indeks: tytuł, „Kryterium: {focus}”, lista kluczy wskaźników, nota polaryzacji, tekst (`prompts.js:415-440`). Bez RAG i bez plików `indices/`. Fakty: `buildFactsTask` (`prompts.js:467-484`).

### 1.3 Co liczy kod deterministycznie (identycznie w obu ścieżkach)
`backend/analyzer.py:295-474` ≡ `extension/services/konecznyEngine.js:69-234`; model: `backend/koneczny_model.py` ≡ `extension/services/konecznyModel.js:603-1170`.
1. **Odwrócenie polaryzacji** 25 kluczy ujemnych: `x → round(1−x, 3)`, oryginał w `raw_score`, flaga `inverted` (idempotentne) (`koneczny_model.py:56-82`, `konecznyModel.js:645-677`).
2. **Wynik indeksu** = średnia arytmetyczna wskaźników z oceną ≥ 0; brak → −1.0 (`analyzer.py:304-316`, `konecznyEngine.js:20-34`). Brak wag.
3. **Supremacja ducha** = średnia 12 indeksów (≥0), zaokr. 2 miejsca (`analyzer.py:339-347`, `konecznyEngine.js:95-113`).
4. **Generalia** (`generalia_scores`, 7 pojęć) → `ethical_coherence_score = średnia×7`; seria: ≥6/7 personalistyczna, ≤2/7 gromadnościowa, pomiędzy „both” → `mixture_alert=true`; <4 pojęć → „Za mało danych” (`koneczny_model.py:423-435`, `analyzer.py:348-371`).
5. **Czas**: `time_mastery_efficiency_score` = średnia indeksu; diagnoza ≥0.65 / ≥0.35 / ≥0 (`analyzer.py:376-385`, `konecznyEngine.js:145-155`); etap czasu z faktu `time_stage`.
6. **Quincunx** (sekcja 3.6).
7. **Fakty** (`resolve_facts`): odpowiedź z tekstu ≠ `no_data` ma pierwszeństwo, inaczej reguła zapasowa z indeksów (`origin: 'indices'`) (`koneczny_model.py:169-178`, sekcja 3.2).
8. **Klasyfikacja**, **podobieństwo do profili**, **kroki rozwoju**, **wiersze dashboardu** (`apply_koneczny_classifier`, `analyzer.py:494-517` ≡ `applyKonecznyClassifier`, `konecznyEngine.js:273-297`).

### 1.4 Rozbieżności backend (Python) vs rozszerzenie (JS)
Funkcje modelu (klasyfikator, podobieństwo, drabina, Quincunx, generalia, polaryzacja) — **zgodne 1:1** (test powyżej). Różnice dotyczą wejścia LLM i trybów:

| # | Backend | Rozszerzenie |
|---|---|---|
| R1 | Kontekst `indices_context[:3000]`: pliki `indices/*` sortowane alfabetycznie, każdy ucięty do 2000 zn. (`analyzer.py:72-80`), potem całość do 3000 zn. → do **każdego** promptu trafia tylko `ADMINISTRATIVE_RESPONSIBILITY_INDEX` i początek `APOSTERIORI_APRIORI_INDEX` (sprawdzone; całość kontekstu ma 45 275 zn.). Plus RAG z ChromaDB (`analyzer.py:887-894`, `rag.py:176-227`; katalog `books/` nie istnieje w kopii). | Brak plików `indices/` i RAG; tylko `focus` z `INDEX_DEFINITIONS` (`prompts.js:81-363`). |
| R2 | Nota polaryzacji dopinana tylko, gdy schemat ma **jedną** właściwość (`analyzer.py:2180-2191`). `family_law_autonomy_scores` ma 5 właściwości (`analyzer.py:520-558`) → **nota o `polygamy_exists` i 4 innych kluczach ujemnych NIE trafia do promptu**, a silnik i tak odwraca te oceny. Noty dostają: sacrality(brak ujemnych), dualism (tylko A_VS_B), pluralism, aposteriori, organism, personalism. | Nota dla każdego indeksu z kluczami ujemnymi, także rodziny (`prompts.js:421-428, 452-464`). |
| R3 | Biegun sakralności nieokreślony w promptach: `sys_inst_1` mówi tylko „Skala… mierzy zgodność z modelem łacińskim” (`analyzer.py:914`), a klucze `sacrality_scores` opisują obecność cech sakralnych (wysoka = sakralne). `SACRALITY_INDEX` nie mieści się w 3000 zn. kontekstu. | `focus` definiuje: „1.0 = religia stanowi całość prawa… 0.0 = … to NIE oznacza braku religii” (`prompts.js:85`); jednocześnie `KONECZNY_SYSTEM_BASE` pkt 0 („zgodność z modelem łacińskim”, `prompts.js:42`) — sprzeczne wskazówki w tym samym zapytaniu. |
| R4 | Generalia: „wartości binarne 1.0 … lub 0.0” (`analyzer.py:1429`). | Generalia ciągłe 0.0–1.0 (`prompts.js:244`). |
| R5 | Fakty pytane w mantis/lite/full bez `target_indices`; przy `target_indices` `include_facts=False`, ale klasyfikator **i tak działa** (na regułach zapasowych) (`main.py:146-148`, `analyzer.py:473`). | Przy `targetIndices` brak faktów i brak klasyfikatora (`background.js:46-50`, `prompts.js:442-444`); UI i tak liczy klasyfikację z indeksów (`content.js:3465`). |
| R6 | Brak/nieznany `mode` → **lite** (`main.py:150-151`); `full` bez celów → wszystkie flagi `INDEX_DEV_FLAGS` (23 zapytania indeksowe + fakty) (`analyzer.py:15-42, 2140-2176`). | Domyślnie **mantis** (`background.js:20`, `prompts.js:387,403`); `full` → wszystkie 24 definicje (`prompts.js:409`). |
| R7 | PDF: tekst z pierwszych 15 stron przez PyMuPDF (`main.py:104-114`). | PDF wysyłany multimodalnie do Gemini w całości (`background.js:37`). |
| R8 | Lista i kolejność modeli Gemini inna (R. 1.2); Ollama dostępna. | Tylko Gemini. |

Tryby (oba): `mantis/jmantis` = sacrality, dualism, church, conscience_status, personalism, public_morality (`analyzer.py:682`, `prompts.js:62-69`); `lite` = sacrality, dualism, aposteriori, family, church, generalia, quincunx (`analyzer.py:698`, `prompts.js:71-79`); `spirit` rozwija się do 12 indeksów (`analyzer.py:2145-2148`, `prompts.js:392-395`). Nazwa „Mantis/Pareto 80/20” jest już tylko etykietą — klasyfikacja jest wspólna (`analyzer.py:683`).

---

## 2. Indeksy (25 plików `indices/`) i punktacja

Wspólne zasady: skala 0.0–1.0, −1.0 = brak danych (pomijane); wynik indeksu = **nieważona średnia** wskaźników (`analyzer.py:304-316`). Kierunek: 1.0 = biegun „łaciński”/opisany w nazwie indeksu, z wyjątkiem **sakralności (1.0 = sakralne)**. Klucze `A_VS_B`: 1.0 = przeważa A (nota `koneczny_model.py:465-466`). Wskaźniki ujemne (lista `shared/koneczny_model.json:398-434`) odwracane `1−x`. Pliki `indices/*` to kwestionariusze opisowe — w JS nieużywane, w backendzie tylko jako ucięty kontekst (R1); **faktycznie oceniane są klucze ze schematów**, których liczba nie zawsze równa się liczbie pytań w pliku.

| Plik indeksu | Klucz LLM → wynik | Wsk. (pyt. w pliku) | Ujemne (odwracane) | Gdzie użyty dalej |
|---|---|---|---|---|
| ADMINISTRATIVE_RESPONSIBILITY | `administrative_responsibility_scores` | 16 (16) | — | supremacja ducha |
| APOSTERIORI_APRIORI | `aposteriori_apriori_scores` | 15 (15) | STATE_AS_EDUCATOR, SOCIAL_ENGINEERING_CULT, MECHANICAL_SOCIETY_METHOD, ENDLESS_UTOPIAN_PLANNING, EXCESSIVE_LEGISLATION_APRIORI, NORMS_IMMUTABLE_VS_EVOLVING | duch; Quincunx-Prawda |
| BEAUTY_AND_ART | `beauty_art_scores` | 10 (10) | — | Quincunx-Piękno |
| CHURCH_INDEPENDENCE | `church_independence_scores` | 15 (15) | — | duch |
| CONSCIENCE_STATUS | `conscience_status_scores` → `conscience_autonomous_score` | 15 (15) | — | Quincunx-Dobro; zapas `sacral_variant` |
| DUTY_SOURCE_PERSONALISTIC | `duty_source_scores` | 13 (13) | — | Quincunx-Dobro |
| FAMILY_LAW_AUTONOMY | `family_law_autonomy_scores` | 14 (14) | state_religion_interferes_home_life, polygamy_exists, state_regulates_private_life, family_autonomy_disappears_to_state, sacralization_of_life | duch; Quincunx-Dobrobyt; zapas `family_emancipation` (próg 0.5), `marriage_form` |
| HEALTH_STATUS | `health_scores` | 10 (10) | — | Quincunx-Zdrowie |
| INHERITANCE_CONTINUITY | `inheritance_continuity_scores` | 15 (15) | — | duch; Quincunx-Dobrobyt |
| JUSTICE_NATURE | `justice_nature_scores` → `justice_equity_score` | 16 (16) | — | tylko wyświetlanie |
| LAW_SOURCE_PLURALISM | `law_source_pluralism_scores` | 20 (20) | SINGLE_LAW_SOURCE, SINGLE_IMMUTABLE_SOURCE, STATE_ONLY_LAW_SOURCE, SOCIALIST_DOCTRINE_COERCION, WODZ_WILL_VS_MULTIPLE, MEDITATION_VS_EXPERIENCE | duch; Quincunx-Prawda |
| LEGAL_DUALISM | `legal_dualism_scores` | 25 (25) | — | duch; zapas `public_law_separate` (0.5) |
| MORALITY_SUPREMACY | `morality_supremacy_scores` | 15 (**21**) | — | duch; Quincunx-Dobro |
| MOTIVATION | `motivation_scores` → `motivation_altruism_score` | 14 (14) | — | tylko wyświetlanie |
| ORGANISM_MECHANISM | `organism_mechanism_scores` | 12 (12) | ENGINEERING_GOVERNMENT, BUREAUCRACY_ELEPHANTIASIS, APRIORISM_PLANNING, COERCION_AS_MAIN_BOND | duch |
| PERSONALISM | `personalism_scores` | 16 (16) | STATUS_BY_BIRTH_PRIVILEGE, STATUS_BY_CASTE_MEMBERSHIP, LEGAL_MONISM_PRESENCE, UNIFORMITY_MECHANICISM_PRESENCE | duch; zapas `camp_order` (<0.25 obóz, ≥0.35 społ.), `sacral_variant` |
| PROPERTY_RIGHTS_STABILITY | `property_rights_stability_scores` | 13 (**17**) | — | duch; Quincunx-Dobrobyt |
| PUBLIC_MORALITY_TOTALITY | `public_morality_totality_scores` | 16 (16) | — | duch; Quincunx-Dobro; zapas `public_law_under_ethics` (0.5) |
| QUINCUNX_COHERENCE | `quincunx_scores` (11, rozdzielane na 5 sfer) | 11 (11) | — | Quincunx |
| RESPONSIBILITY_TYPE | **brak zapytania** (`INDEX_DEV_FLAGS["responsibility_type"]=False`, `analyzer.py:21`; brak w `prompts.js`) | (16) | — | tylko jako pojęcie `responsibility_personal` w generaliach |
| SACRALITY | `sacrality_scores` (1.0 = sakralne) | 13 (13) | — (indeks w całości „odwrotny” do łacińskiego, nie odwracany) | zapas `religion_governs_all_law` (≥0.45 ±0.02), `sacral_variant` |
| SPIRIT_SUPREMACY | **liczony**: średnia 12 indeksów | — | — | zapas `forces_supremacy` (≥0.5 duchowe, <0.5 fizyczne) |
| TIME_MASTERY | `time_mastery_scores` | 15 (**24**) | — | diagnoza czasu 0.65/0.35 |
| TRUTH_AND_SCIENCE | `truth_science_scores` | 10 (10) | — | Quincunx-Prawda |
| WORK_ETHOS | `work_ethos_scores` | 14 (**15**) | — | Quincunx-Dobrobyt |
| (bez pliku) generalia | `generalia_scores` (7) | 7 | — | `ethical_coherence_score`, `mixture_alert` |

Uwagi do punktacji:
- Wagi: brak w całym systemie (wszystko średnie nieważone; w Quincunxie sfery liczone ze **wszystkich wskaźników** wpiętych indeksów, więc indeks z większą liczbą wskaźników waży więcej — sekcja 3.6).
- Klucze ujemne poza listą `negative_indicators` (nazwy opisujące zjawisko, nieodwracane): np. `brachium_saeculare` (church), `moral_utilitarianism` (morality), `ethical_utilitarianism` (motivation), `primogeniture_privilege`, `majorat_or_indivisibility` (inheritance). Ich biegun wynika tylko z ogólnej formuły „1.0 = zgodność z modelem łacińskim” / „pełne spełnienie kryterium”.
- Słowo „próg” dotyczy tylko faktów zapasowych (sekcja 3.2) i diagnoz opisowych; samych wyników indeksów nie progujemy (poza wyświetlaniem, np. dualizm 65/35 w `content.js:2873`).

---

## 3. Klasyfikacja cywilizacji

### 3.1 Rozpoznawane klucze
`shared/koneczny_model.json:217-268`: `latin`, `byzantine`, `turanian`, `arab`, `chinese` (wszystkie `sacral:false`), `jewish` („Sakralna wspólnotowo-rodowa (wg Konecznego: żydowska)”, `sacral:true`), `brahmin` („Sakralna kastowa (wg Konecznego: bramińska)”, `sacral:true`), `sacral` (wariant nierozstrzygnięty), `undetermined`, `mixed` („Cechy kilku modeli (wg Konecznego: mieszanka)”). **Arabska jest niesakralna**; sakralne tylko żydowska i bramińska. Pole `sacral` w JSON nie jest używane w logice (decyduje kod `classify`).

### 3.2 Fakty i reguły zapasowe
13 faktów (`koneczny_model.json:17-191`): `religion_governs_all_law` (yes/partly/no), `sacral_variant` (communal/caste/none), `forces_supremacy` (spiritual/mixed/physical), `family_emancipation`, `marriage_form` (monogamy/half_polygamy/polygamy), `public_law_separate`, `public_law_under_ethics`, `camp_order` (camp/social), `society_strata`, `nation`, `religion_type`, `society_goal`, `time_stage`; każdy dopuszcza `no_data`.
Gdy model odpowie `no_data`/błędnie (`koneczny_model.py:93-107`), stosuje się (`koneczny_model.py:132-166`, `konecznyModel.js:702-738`):
- `fallback_from_scores` (`koneczny_model.json:435-458`): `religion_governs_all_law` ← `sacrality_score` ≥0.45 → yes, <0.45 → no; `forces_supremacy` ← `spirit_supremacy_score` ≥0.5 spiritual / <0.5 physical; `family_emancipation` ← `family_law_autonomy_score` 0.5; `public_law_separate` ← `legal_dualism_score` 0.5; `public_law_under_ethics` ← `public_morality_totality_score` 0.5. Pas `|s − próg| < 0.02` → `near` (= nieznane) (`koneczny_model.py:41-48`). Reguły zapasowe nigdy nie dają `partly` ani `mixed`.
- `marriage_form`: surowe `polygamy_exists` ≥0.5 → polygamy; ≤0.2 i `lifelong_monogamy` ≥0.5 → monogamy (`koneczny_model.py:139-148`). `half_polygamy` nieosiągalne z indeksów.
- `camp_order`: `personalism_score` <0.25 → camp; ≥0.35 → social.
- `sacral_variant`: `communal` gdy conscience ≥0.35 i personalism ≥0.40; `caste` gdy sacrality ≥0.91, personalism ∈[0.20,0.25], conscience ≥0.20; stabilność sprawdzana perturbacją ±0.02 w 27 kombinacjach, inaczej `undetermined` (`koneczny_model.py:110-129`). Efektywnie `caste` tylko dla personalism ∈ {0.22, 0.23} i sacrality ≥0.93 (sprawdzone numerycznie).
- `society_strata`, `nation`, `religion_type`, `society_goal`, `time_stage`: brak zapasu.

### 3.3 Drzewo (`classify`, `koneczny_model.py:209-286` ≡ `konecznyModel.js:813-905`)
1. `religion_governs_all_law == yes` → sakralna: `sacral_variant` communal → **jewish**, caste → **brahmin**, inaczej **sacral** (status `partial`). Pozostałe fakty nie są sprawdzane. `partly` → notka „półsakralne, s. 208” i ścieżka niesakralna; nieznane → notka i ścieżka niesakralna.
2. `forces_supremacy == spiritual` (albo nieznane, ale `family_emancipation`, `public_law_separate`, `public_law_under_ethics` wszystkie = yes) → jeśli którykolwiek z trzech warunków = `no` → **mixed**; inaczej **latin** (`determined`, gdy wszystkie znane; `partly` liczy się jako spełnienie warunku).
3. `public_law_separate ∈ {yes, partly}` → jeśli `family_emancipation == no` → **mixed**; jeśli `public_law_under_ethics == yes` i siły nieznane → **undetermined**; inaczej **byzantine** (odpowiedź `public_law_under_ethics` nie jest wymagana ani sprawdzana; `forces == mixed` traktowane jak fizyczne).
4. `camp_order == camp` → **turanian** (bez sprawdzania małżeństwa).
5. `marriage_form == polygamy` → **arab**; `half_polygamy` → **chinese** (`determined` tylko gdy `pls == no`, `camp == social`, siły znane). `monogamy` + `pls == no` → **mixed**; w pozostałych przypadkach → **undetermined**.
Statusy: `determined | partial | mixed | undetermined` (`konecznyModel.js:811`). Ścieżka kroków i notatki wracają jako `classification.path/notes` i `mantis_gates` (`analyzer.py:507-516`).

### 3.4 „Mieszanka” — trzy niezależne sygnały
1. Klasyfikator: `mixed` tylko w 3 sytuacjach z 3.3 (pkt 2, 3, 5); objaśnienie `resultCard.mixedConflict` (`extension/services/resultCard.js:134-178`), UI pokazuje najbliższe modele z podobieństwa (`resultCard.js:108-117`) i porównanie fakt-po-fakcie (`konecznyModel.js:960-970`, `content.js:3599`).
2. Generalia: `series == "both"` (2/7 < średnia < 6/7) → `mixture_alert` i baner „NIESPÓJNOŚĆ NORM (WG KONECZNEGO: MIESZANKA CYWILIZACYJNA)” (`analyzer.py:366-368`, `content.js:2908-2915`). Fallback UI dla starych wyników: 2.5–5.5 i wymóg 7/7 (`content.js:2881-2908`) — inne progi niż model.
3. Quincunx: sprzeczność sfer → diagnoza „…(wg Konecznego: mieszanka metod)” (`analyzer.py:458-459`).
Sygnały nie są ze sobą powiązane (mogą się wykluczać). Podobieństwo do profili nie wpływa na `mixed`.

### 3.5 Podobieństwo do profili i gradient natężenia
- `similarity` (`koneczny_model.py:308-327`): dla każdego profilu (`koneczny_model.json:269-344`) średnia zgodności na znanych faktach; skale porządkowe (`ordinal`, `:193-216`) dają częściową zgodność `1 − |Δ|/(n−1)`; bez skali (np. `camp_order`, `sacral_variant`) 0/1. Wymagane ≥3 porównane fakty (`min_similarity_facts`). Profil `jewish` ma tylko 2 fakty → **jego podobieństwo zawsze `null`**. Profil `arab` nie ma `society_strata`.
- Gradient (`extension/services/whyTooltip.js:126-183`): wynik 0–100 = podobieństwo do przypisanego modelu; gdy brak — indeks „wiodący”: latin → dualizm, byzantine/chinese → 100−dualizm, turanian → 100−personalizm, **`['arab','jewish','brahmin','sacral']` → sakralność** (`whyTooltip.js:50, 149-151`); `mixed` → brak. Progi: słabe 0–44, umiarkowane 45–69, silne 70–100 (`whyTooltip.js:26-30`). Miara opisowa, nie wpływa na klasyfikację.

### 3.6 Quincunx (`koneczny_model.py:392-415` ≡ `konecznyModel.js:1062-1084`)
- Sfery (średnie z wszystkich wskaźników źródeł, `analyzer.py:404-440`): **Dobro** = 3 klucze `quincunx_scores` + morality + public_morality + conscience + duty_source; **Prawda** = truth_science + 2 klucze + aposteriori + law_source_pluralism; **Zdrowie** = health + 2 klucze (te same nazwy kluczy w `health_scores` i `quincunx_scores` → liczone podwójnie); **Dobrobyt** = work_ethos + property + inheritance + family_law_autonomy + 2 klucze; **Piękno** = beauty_art + 2 klucze (też dublowane nazwy).
- Wynik = **średnia geometryczna** dostępnych sfer z podłogą 0.05 × czynnik sprzeczności `max(0.5, 1 − 0.25·k)` (k = sfery ≤0.2 przy max ≥0.6) × kara hegemonii `max(0.5, 1 − (max_inne − Dobro)/1.5)` gdy któraś sfera > Dobro; zaokr. 2 miejsca. Diagnoza wymaga ≥4/5 sfer; „zwichnięcie Pięciomianu” gdy kara <0.90; „Współmierność 5/5 … (model łaciński)” gdy ≥0.65.
- Plik `indices/QUINCUNX_COHERENCE_INDEX:66-78` opisuje inną formułę (pierwiastek 5. stopnia „gwarantuje zerowanie” × `Consistency_Factor = 1 − σ/średnia`) — kod jej nie stosuje.

### 3.7 Szczebel rozwoju (drabina)
`development_steps` (`koneczny_model.json:354-397`): `clan` (punkt wyjścia) → `family_emancipation` → `public_law` (`public_law_separate`) → `society` (`society_strata`) → `spiritual_forces` (`forces_supremacy`) → `nation`. Algorytm (`koneczny_model.py:337-355`): idzie po kolei; `yes` podnosi `reached_index`; pierwsze `partly`/`no`/nieznane zatrzymuje, dalsze = `not_reached`. Brak danych o rodzinie ⇒ `reached_index = 0` („Ustrój rodowy”), UI pokazuje „Osiągnięty krok: #01” (`content.js:3771, 3800`). Brak dopasowania słów kluczowych; ciągu „RODOW” nie ma w kodzie (grep). Kroku 5 (`forces_supremacy == spiritual`) nie osiągnie tekst sklasyfikowany inaczej niż `latin`/`mixed` (ten sam fakt rozstrzyga krok 2 klucza), więc krok 6 „Naród” jest osiągalny tylko na ścieżce łacińskiej.
Czas: osobny fakt `time_stage` (czasomiernictwo → kalendarz → cykle → era → historyzm), opisany w UI jako „rodzaj, nie szczebel” (`content.js:4922-4929`, `prompts.js:37`).

---

## 4. Stan wdrożenia ustaleń audytu v2.0
(Dokument specyfikacji „Algorytm Konecznego 2.0 — metoda, audyt i specyfikacja” nie znajduje się w repozytorium — jest tylko odwołanie w `CHANGELOG.md:19`; ocena względem opisu w CHANGELOG i kodzie.)

**(a) Arabska jako niesakralna — WDROŻONE w logice, CZĘŚCIOWO w UI/dokumentacji.**
Wdrożone: `koneczny_model.json:233-237` (`sacral:false`), drzewo `classify` (arabska tylko w kroku 5, `koneczny_model.py:274-281`), drzewa UI (`content.js:3937-3946, 4100`), DESIGN_DOC (`DESIGN_DOC.md:70, 205`).
Pozostałości: `whyTooltip.js:50` `SACRAL_CIVS = ['arab', 'jewish', 'brahmin', 'sacral']` → dla wyniku `arab` tooltip „dlaczego” używa planu dowodów sakralnych (`whyTooltip.js:59`: wysoka sakralność, niskie sumienie, niski dualizm), a gradient przy braku podobieństwa liczy się z sakralności (`:149-151`). `README.md:106-122` nadal pokazuje stary diagram Mantis: próg sakralności 0.40 i „SAKRALNA UNIWERSALISTYCZNA (wg Konecznego: arabska)”.

**(b) Odwracanie polaryzacji kluczy ujemnych — WDROŻONE w silniku, z luką w prompcie backendu.**
Lista 25 kluczy `koneczny_model.json:398-434` (m.in. `polygamy_exists`, `SINGLE_LAW_SOURCE`, `LEGAL_MONISM_PRESENCE`); odwracanie `koneczny_model.py:56-82` / `konecznyModel.js:645-677`, wywołane w `analyzer.py:302` i `background.js:43` + `konecznyEngine.js:71`. Nota „oceń OBECNOŚĆ” w promptach: JS wszędzie (`prompts.js:452-464`); backend **pomija** ją dla `family_law_autonomy_scores` (R2, `analyzer.py:2183`), więc w backendzie model nie wie, że `polygamy_exists` itd. ma oceniać obecność, a jednocześnie system mówi mu „1.0 = zgodność z modelem łacińskim” — możliwe podwójne odwrócenie. Fakt `marriage_form` z indeksów używa `raw_score` (`koneczny_model.py:142`) — poprawnie. Inne klucze o „ujemnych” nazwach poza listą — sekcja 2.

**(c) Drabina RODOW / szczebel vs rodzaj — błąd RODOW NAPRAWIONY; rozdział szczebla od rodzaju CZĘŚCIOWY.**
Drabina oparta na faktach (`koneczny_model.py:337-355`), bez dopasowań podłańcuchów; podświetlanie drzew po kluczu (`content.js:3951`). Czas opisany jako rodzaj (`content.js:4928`). Natomiast krok drabiny `spiritual_forces` używa faktu, który w kluczu wyznacza rodzaj (łacińska) — patrz 3.7; UI deklaruje „nie ranking cywilizacji” (`content.js:3675-3676, 3809`, `konecznyModel.js:988`).

**(d) Klasyfikator wg sekcji 8.3 spec v2.0 — WDROŻONY klasyfikator faktowy (13 pytań, 5 kroków, zapas z indeksów, 4 statusy, ścieżka z cytatami)** — `koneczny_model.py:169-286`, `konecznyModel.js:766-905`, prompt faktowy `analyzer.py:2192-2203`, `prompts.js:467-484`. Zgodności z treścią 8.3 nie da się potwierdzić (brak specyfikacji w repo). Niewymagane, ale obecne: pozostałości starego klasyfikatora progowego w opisie tooltipa (`whyTooltip.js:18-22, 299-318`: dualizm 0.48, personalizm 0.25) — martwe, bo `mantisGates` jest zawsze niepuste (`content.js:5634`, `classify` zawsze dodaje krok 1).

**(e) Brak hierarchii cywilizacji (W1) — CZĘŚCIOWO.**
Wdrożone deklaracje: „Cywilizacje są różne, nie »wyższe« i »niższe«: opisuj, nie oceniaj.” (`prompts.js:38`); „niski wynik oznacza inny model cywilizacyjny, a nie gorszy” (wszystkie `sys_inst_*` backendu, `prompts.js:42`); stopka drzewa (`content.js:4064`); „miara natężenia, nie ocena” (`whyTooltip.js:411`).
Elementy strukturalnie stawiające łacińską jako wzorzec/szczyt: wszystkie skale indeksów = „zgodność z modelem łacińskim”; zakładka 5 „Cechy Łączące i Dzielące (Pion Łaciński)” z `badge: 'PION ODNIESIENIA (WZORZEC DUALIZMU I PERSONALIZMU)'`, „Jedyna cywilizacja na świecie łącząca…”, turańska „Brak punktów wspólnych z pionem łacińskim (skrajna biegunowość ustrojowa)” (`content.js:4949-5060`); zakładka 3 „Metoda Odwrotna (Od Ustroju Rodowego)” — łacińska i bizantyńska wychodzą z emancypacji rodziny, reszta zostaje w „Ustroju rodowym” (`content.js:4402-4426`); drabina rozwoju (3.7); domyślne podświetlenie/okruszki **łacińskiej** dla `mixed`/`undetermined`/`sacral` (`content.js:3952, 4105, 4428, 4696`); diagnozy „Dominacja Szeregu Personalistycznego (Cywilizacja Łacińska)” (`analyzer.py:361`), „…(model łaciński)” (`analyzer.py:463`); pliki indeksów: „Wysoki indeks (Pełnia Cywilizacji) charakteryzuje wyłącznie cywilizację łacińską” (`indices/QUINCUNX_COHERENCE_INDEX:78`), „Tylko cywilizacja łacińska (oparta na historyzmie) potrafi oszczędzać czas” (`indices/TIME_MASTERY_INDEX:30`).

---

## 5. Twierdzenia o Konecznym zaszyte w kodzie (do sprawdzenia ze źródłami)

### 5.1 `shared/koneczny_model.json`
- `:3` „klucz klasyfikacji (O wielości cywilizacji, Kraków 1935, s. 234), profile cywilizacji (s. 234–237), kroki rozwoju (O ład w historii, Londyn 1977, s. 14–16)”.
- Źródła faktów: `religion_governs_all_law` „O wielości cywilizacji, s. 208, 234; O ład w historii, s. 25–28” (`:29`); `sacral_variant` „…s. 208, 237; O ład w historii, s. 25–28” (`:42`); `forces_supremacy` „O wielości cywilizacji, s. 224–228, 234; Prawa dziejowe, rozdz. IV, s. 72” (`:55`); `family_emancipation` „…s. 78, 237; O ład w historii, s. 14–16” (`:68`); `marriage_form` „…s. 78, 234, 237” (`:81`); `public_law_separate` „…s. 219–223, 234, 237” (`:94`); `public_law_under_ethics` „…s. 224–228, 237; O ład w historii, s. 33–40” (`:107`); `camp_order` „…s. 234, 237” (`:119`); `society_strata` „O ład w historii, s. 14–16; O wielości cywilizacji, s. 237” (`:132`); `nation` „…s. 229–233, 237” (`:145`); `religion_type` „Do metodologji nauki o cywilizacji (1925), ogniska krystalizacji; O ład w historii, s. 25–28” (`:160`); `society_goal` „Do metodologji… (1925), ogniska krystalizacji; O wielości cywilizacji, s. 237” (`:175`); `time_stage` „O wielości cywilizacji, s. 214–218, 236” (`:190`).
- Definicje w pytaniach (do weryfikacji merytorycznej): siły duchowe = „etyka, sumienie, niezależny Kościół, nauka”, fizyczne = „siła, władza, pieniądz” (`:47`); emancypacja rodziny = „samodzielna, z własnym majątkiem, syn usamodzielnia się za życia ojca” (`:59`); półpoligamia = „żona główna i nałożnice” (`:73`); ustrój obozowy = „władza wodza nad wszystkim, prawo jako rozkaz” (`:112`); typy religii (`:150`); cele zrzeszenia (`:165`); sekwencja czasu (`:180`).
- Profile (`:269-344`) — tabela wartości faktów per cywilizacja; m.in. arabska: `religion_governs_all_law: partly`, `family_emancipation: partly`, `polygamy`, `public_law_separate: no`, `public_law_under_ethics: partly`, `camp_order: social`, `time_stage: era`; chińska: `half_polygamy`, `cycles`; bramińska: `half_polygamy`, `calendar`, `society_strata: partly`; bizantyńska: `society_strata: partly`, `era`; turańska: `polygamy`, `cycles`.
- Źródła profili (`:346-352`): łac./biz./tur./chiń. „O wielości cywilizacji, s. 234, 236, 237”; arabska „s. 194–196, 208 (półsakralna), 234, 236, 237”; żydowska „s. 208, 234, 237 (Koneczny nazywa ją „zmienną” i nie opisuje jej w tabeli cech)”; bramińska „s. 208, 234, 236, 237”.
- Kroki rozwoju (`:360-395`): „Ustrój rodowy — O wielości cywilizacji, s. 69–73; O ład w historii, s. 7”; „Emancypacja rodziny — s. 78; O ład w historii, s. 14–16”; „Odrębne prawo publiczne — s. 219–223, 235”; „Społeczeństwo — O ład w historii, s. 14–16”; „Emancypacja sił duchowych — s. 227–228, 235”; „Naród — s. 229–233”.
- Etykiety (`:244-265`): „(wg Konecznego: żydowska)”, „(wg Konecznego: bramińska)”, „(wg Konecznego: mieszanka)”.

### 5.2 Kod modelu i silnika
- `konecznyModel.js:13-17`: „klucz klasyfikacji: F. Koneczny, O wielości cywilizacji (Kraków 1935), s. 234”; „„tylko dwie … na pewno sakralne”: tamże, s. 208”; „profile cywilizacji: tamże, s. 234–237”; „kolejność rozwojowa: O ład w historii (Londyn 1977), s. 14–16”.
- `konecznyModel.js:829` / `koneczny_model.py:227`: „Religia częściowo kształtuje prawo (Koneczny: „półsakralne”, s. 208).”
- `koneczny_model.py:243` / `konecznyModel.js:846`: „Supremacja sił duchowych bez warunków koniecznych: … (O wielości, s. 227–228).”
- `koneczny_model.py:257` / `konecznyModel.js:862`: „Odrębne prawo publiczne bez emancypacji rodziny (O ład, s. 14–16).”
- `koneczny_model.py:284` / `konecznyModel.js:901`: „Monogamia przy życiu publicznym opartym na prawie prywatnym nie pasuje do żadnej gałęzi klucza (s. 234).”
- `konecznyModel.js:833, 858, 877, 887`: kroki „(s. 224–228, 234) + warunki konieczne (s. 78, 227–228, 235)”, „(s. 219–223, 234)”, „(s. 234)”, „(s. 234, 237)”.
- `konecznyModel.js:927-928`: „Wyniki NIE sumują się do 100: to podobieństwo, nie „skład” (O wielości, s. 238–242).”; `:988`: „To kroki w obrębie ścieżki, a nie ranking cywilizacji (O wielości, s. 218, 238–242).”
- `konecznyModel.js:1058-1060` / `koneczny_model.py:393`: „Iloczyn (średnia geometryczna): „iloczyn społeczny” (Prawa dziejowe, rozdz. VI, s. 121). Kara za sprzeczność kategorii: „współmierność polega na różnicach bez sprzeczności” (tamże, s. 163). Kara za brak prymatu Dobra: O wielości cywilizacji, s. 98–102.” (uwaga: tu „rozdz. VI”, a w `koneczny_model.json:55` „Prawa dziejowe, rozdz. IV, s. 72”; plik indeksu podaje „Prawa dziejowe (Antyk 1997), s. 121”, `indices/QUINCUNX_COHERENCE_INDEX:81`).
- `konecznyModel.js:1088` / `analyzer.py:348`: „Dwa szeregi pojęć naczelnych (O ład w historii, s. 17–19).”
- `analyzer.py:374` / `konecznyEngine.js:143`: „Stopień sekwencji czasomiernictwo → kalendarz → era → historyzm (O wielości, s. 214–218, 236)” (w komentarzu brak „cykli”).
- `DIAGNOSES` (`analyzer.py:477-488` ≡ `konecznyEngine.js:252-263`): łacińska „Supremacja sił duchowych, emancypacja rodziny, odrębne prawo publiczne podporządkowane etyce (O wielości, s. 234, 237)”; bizantyńska „Odrębne prawo publiczne nadrzędne wobec etyki, supremacja sił fizycznych (s. 234, 237)”; turańska „Życie publiczne na prawie prywatnym wodza, ustrój obozowy (s. 234, 237)”; arabska „Życie publiczne na prawie prywatnym, ustrój społeczny, poligamia (s. 234, 237)”; chińska „…na prawie prywatnym (rodowym), ustrój społeczny, połowiczna poligamia (s. 234, 237)”; żydowska „Religia stanowi całość prawa; wariant wspólnotowo-rodowy (O wielości, s. 208, 234)”; bramińska „…wariant kastowy (O wielości, s. 208, 234, 237)”.
- Generalia/Quincunx diagnozy: „Dominacja Szeregu Personalistycznego (Cywilizacja Łacińska)”, „Dominacja Szeregu Gromadnościowego (cywilizacje niełacińskie w modelu Konecznego)”, „Niespójność norm etycznych (wg Konecznego: mieszanka cywilizacyjna)” (`analyzer.py:361-367`); „(wg Konecznego: mieszanka metod)”, „(wg Konecznego: zwichnięcie Pięciomianu)”, „Współmierność 5/5 sfer Pięciomianu pod przodownictwem Etyki (model łaciński)” (`analyzer.py:459-463`).

### 5.3 Prompty
- `prompts.js:33-39`: „Cywilizacja to metoda ustroju życia zbiorowego (Łacińska, Bizantyńska, Turańska, Arabska, Żydowska, Bramińska, Chińska).”; „Pięciomian Bytu (Quincunx): Dobro (moralność), Prawda (nauka), Zdrowie (higiena), Dobrobyt (ekonomia), Piękno (sztuka) — w cywilizacji łacińskiej spójne pod prymatem Dobra.”; „Dualizm prawny (rozdział prawa prywatnego i publicznego) vs Monizm prawny (prawo publiczne pochłania prywatne w Bizancjum, lub prawo prywatne władcy w Turańszczyźnie).”; „Personalizm (autonomia osoby i sumienia, jedno sumienie w życiu prywatnym i publicznym) vs Gromadnościowość (kolektywizm, dwoistość sumienia, etyka wspólnotowa).”; „Stosunek do czasu … (O wielości cywilizacji, s. 214–218, 236). To cecha rodzaju cywilizacji, nie szczebel (s. 218).”; „Prawa dziejowe: Nie można być cywilizowanym na dwa sposoby; syntezy międzycywilizacyjne są niemożliwe — mieszanki prowadzą do zaniku sił społecznych (stan acywilizacyjny).”
- `prompts.js:85`: sakralność „…(1.0 = religia stanowi całość prawa, także w sprawach świeckich; 0.0 = religia daje ogólne zasady etyczne, a sprawy świeckie urządza się rozumem i doświadczeniem — to NIE oznacza braku religii; O wielości cywilizacji, s. 208, 234)”. Pozostałe `focus` (`prompts.js:96-355`) zawierają definicje biegunów (np. „prawo prywatne władcy w Turańszczyźnie”, „odrzucenie eutanazji” jako norma łacińska w Zdrowiu `:333`).
- Backend: `prompt_2` „Dualizm Prawa określa czy państwo jest oparte na społeczeństwie/organizmie, czy też społeczeństwo jest jedynie przedmiotem eksploatacji państwa” (`analyzer.py:968`); `prompt_3` „Pluralizm Źródeł Prawa określa czy państwo i wola władcy to jedyne źródło, czy współistnieje z etyką, zwyczajem i religią” (`:990`); `prompt_4` „…czy prawo sankcjonuje życie z doświadczenia, czy tworzy nowe utopie…” (`:1012`); `prompt_5` „Organizm to żywe społeczeństwo z różnorodnością i historią. Mechanizm to sterowane odgórnie martwe państwo inżynieryjne” (`:1034`); generalia: definicje 7 pojęć i „1.0 (Szereg Personalistyczny / Łaciński) lub 0.0 (Szereg Gromadnościowy)” (`:1420-1429`); `duty_source` m.in. „Odrzucenie turańskiego ustroju obozowego” (`:1490`).

### 5.4 Interfejs (`extension/content.js`)
- Kroki rozwoju (`:3678-3701`): „Punkt wyjścia: ustrój rodowy, w którym trójprawo (rodzinne, majątkowe, spadkowe) jest prawem rodu. Koneczny opisuje kilka odmian ustroju rodowego.”; „Zupełna emancypacja rodziny jest możliwa tylko przy monogamii.”; „Koneczny: „monizm czy dualizm prawny” to formuła zrzeszeń, które przeprowadziły emancypację rodziny.”; „Siły duchowe … uzyskują pierwszeństwo przed siłami fizycznymi. Wymaga emancypacji rodziny i odrębnego prawa publicznego.”; „Naród: … narodowość jest aposterioryczna, wyrasta z historii.” + strony jak w 5.1.
- Drzewo klucza: „1. Czy religia obejmuje całe prawo (prawo sakralne)? — s. 208, 234”, „TAK — sakralne — tylko dwie (s. 208)” (`:4014-4017`); stopka: „Sam Koneczny nazywa ten podział „próbowaniem systematyki” i pisze: „tabelki te uważam za »tymczasowość z zastrzeżeniem«”. … (O wielości cywilizacji, s. 211–213, 236, 243–245)” (`:4064`).
- Zakładka czasu: cytat „Dla przykładu dorysujmy sobie jeszcze tabelkę według stosunku do czasu (...) Powtarzam, że tabelki te uważam za „tymczasowość z zastrzeżeniem”.” — „O wielości cywilizacji, Kraków 1935, s. 236” (`:4938-4941`); „kalendarz (bramińska), cykle (chińska, turańska), era (arabska, bizantyńska), historyzm (łacińska) … (O wielości cywilizacji, s. 218)” (`:4928`); okruszki: bizantyńska „Era (Monizm państwowy / cezaryzm)”, arabska „Era (Hidżra & Kismet)”, chińska „Cykle (Dynastie & Kult Przodków)”, turańska „Cykle (Doraźność koczownicza)”, bramińska „Kalendarz (Koło sansary & ahistoryzm)”, żydowska „Era (Czas mesjanistyczny & prawo)” (`:4688-4694`).
- Zakładka 2 (podtytuły węzłów, `:4145-4378`), np. „prywatnym — Autonomia prawa prywatnego”, „społeczny — Struktura rodowa”, „połowniczna poligamia — Konkubinat prawny”, „publicznym — Monizm państwowy”. Zakładka 3 (`:4419-4426`): ścieżki od ustroju rodowego (łacińska → „swoboda” → „emancypacja sił duchowych”; bizantyńska → „Gnębienie (Etatyzm)”; arabska „Plemiona patriarchalne i poligamia”; chińska „Kult przodków i klanizm”; bramińska „System kastowy i wielka rodzina”; turańska „Monizm władcy / Ustrój obozowy”; żydowska „Tradycja rodowo-sakralna”).
- Zakładka 5 „Cechy Łączące i Dzielące (Pion Łaciński)” (`:4949-5060`) — charakterystyki każdej cywilizacji, np. arabska „W życiu politycznym despotyczna, lecz poddająca władzę zwierzchnictwu Koranu”, „emancypacja rodziny w kulturze kordowańskiej”; żydowska „Monizm Rodowo-Sakralny (Zmienna)”, „Czas mesjanistyczny, aprioryczny (rachuba od stworzenia świata)”.
- Opis tabeli w `DESIGN_DOC.md:198-208` (progi „>50%”, czas bramińskiej „cykliczny”, turańskiej „bieżący”, żydowskiej „Kalendarz religijny”).

### 5.5 Pliki `indices/`
Dopiski „Źródła (na poziomie indeksu…)” powtarzają strony z 5.1 (`indices/SACRALITY_INDEX:17-19`, `FAMILY_LAW_AUTONOMY_INDEX:20-22`, `LEGAL_DUALISM_INDEX:31-32`, `PERSONALISM_INDEX:20-21`, `MORALITY_SUPREMACY_INDEX:27-28`, `PUBLIC_MORALITY_TOTALITY_INDEX:20-21`, `CHURCH_INDEPENDENCE_INDEX:21-22`, `SPIRIT_SUPREMACY_INDEX:16-17`, `TIME_MASTERY_INDEX:40-41`, `QUINCUNX_COHERENCE_INDEX:80-81`). `QUINCUNX_COHERENCE_INDEX` zawiera numerowane przypisy bez bibliografii („[1, 2]”, „[46-49]” itd.) oraz tezy: „Brak choćby jednej [kategorii] czyni cywilizację defektowną”, „monogamia przy braku własności indywidualnej – prowadzi to do rozkładu i stanu acywilizacyjnego” (`:52, 60`). `SACRALITY_INDEX:15` „Jeżeli … Biblia, Koran lub Wedy rozstrzygają o sposobie orki, handlu, higieny i dziedziczenia…” (zawiera znaki „￼” i urwane zdanie „niesakralne za .”). `FAMILY_LAW_AUTONOMY_INDEX:4` przypisuje cechę „jak w cywilizacji chińskiej czy bramińskiej”. `TIME_MASTERY_INDEX:21-38` (historyzm, „Naród to najwyższy wykwit historyzmu” `:24`, „personalistyczna zdolność zrzeszania się bez gromadności” `:38`).

---

## 6. Błędy logiczne i niespójności

1. **Radar Quincunxa czyta nieistniejące klucze i pokazuje stałe** (`content.js:3869-3874`): silnik zapisuje `quincunx_categories.{good,truth,health,prosperity,beauty}` (`analyzer.py:445-451`, `konecznyEngine.js:204-210`), a radar czyta `.prawda/.zdrowie/.dobrobyt/.piekno` → zawsze fallback: Dobro = generalia/7 lub supremacja ducha lub **0.85**, Prawda = supremacja ducha lub **0.90**, Zdrowie **0.78**, Dobrobyt **0.82**, Piękno **0.75** (stałe niezależne od tekstu).
2. **Brak noty polaryzacji dla rodziny w backendzie** (R2) — ryzyko podwójnego odwrócenia `polygamy_exists` i 4 innych; prowadzi też do zawyżenia/zaniżenia `family_law_autonomy_score` → fakt zapasowy `family_emancipation` i Dobrobyt.
3. **Nieokreślony biegun sakralności w backendzie** (R3) przy sprzecznej regule ogólnej („1.0 = zgodność z modelem łacińskim”); od tego zależy fakt zapasowy `religion_governs_all_law` (próg 0.45).
4. **Kontekst indeksów obcinany do 2 plików** (R1): `indices_context[:3000]` z 45 tys. zn. Pliki indeksów i schematy mają różne liczby pytań (MORALITY 21/15, PROPERTY 17/13, TIME 24/15, WORK 15/14).
5. **`arab` w `SACRAL_CIVS`** (`whyTooltip.js:50`) — niespójne z modelem (4a).
6. **Martwy kod**: reguły progowe 0.48/0.25 w `whyTooltip.js:18-22, 299-318` (zawsze są `mantisGates`); `schema_1_spirit`, `sys_inst_1b`, `prompt_1b` zdefiniowane i nieużywane (`analyzer.py:733-750, 937-956`); `classify_sacral_subtype` (`analyzer.py:662-668`) i `classifySacralSubtype` (`konecznyEngine.js:248-250`) tylko jako aliasy; `INDEX_DEV_FLAGS["responsibility_type"]` bez odpowiadającego zadania; `test_logic.py` testuje regułę „<30% wskaźników → −1”, której kod produkcyjny nie ma; `test_model.py` odpytuje wycofane modele `gemini-1.5/1.0`.
7. **Nieużywane klucze JSON**: `answer_values` (`koneczny_model.json:12-16`), pole `axis` każdego faktu, `negative_indicators_note` (tylko opis), `civilizations.*.sacral` (logika jest w kodzie); `about`.
8. **Profil `jewish` nigdy nie daje podobieństwa** (2 fakty < `min_similarity_facts` 3) — pozycja zawsze `null`.
9. **Nieosiągalne/wąskie gałęzie zapasowe**: `half_polygamy` nigdy z indeksów (więc chińska z samych indeksów niemożliwa); `partly` nigdy z indeksów (więc ścieżka „półsakralna” arabska tylko z odpowiedzi tekstowej); `caste` z indeksów tylko dla personalism ∈ [0.22, 0.23]; `communal` wymaga *wysokiego* personalizmu i sumienia przy sakralności ≥0.47 (przy granicach błąd zmiennoprzecinkowy: `(0.9, 0.37, 0.42)` → `undetermined`).
10. **Klasyfikator — luki warunków**: łacińska `determined` przy warunkach koniecznych = `partly`; bizantyńska nie sprawdza `public_law_under_ethics` (profil wymaga `no`), więc `pls=yes, ethics=yes, forces=physical` → bizantyńska `determined`; `forces=mixed` = fizyczne; turańska nie sprawdza formy małżeństwa; sakralna nie sprawdza żadnego innego faktu.
11. **Różne progi mieszanki generaliów**: model 2/7–6/7 (≡ 2.0–6.0) vs fallback UI 2.5–5.5 i wymóg 7/7 (`content.js:2891, 2896, 2908`). `ethical_coherence_score` jest ustawiany także przy <4 pojęciach (diagnoza „Za mało danych”, ale wartość liczbowa ≥0) (`analyzer.py:359`).
12. **Dublowanie w Quincunxie**: `public_scientific_health_duty`, `res_sacra_miser_ethics` (Zdrowie) oraz `beauty_allegory_of_good`, `full_artistic_freedom` (Piękno) występują i w `quincunx_scores`, i w `health_scores`/`beauty_art_scores` — liczone dwukrotnie. Formuła w pliku indeksu (σ/średnia) ≠ kod (3.6).
13. **Niespójne opisy czasu/małżeństwa między warstwami**: bramińska — profil `calendar` i `half_polygamy` (`koneczny_model.json:337-342`), UI „poligamizująca” (`content.js:5033`), DESIGN_DOC „Czas cykliczny” (`DESIGN_DOC.md:207`); chińska — profil `half_polygamy`, UI „dzieli: Poligamia…” (`content.js:5009`); turańska — profil `cycles`, DESIGN_DOC „Czas bieżący”; żydowska — brak w profilu, drzewo czasu „Era” z pominięciem „Cykli” (`content.js:4669-4674, 4694`), DESIGN_DOC „Kalendarz religijny”.
14. **Domyślna łacińska w drzewach** dla wyników bez klucza drzewa (`content.js:3952, 4105, 4428, 4696`) — `mixed`, `undetermined`, `sacral` podświetlają ścieżkę łacińską.
15. **README nieaktualny** (`README.md:98-122`): stary diagram Mantis z progiem 0.40 i arabską jako sakralną; DESIGN_DOC aktualny.
16. Drobne: odpowiedź `near` nie ma etykiety w `answer_labels` (pokaże się „near”); literówka „Połowniczna” (`content.js:4101, 4328`); komentarz czasu bez „cykli” (`analyzer.py:374`); rozbieżne źródło „Prawa dziejowe rozdz. IV, s. 72” vs „rozdz. VI, s. 121” (5.2); błąd RAG jest połykany (`analyzer.py:889-892`) — analiza idzie wtedy bez fragmentów książek.
