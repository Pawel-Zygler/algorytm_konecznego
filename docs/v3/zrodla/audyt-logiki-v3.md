# Audyt logiki przed v3.0: metoda Konecznego vs zaimplementowany algorytm

Data: 2026-12-08. Bez zmian w kodzie. Stan kodu: lokalny `main` (66b6472, model 2.0.0).

Wzorzec: 57 reguł metody (M1–M57) odtworzonych z notatek z lektur i Encyklopedii (`metoda.md`). Opis kodu z odesłaniami plik:linia: `algorytm.md`. Pytania: `pytania.md`.

**Ograniczenia.** 6 dzieł nieprzeczytanych (skany Polony: GSL, WSG, DNP, SMG, W1447, VIT). Notatki to głównie parafraza, więc cytaty trzeba sprawdzić w PDF przed wpisaniem do aplikacji. Strony w `metoda.md` to strony PDF (przeliczniki na druk w `zrodla.json`).

## Co jest zgodne z metodą

- Pierwszy krok to sakralność (M4); sakralne są tylko żydowska i bramińska, arabska niesakralna (M30) — w modelu i drzewach.
- Rasa, język i technika nie wyznaczają cywilizacji (M2); wyznanie nie tworzy cywilizacji (M33).
- Wynik dopuszcza „mieszanka” i „nieokreślone” (M6, M47).
- Iloczyn liczony mnożąco (średnia geometryczna), z karą za sprzeczność kategorii i za brak prymatu Dobra (M8, M9, M11).
- Czas opisany jako rodzaj, nie szczebel (M3, OWC s. 217).
- Błąd „RODOW” łapiący „NARODOW” naprawiony (drabina idzie po faktach).
- Python i JS liczą identycznie (sprawdzone na 20 000 losowych zestawów faktów).

## Lista poprawek

P0 = zmienia wynik analizy. P1 = niezgodność z Konecznym. P2 = opis, atrybucja, porządki.

### P0: błędy, które psują wynik

| # | Problem | Reguła | Gdzie | Poprawka |
|---|---|---|---|---|
| 1 | Radar Quincunxa czyta nieistniejące klucze (`prawda`, `zdrowie`…), a silnik zapisuje `truth`, `health`…; radar pokazuje stałe 0.90/0.78/0.82/0.75 niezależnie od tekstu | M7 | `content.js:3869-3874` | Czytać `good/truth/health/prosperity/beauty` |
| 2 | Backend nie mówi LLM, że `polygamy_exists` i 4 inne klucze rodziny oceniają OBECNOŚĆ, a silnik i tak je odwraca: ryzyko podwójnego odwrócenia → zły fakt `family_emancipation` i `marriage_form` | M16, M17 | `analyzer.py:2180-2191` | Dopinać notę polaryzacji do każdego schematu z kluczami ujemnymi (jak w JS) |
| 3 | Backend nie definiuje bieguna sakralności (prompt mówi tylko „zgodność z modelem łacińskim”); od tego zależy fakt zapasowy `religion_governs_all_law` (próg 0.45). W JS dwie sprzeczne wskazówki w jednym zapytaniu | M4, M30 | `analyzer.py:914`; `prompts.js:42` vs `:85` | Jedna definicja: 1.0 = religia stanowi całość prawa (OWC s. 208, 234) |
| 4 | Backend wkleja do każdego promptu tylko 3000 znaków z 45 tys. plików `indices/` (mieszczą się 2 indeksy z 25) | — | `analyzer.py:72-80, 926` | W v3.0 i tak zastąpione odpowiedziami na pytania indeksów; do tego czasu: kontekst właściwego indeksu |

### P1: niezgodności z metodą Konecznego

| # | Problem | Reguła (źródło) | Gdzie | Poprawka |
|---|---|---|---|---|
| 5 | Kolejność stosunku do czasu: kod ma kalendarz → cykle, Koneczny: czasomiernictwo, **cykl, kalendarz**, era (i „kalendarz nie musi wieść do ery”) | M36 (OWC s. 214–215) | `koneczny_model.json:180` i skala porządkowa | Zamienić kolejność; rozważyć brak skali porządkowej (to nie drabina) |
| 6 | Profil arabskiej ma `family_emancipation: partly`, a „żadne zrzeszenie poligamiczne nie dokonało emancypacji rodziny”; Kordoba to emancypacja społeczeństwa, nie rodziny | M17 (OLH s. 15; PD s. 31; OWC s. 220–221) | `koneczny_model.json` profil `arab`; UI `content.js` zakł. 5 | `no`; zdanie o Kordobie przenieść do „społeczeństwa” |
| 7 | Bizantyńska nie sprawdza `public_law_under_ethics` (profil wymaga `no`): tekst z prawem publicznym podległym etyce i siłami fizycznymi wychodzi „bizantyńska, rozstrzygnięta” | M25, M26 (OWC s. 225–227) | `koneczny_model.py:254-262` | Wymagać `no`; przy `yes` → mieszanka/nieokreślone |
| 8 | Łacińska „rozstrzygnięta” mimo warunków koniecznych = `partly` | M20 (PD s. 159–160, 186) | `koneczny_model.py:240-249` | `partly` → status `partial` |
| 9 | Turańska nie sprawdza formy małżeństwa; sakralna nie sprawdza nic poza wariantem | M16, M3 | `classify` kroki 1 i 4 | Dodać kontrolę spójności (sprzeczność → `partial`) |
| 10 | Chińskiej nie da się rozpoznać bez odpowiedzi z tekstu (`half_polygamy` nieosiągalne z indeksów); cecha areligijności nieużyta | M32 (OWC s. 206), M16 | fallback `marriage_form`; fakt `religion_type` | Użyć `religion_type = areligijna` jako sygnału chińskiej |
| 11 | Profil żydowski ma 2 fakty, więc podobieństwo zawsze `null` | M16 (OWC s. 239) | `koneczny_model.json:269-344` | Uzupełnić profil (np. monogamia wg OWC s. 239, czas), zawsze atrybutywnie |
| 12 | Trójprawo nie wchodzi do klasyfikacji: własność i dziedziczenie (indeksy PROPERTY, INHERITANCE) nie wpływają na rodzaj; a Koneczny każe zaczynać od trójprawa i rozpoznawać przewagę w mieszance po obowiązującym prawie prywatnym | M13, M14, M53 (OCL s. 27; OWC s. 69; PD s. 221–222) | klasyfikator | Fakt „spójność trójprawa” + rozstrzyganie mieszanki po prawie prywatnym |
| 13 | „Mieszanka” to trzy niepowiązane sygnały (klasyfikator, generalia 2/7–6/7, Quincunx), mogą sobie przeczyć; generalia ogłaszają mieszankę przy każdej średniej między 2/7 a 6/7, choć drobne zapożyczenia zgodne z metodą mieszanki nie tworzą | M47, M49 (PD s. 259–260) | `koneczny_model.py:423-435`; `content.js:2881-2908` (stare progi 2.5–5.5) | Jeden werdykt mieszanki; generalia jako dowód, nie osobny alarm |
| 14 | Drabina „szczebel rozwoju” jest jedna dla wszystkich i idzie ścieżką łacińską; krok „Naród” osiągalny tylko dla łacińskiej; brak danych pokazuje „Ustrój rodowy, krok #01”. Koneczny: każda cywilizacja ma własne szczeble, szczebla nie mierzy się bliskością do łacińskiej, naród jest tylko w łacińskiej | M39, M44, M45 (OCL s. 121; CB2 s. 336–337; OWC s. 229–233) | `koneczny_model.json:354-397`; `content.js:3771, 3800` | Nazwać to, czym jest: „kroki emancypacji z tabeli OWC s. 234–236”, nie szczebel; brak danych = „brak danych” |
| 15 | Domyślne podświetlanie łacińskiej dla `mixed`/`undetermined`/`sacral` w drzewach | M44, W1 | `content.js:3952, 4105, 4428, 4696` | Brak podświetlenia |
| 16 | `arab` wciąż w `SACRAL_CIVS`: tooltip „dlaczego” i gradient arabskiej liczone z sakralności | M30 | `whyTooltip.js:50, 149-151` | Usunąć `arab`; gradient arabskiej z prawa prywatnego/poligamii |
| 17 | Plik indeksu Quincunxa opisuje inną formułę (σ/średnia, kara za nierówność kategorii) niż kod; Koneczny: współmierność to jedna metoda, nie równy rozwój | M9 (OCL s. 61) | `indices/QUINCUNX_COHERENCE_INDEX:66-78` | Opis zgodny z kodem |
| 18 | 4 klucze Zdrowia i Piękna liczone podwójnie w Quincunxie | — | `analyzer.py:404-440` | Liczyć raz |
| 19 | Opisy czasu i małżeństwa różnią się między JSON, UI i DESIGN_DOC (bramińska „poligamizująca”/„czas cykliczny”, chińska „poligamia”, turańska „czas bieżący”) | M16 (OWC s. 82–83, 187–189) | `content.js:5009, 5033`; `DESIGN_DOC.md:207` | Ujednolicić wg profilu po poprawce nr 5 |

### P2: atrybucja, opisy, porządki

| # | Problem | Reguła | Gdzie | Poprawka |
|---|---|---|---|---|
| 20 | Liczby (iloczyn, procenty) podane bez zaznaczenia, że to operacjonalizacja aplikacji; Koneczny pisze, że iloczyn jest „jakościowy, nie ilościowy” | M10 (PD s. 119) | karta wyniku, Quincunx | Dopisek „liczby to miara aplikacji, nie Konecznego” |
| 21 | Tezy wartościujące bez „wg Konecznego”: „Pełnia Cywilizacji… wyłącznie łacińska”, „Tylko łacińska potrafi oszczędzać czas”, zakładka „Pion Łaciński / PION ODNIESIENIA”, „Brak punktów wspólnych z pionem łacińskim” | M56, W1 | `indices/QUINCUNX…:78`, `TIME_MASTERY…:30`; `content.js:4949-5060` | Atrybucja albo neutralna nazwa (decyzja W1 była: bez hierarchii) |
| 22 | Sprzeczne źródło iloczynu: „Prawa dziejowe, rozdz. IV, s. 72” vs „rozdz. VI, s. 121” | M10, M11 | `koneczny_model.json:55`; `konecznyModel.js:1058` | Sprawdzić w PDF i ujednolicić |
| 23 | README pokazuje stary diagram (próg 0.40, arabska sakralna) | M30 | `README.md:98-122` | Zaktualizować |
| 24 | 0 z 369 pytań indeksów ma źródło (dzieło + strona); 11 plików ma źródło tylko dla całego indeksu | M57 | `indices/*` | W v3.0 cytaty z Encyklopedii przy każdej odpowiedzi |
| 25 | Liczba pytań w plikach ≠ liczba kluczy LLM (MORALITY 21/15, PROPERTY 17/13, TIME 24/15, WORK 15/14); RESPONSIBILITY_TYPE nie jest pytany | — | `indices/*` vs schematy | W v3.0 jedno źródło pytań |
| 26 | Martwy kod: progi 0.48/0.25 w tooltipie, `schema_1_spirit`, `test_logic.py` testuje nieistniejącą regułę, `test_model.py` woła wycofane modele | — | `whyTooltip.js:18-22, 299-318`; `analyzer.py:733-750` | Usunąć |
| 27 | Personalizm ≠ indywidualizm, a dwa monizmy (prywatny i publiczny) to różne wartości; klucz `LEGAL_MONISM_PRESENCE` je łączy | M21, M24 (PD s. 86–88, 140–141) | `personalism_scores` | W v3.0 osobno monizm prywatny i publiczny |

## Do decyzji Pawła

- Czy uznać różnice między dziełami (np. „niższość górą” zawsze vs przy równych siłach, liczba cywilizacji 7/18/22) i pokazywać je z datą dzieła (M57)?
- Czy arabska ma zostać „półsakralna” jako osobna ścieżka (OWC s. 208), czy tylko notka jak teraz?

## 13 kluczowych pytań (tylko lista)

Źródło: `shared/koneczny_model.json`, klucz `facts` (specyfikacja v2.0 ma tylko 5 kroków klasyfikatora). Brzmienie dosłowne w `pytania.md`.

1. `religion_governs_all_law` — czy religia obejmuje całe prawo
2. `sacral_variant` — wariant sakralny: wspólnotowy / kastowy
3. `forces_supremacy` — siły duchowe czy fizyczne
4. `family_emancipation` — emancypacja rodziny
5. `marriage_form` — monogamia / półpoligamia / poligamia
6. `public_law_separate` — odrębne prawo publiczne
7. `public_law_under_ethics` — prawo publiczne podległe etyce
8. `camp_order` — ustrój obozowy czy społeczny
9. `society_strata` — społeczeństwo zróżnicowane, samodzielne
10. `nation` — naród
11. `religion_type` — typ religii
12. `society_goal` — cel zrzeszenia
13. `time_stage` — stosunek do czasu

Bez odpowiednika w indeksach: 8, 9, 11, 12.

## Szkic v3.0 (z `pytania.md`, sekcja 4)

369 pytań w 24 indeksach (ok. 300–330 odrębnych) → model odpowiada krótko z cytatem z tekstu, w 3–5 partiach → podsumowanie z odpowiedzi → podsumowanie przechodzi przez 13 pytań (4 pytania bez indeksu zadawać na tekście źródłowym). Realnie 4–7 wywołań LLM. Deterministyczne: dobór cytatów Konecznego (mapa indeks → hasła Encyklopedii), liczby, klasyfikator. Luki w lekturach: HEALTH_STATUS (brak materiału), częściowo BEAUTY_AND_ART, MOTIVATION, WORK_ETHOS, DUTY_SOURCE.

## Wymagania Pawła do v3.0 (z komentarzy)

- **Współmierność (2026-12-08).** Liczyć ją osobno dla każdego z 5 działów quincunxa, odpowiadając na dwa pytania. (1) Czy dział jest uprawiany jedną metodą, czy kilkoma? Kilka metod to sprzeczność, czyli mieszanka (OCL s. 61, 141–142; PD s. 162). (2) Czy dział jest rozwijany, czy zaniedbany? Nierównomierność daje zastój (PD s. 39–40), a pominięty dział czyni cywilizację „niepełną” (MET s. 4; OCL s. 141). Nie karać samej różnicy poziomów między działami, bo „różnice bez sprzeczności” są dozwolone (PD s. 163). Obecny kod liczy średnią geometryczną z karą za sfery ≤0.2 i za brak prymatu Dobra, ale nie pyta o jedność metody w dziale.
- **Rozstrzyganie kolizji (2026-12-08).** Przy sprzeczności rozstrzyga dobro moralne i metoda stawiająca większe wymagania, nie technika ani bogactwo (M58).
