# Materiał wejściowy do v3.0 „Algorytmu Konecznego”: pytania

Stan: 2026-12-08. W `indices/` jest **369 pytań** w 24 plikach indeksów (25. plik, `SPIRIT_SUPREMACY_INDEX`, jest indeksem złożonym bez pytań). **13 pytań kluczowych** to pytania o fakty z `shared/koneczny_model.json` → `facts`. Żadne z 369 pytań indeksów nie ma źródła u Konecznego (dzieło + strona) przypisanego do pojedynczego pytania; 11 plików ma tylko źródło na poziomie indeksu.

Uwaga o ścieżkach: indeksy są pojedynczymi plikami `/home/user/a3/indices/<NAZWA>_INDEX` (nie katalogami). W katalogu jest też `.DS_Store` (pominięty). Znak U+FFFC (pozostałość wklejania) usunięto z cytowanych pytań; poza tym pytania są dosłowne, z literówkami oryginału.

## 1. Trzynaście pytań kluczowych

**Skąd:** `/home/user/a3/shared/koneczny_model.json`, klucz `facts` (13 pozycji; ta sama lista w `extension/services/konecznyModel.js`, czytana przez `backend/koneczny_model.py`). README.md:142, CHANGELOG.md:20 i DESIGN_DOC.md:64 mówią o „13 pytaniach o fakty”.

**Specyfikacja v2.0** (Claude Doc „Algorytm Konecznego 2.0 — metoda, audyt i specyfikacja”, https://claude.ai/artifact/6weKkCvdiD5TeNXDhRDWpn, odczytany konektorem Claude Docs, rev 15) **nie wypisuje tych 13 pytań**. Ma model danych `Question {…}` (sekcja 8.2) i tabelę 5 kroków klasyfikatora (sekcja 8.3): 1. „Czy religia stanowi całość prawa prywatnego i publicznego oraz obyczaju?” 2. „Komu przyznana jest supremacja: siłom duchowym czy fizycznym? (+ warunki: emancypacja rodziny, odrębne prawo publiczne podporządkowane etyce)” 3. „Na czym opiera się życie publiczne: na odrębnym prawie publicznym czy na prawie prywatnym (rodowym, władcy)?” 4. „Ustrój obozowy (zrzeszenie jak armia) czy społeczny?” 5. „Forma małżeństwa: poligamia czy połowiczna poligamia?”. Te 5 kroków to podzbiór 13 pytań poniżej (K01, K03, K04, K06, K07, K08, K05).

| Nr | id | oś | Pytanie (dosłownie, `pl`) | Odpowiedzi | Źródło (z pliku) | Pokrycie w indeksach |
|---|---|---|---|---|---|---|
| K01 | `religion_governs_all_law` | sacral | Czy religia (prawo religijne) stanowi całość prawa prywatnego i publicznego oraz obyczaju, tak że poza nią nie ma osobnego prawa świeckiego? | yes, partly, no, no_data | O wielości cywilizacji, s. 208, 234; O ład w historii, s. 25–28 | SACRALITY_INDEX (Q1 „Czy trójprawo jest częścią tekstów świętych?”, Q2) — pokrywa się częściowo; fallback z sacrality_score. |
| K02 | `sacral_variant` | sacral | Jeśli prawo jest religijne: czy jest związane z przynależnością do wspólnoty rodowo-religijnej, czy z podziałem na kasty? | communal, caste, none, no_data | O wielości cywilizacji, s. 208, 237; O ład w historii, s. 25–28 | SACRALITY_INDEX Q4 (kasty albo plemiona) — częściowo. |
| K03 | `forces_supremacy` | forces | Czy w życiu publicznym pierwszeństwo mają siły duchowe (etyka, sumienie, niezależny Kościół, nauka) przed siłami fizycznymi (siła, władza, pieniądz)? | spiritual, mixed, physical, no_data | O wielości cywilizacji, s. 224–228, 234; Prawa dziejowe, rozdz. IV, s. 72 | SPIRIT_SUPREMACY_INDEX (złożony, bez pytań) — tylko pośrednio; fallback z spirit_supremacy_score. |
| K04 | `family_emancipation` | trojprawo.family | Czy rodzina jest wyemancypowana spod władzy rodu (samodzielna, z własnym majątkiem, syn usamodzielnia się za życia ojca)? | yes, partly, no, no_data | O wielości cywilizacji, s. 78, 237; O ład w historii, s. 14–16 | FAMILY_LAW_AUTONOMY_INDEX Q2 (prawie dosłownie), też PERSONALISM Q4, LEGAL_DUALISM Q17. |
| K05 | `marriage_form` | trojprawo.family | Jaka forma małżeństwa jest uznana przez prawo i obyczaj: monogamia, połowiczna poligamia (np. żona główna i nałożnice), czy poligamia? | monogamy, half_polygamy, polygamy, no_data | O wielości cywilizacji, s. 78, 234, 237 | FAMILY_LAW_AUTONOMY_INDEX Q6 i Q11 (monogamia/poligamia) — bez „połowicznej poligamii”. |
| K06 | `public_law_separate` | law.public_private | Czy istnieje odrębne prawo publiczne, niewywodzone z prawa prywatnego (rodowego albo władcy traktującego państwo jak swoją własność)? | yes, partly, no, no_data | O wielości cywilizacji, s. 219–223, 234, 237 | LEGAL_DUALISM_INDEX (Q1, Q21, Q22), ADMINISTRATIVE Q8 — częściowo. |
| K07 | `public_law_under_ethics` | ethics.public | Czy władza publiczna podlega tej samej etyce co życie prywatne (jedno sumienie, brak racji stanu ponad etyką)? | yes, partly, no, no_data | O wielości cywilizacji, s. 224–228, 237; O ład w historii, s. 33–40 | PUBLIC_MORALITY_TOTALITY_INDEX Q1–Q2, MORALITY_SUPREMACY Q3 — tak. |
| K08 | `camp_order` | law.public_private | Czy zrzeszenie jest zorganizowane jak obóz (władza wodza nad wszystkim, prawo jako rozkaz), czy jako społeczeństwo z samorządnymi grupami? | camp, social, no_data | O wielości cywilizacji, s. 234, 237 | brak osobnego pytania; „ustrój obozowy” jako wątek ujemny w ADMINISTRATIVE Q15, RESPONSIBILITY Q14, CONSCIENCE Q15, JUSTICE Q15. |
| K09 | `society_strata` | development | Czy istnieje społeczeństwo zróżnicowane na warstwy lub stany z własnym samorządem, odrębne od państwa i od rodu? | yes, partly, no, no_data | O ład w historii, s. 14–16; O wielości cywilizacji, s. 237 | brak; pośrednio LEGAL_DUALISM Q13, LAW_SOURCE Q9/Q14, ADMINISTRATIVE Q11. |
| K10 | `nation` | development | Czy zrzeszenie ma ojczyznę i język ojczysty i rozumie się jako wspólnota narodowa wyrosła z historii (a nie z rozkazu władzy)? | yes, partly, no, no_data | O wielości cywilizacji, s. 229–233, 237 | TIME_MASTERY_INDEX Q8 i Q24 — częściowo (bez ojczyzny i języka). |
| K11 | `religion_type` | religion | Jaki jest typ religii w opisanym porządku: uniwersalna (etyczna, dla wszystkich), plemienna lub narodowa, kastowa, państwowa (podporządkowana władzy), czy porządek jest areligijny? | universal, tribal, caste, state, areligious, no_data | Do metodologji nauki o cywilizacji (1925), ogniska krystalizacji; O ład w historii, s. 25–28 | brak; CHURCH_INDEPENDENCE (cezaropapizm, statolatria) daje tylko wariant „państwowa”. |
| K12 | `society_goal` | goal | Jaki cel ma zrzeszenie: cele ponad walką o byt (osoba, naród), sama walka o byt (ustrój obozowy), sprawność machiny państwowej, formalizm religijny, czy trwanie rodu? | beyond_existence, existence_struggle, state_machine, religious_formalism, clan_tradition, no_data | Do metodologji nauki o cywilizacji (1925), ogniska krystalizacji; O wielości cywilizacji, s. 237 | brak odpowiednika. |
| K13 | `time_stage` | time | Jaki najwyższy stopień stosunku do czasu widać w tekście: samo czasomiernictwo, kalendarz, cykle, era (liczenie lat od zdarzenia), czy historyzm (świadome korzystanie z dorobku przeszłości dla przyszłości)? | time_measurement, calendar, cycles, era, historicism, no_data | O wielości cywilizacji, s. 214–218, 236 | TIME_MASTERY_INDEX Q1, Q21, Q22 — tak (czasomiernictwo → era → historyzm). |

`fallback_from_scores` w tym samym pliku: dla K01, K03, K04, K06, K07 odpowiedź może pochodzić z wyniku indeksu (sacrality, spirit_supremacy, family_law_autonomy, legal_dualism, public_morality_totality), gdy tekst milczy. Dla pozostałych 8 nie ma fallbacku.

## 2. Pytania indeksów (369)

Źródło pytania = czy w pliku indeksu przy danym pytaniu stoi dzieło Konecznego i strona. Wynik: **0 z 369**. Numery w nawiasach kwadratowych w QUINCUNX (np. [11-14]) i MORALITY (Q1 [3-5], Q19 [13-15, 43, 44]) to numery przypisów bez nazwy dzieła — nie są źródłem.

| Nr | Indeks | Pytań | Źródło na poziomie indeksu (z pliku) |
|---|---|---|---|
| I01 | ADMINISTRATIVE_RESPONSIBILITY_INDEX | 16 | brak |
| I02 | APOSTERIORI_APRIORI_INDEX | 15 | brak |
| I03 | BEAUTY_AND_ART_INDEX | 10 | brak |
| I04 | CHURCH_INDEPENDENCE_INDEX | 15 | Do metodologji nauki o cywilizacji (1925), ogniska krystalizacji; O ład w historii, s. 25–28 — pytanie o fakt `religion_type` w shared/koneczny_model.json |
| I05 | CONSCIENCE_STATUS_INDEX | 15 | brak |
| I06 | DUTY_SOURCE_PERSONALISTIC_INDEX | 13 | brak |
| I07 | FAMILY_LAW_AUTONOMY_INDEX | 14 | O wielości cywilizacji, s. 78, 237; O ład w historii, s. 14–16 — pytanie o fakt `family_emancipation` w shared/koneczny_model.json; O wielości cywilizacji, s. 78, 234, 237 — pytanie o fakt `marriage_form` w shared/koneczny_model.json |
| I08 | HEALTH_STATUS_INDEX | 10 | brak |
| I09 | INHERITANCE_CONTINUITY_INDEX | 15 | brak |
| I10 | JUSTICE_NATURE_INDEX | 16 | brak |
| I11 | LAW_SOURCE_PLURALISM_INDEX | 20 | brak |
| I12 | LEGAL_DUALISM_INDEX | 25 | O wielości cywilizacji, s. 219–223, 234, 237 — pytanie o fakt `public_law_separate` w shared/koneczny_model.json |
| I13 | MORALITY_SUPREMACY_INDEX | 21 | O wielości cywilizacji, s. 224–228, 237; O ład w historii, s. 33–40 — pytanie o fakt `public_law_under_ethics` w shared/koneczny_model.json |
| I14 | MOTIVATION_INDEX | 14 | brak |
| I15 | ORGANISM_MECHANISM_INDEX | 12 | brak |
| I16 | PERSONALISM_INDEX | 16 | O wielości cywilizacji, s. 234, 237 — pytanie o fakt `camp_order` w shared/koneczny_model.json |
| I17 | PROPERTY_RIGHTS_STABILITY_INDEX | 17 | brak |
| I18 | PUBLIC_MORALITY_TOTALITY_INDEX | 16 | O wielości cywilizacji, s. 224–228, 237; O ład w historii, s. 33–40 — pytanie o fakt `public_law_under_ethics` w shared/koneczny_model.json |
| I19 | QUINCUNX_COHERENCE_INDEX | 11 | Prawa dziejowe (Antyk 1997), s. 121 — „iloczyn społeczny”: uzasadnienie średniej geometrycznej w obliczeniu spójności Quincunxa |
| I20 | RESPONSIBILITY_TYPE_INDEX | 16 | brak |
| I21 | SACRALITY_INDEX | 13 | O wielości cywilizacji, s. 208, 234; O ład w historii, s. 25–28 — pytanie o fakt `religion_governs_all_law` w shared/koneczny_model.json; O wielości cywilizacji, s. 208, 237; O ład w historii, s. 25–28 — pytanie o fakt `sacral_variant` w shared/koneczny_model.json |
| I22 | SPIRIT_SUPREMACY_INDEX | 0 | O wielości cywilizacji, s. 224–228, 234; Prawa dziejowe, rozdz. IV, s. 72 — pytanie o fakt `forces_supremacy` w shared/koneczny_model.json |
| I23 | TIME_MASTERY_INDEX | 24 | O wielości cywilizacji, s. 214–218, 236 — pytanie o fakt `time_stage` w shared/koneczny_model.json |
| I24 | TRUTH_AND_SCIENCE_INDEX | 10 | brak |
| I25 | WORK_ETHOS_INDEX | 15 | brak |
| | **Razem** | **369** | |

### I01 ADMINISTRATIVE_RESPONSIBILITY_INDEX (16)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I01.1** Czy urzędnik odpowiada osobiście za szkody wyrządzone obywatelowi? Czy obywatel może domagać się odszkodowania bezpośrednio od urzędnika za jego złą wolę, niedbalstwo lub nieumiejętność?
- **I01.2** Czy rzetelność urzędnika jest zabezpieczona materialnie? Czy istnieje system kaucji hipotecznych lub poręczeń majątkowych, z których pokrywane są ewentualne straty skarbu państwa lub osób prywatnych (jak w dawnej Polsce)?
- **I01.3** Czy urzędnik posiada „jedno sumienie”? Czy uznaje się, że normy etyczne (Dekalog) obowiązują go w sprawach publicznych tak samo jak w prywatnych, czy też jest on „zwolniony” z moralności na rzecz „dobra państwa”?
- **I01.4** Komu urzędnik jest winien posłuszeństwo w razie konfliktu? Czy najwyższą instancją jest dla niego prawo i słuszność etyczna, czy też bezwzględny rozkaz przełożonego lub „instrukcja”?
- **I01.5** Czy urzędnik jest podmiotem prawa, czy „kółkiem w mechanizmie”? Czy posiada autonomię w podejmowaniu decyzji i ponosi za nie ryzyko, czy jedynie mechanicznie wykonuje procedury, zdejmując z siebie odpowiedzialność?
- **I01.6** Czy istnieje niezawisłe sądownictwo administracyjne? Czy spory między obywatelem a urzędem rozstrzyga sąd niezależny od administracji rządowej?
- **I01.7** Czy urząd jest „bezpłatną służbą obywatelską” czy „płatnym zawodem”? Czy urzędnicy wyżsi to niezależni materialnie obywatele (posesjonaci), czy zawodowi biurokraci żyjący wyłącznie z pensji państwowej i awansów?
- **I01.8** Czy jest dualizm Prawny? Ścisłego rozdziału prawa prywatnego od publicznego. Bez tego państwo (i jego funkcjonariusze) staje się sędzią we własnej sprawie.
- **I01.9** Czy jest personalizm? Uznania, że odpowiedzialność zawsze spoczywa na konkretnej osobie, a nie na bezosobowej „instytucji” czy „urzędzie”.
- **I01.10** Czy jest prymat Etyki nad Prawem? Przekonania, że urzędnik nie może zasłaniać się przepisem, jeśli ten nakazuje czynić zło lub oczywistą niesprawiedliwość.
- **I01.11** Czy jest decentralizacja i samorząd? Przeniesienia jak największej ilości spraw na czynniki obywatelskie, gdzie kontrola społeczna jest bezpośrednia, a odpowiedzialność moralna najwyższa.
- **I01.12** Czy jest państwo Totalne? (Omnipotencja): Tam, gdzie państwo pożera społeczeństwo, urzędnik staje się nieomylnym „kacykiem”, a obywatel bezbronnym petentem.
- **I01.13** Czy istnieje monizm? Monizm Prawa Publicznego: Gdy prawo prywatne zanika, urzędnik przestaje być związany jakimikolwiek roszczeniami obywateli, stając się jedynie wykonawcą woli władcy.
- **I01.14** Czy jest dwoistość etyki? Dwoistość Etyki (Makiawelizm/Protestantyzm): Tam, gdzie uznaje się, że polityka i administracja są „wyjęte” spod etyki chrześcijańskiej, odpowiedzialność urzędnika ogranicza się do formalnej poprawności wobec przełożonego.
- **I01.15** Czy jest ustrój obozowy? Ustrój Obozowy (Turańszczyzna): Gdzie jedynym źródłem prawa jest wola wodza, a urzędnik (funkcjonariusz) jest jedynie niewolnikiem wykonującym rozkazy, co całkowicie znosi jego osobistą odpowiedzialność etyczną.
- **I01.16** Czy jest system "Kormilenia" (Bizantynizm)? Gdy urzędnik „żywi się” na urzędzie, co prowadzi do traktowania państwowości jako pola prywatnego łupu, a nie służby.

### I02 APOSTERIORI_APRIORI_INDEX (15)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I02.1** Czy prawo sankcjonuje realne fakty wynikające ze społecznego doświadczenia (aposteriori)?
- **I02.2** Czy unika się traktowania państwa jako apriorycznego "wychowawcy" społeczeństwa przez ustawy?
- **I02.3** Czy system prawny opiera się na indukcji z doświadczenia i faktów (a nie na dedukcji z odgórnej formuły)?
- **I02.4** Czy jedność zrzeszenia budowana jest organicznie przez różnorodność, a nie narzuconą jednostajność?
- **I02.5** Czy odrzuca się inżynierię społeczną i odgórny kult biur planowania?
- **I02.6** Czy etyka wyprzedza prawo (prawo jest sankcją dla etyki), a nie prawo etykę?
- **I02.7** Czy istnieje historyzm jako podstawa aposteriorycznego prawodawstwa?
- **I02.8** Czy historyzm stanowi żywy fundament ewolucji prawa z doświadczenia pokoleń?
- **I02.9** Czy szanuje się personalizm i wolną wolę uniemożliwiającą ujęcie człowieka w sztywne ramy aprioryzmu?
- **I02.10** Czy istnieje dualizm prawny gwarantujący rozwój praw opartych na tradycji?
- **I02.11** Czy rodzina jest wyemancypowana, by prawo mogło opierać się na doświadczeniu jednostek?
- **I02.12** Czy normy życiowe ewoluują z życiowego doświadczenia (a nie są podane odgórnie raz na zawsze)?
- **I02.13** Czy unika się mechanicznych i sztucznych metod regulowania społeczeństwa?
- **I02.14** Czy prawodawstwo jest wolne od utopijnego planowania urojonych praw apriorycznych?
- **I02.15** Czy unika się nadmiaru ustaw próbujących odgórnie uregulować każdy krok obywatela?

### I03 BEAUTY_AND_ART_INDEX (10)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I03.1** beauty_allegory_of_good: Czy Piękno jest traktowane jako alegoria i uduchowienie Dobra oraz Prawdy?
- **I03.2** full_artistic_freedom: Czy istnieje pełna swoboda twórcza we wszystkich dziedzinach sztuki (plastyka, muzyka, poezja)?
- **I03.3** rejection_of_aniconism: Czy odrzuca się zakazy sakralne krępujące przedstawianie postaci ludzkiej (anikonizm)?
- **I03.4** uplifting_aesthetic_ideals: Czy sztuka dąży do harmonii i wyniesienia ducha (vs kult brzydoty i destrukcji)?
- **I03.5** craftsmanship_aesthetic_spiritualization: Czy rzemiosło i architektura łączą użyteczność z uduchowieniem materiału?
- **I03.6** protection_of_aesthetic_heritage: Czy zabytki i dorobek estetyczny przodków są chronione z szacunku dla historyzmu?
- **I03.7** independent_artistic_patronage: Czy mecenat artystyczny jest wolny od dyktatu biurokracji politycznej?
- **I03.8** art_serving_person_not_state: Czy sztuka służy rozwojowi wolnej osoby, a nie propagowaniu statolatrii?
- **I03.9** moral_sensitivity_in_art: Czy wolność estetyczna szanuje uniwersalną wrażliwość moralną zrzeszenia?
- **I03.10** universal_access_to_culture: Czy kultura estetyczna jest powszechnie dostępna dla wszystkich stanów społecznych?

### I04 CHURCH_INDEPENDENCE_INDEX (15)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: Do metodologji nauki o cywilizacji (1925), ogniska krystalizacji; O ład w historii, s. 25–28 — pytanie o fakt `religion_type` w shared/koneczny_model.json

- **I04.1** Kto ma prawo mianowania i usuwania hierarchów? W cywilizacji łacińskiej jest to wyłączna domena Kościoła; w bizantynizmie i protestantyzmie władca świecki mianuje patriarchów lub jest „summus episcopus”.
- **I04.2** Czy państwo przypisuje sobie prawo do rozstrzygania sporów dogmatycznych? Indeks jest niski tam, gdzie władca (np. cesarz bizantyński) decyduje o prawowierności lub narzuca „syntezy” religijne w celach politycznych.
- **I04.3** Czy Kościół posiada niezawisłość ekonomiczną? Bez własnych dóbr ziemskich i fundacji Kościół staje się zależny od „łaski” władcy lub państwowej pensji, co czyni go „urzędem od liturgii”.
- **I04.4** Czy hierarchia może nakładać sankcje moralne na władcę? Wysoki indeks wymaga uznania, że państwo podlega dekalogowi, a niemoralny władca może zostać wezwany do pokuty lub obłożony klątwą (jak Henryk IV w Canossie).
- **I04.5** Czy prawo kanoniczne jest odrębne od państwowego? Czy Kościół posiada własne sądownictwo w sprawach duchowych i małżeńskich, czy też są one regulowane przez biurokrację państwową?.
- **I04.6** Czy władza świecka jest „brachium saeculare”? Czy państwo jest traktowane jako narzędzie do realizacji celów moralnych (środek), a nie jako cel sam w sobie?.
- **I04.7** Czy istnieje „etyka totalna”? Czy te same zasady moralne obowiązują w życiu prywatnym i publicznym, czy też polityka jest zwolniona z moralności?
- **I04.8** Czy istnieje podział na to co boskie i co cesarskie?
- **I04.9** Czy jest personalizm?
- **I04.10** Czy jest wolność nawracania?
- **I04.11** Czy jest cezaropapizm? Jak jest to władca jest głową Kościoła.
- **I04.12** Czy jest cuius regio?
- **I04.13** Czy jest statolatria?
- **I04.14** Sakralizm jest? Gdzie religia i państwowość są tożsame nie ma miejsca na niezależnie działajace władze kościelne.
- **I04.15** Czy jest biurokracja wyznaniowa jak w Rosji pod okiem oberprokuratora Świàtobliwy Synod.

### I05 CONSCIENCE_STATUS_INDEX (15)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I05.1** Czy odrzuca się pogląd, że poczucie bycia "w porządku" wywodzi się wyłącznie z przestrzegania litery prawa (czy potępia się uznawanie się za moralnego tylko z powodu braku kolizji z aktualnym przepisem)? [+ Podwyższa]
- **I05.2** Czy sumienie uznawane jest za suwerennego sędziego nad prawem stanowionym (i dopuszcza się sytuację, że prawo może być niemoralne, a człowiek ma obowiązek pójść za głosem sumienia)? [+ Podwyższa]
- **I05.3** Czy odrzuca się zjawisko "elephantiasis ustawodawczej" (skodyfikowanie wszystkiego, co krępuje sferę sumienia jednostki i czyni człowieka nieodpowiedzialnym trybikiem)? [+ Podwyższa]
- **I05.4** Czy urzędnik lub żołnierz ma prawo i obowiązek odmówić wykonania rozkazu sprzecznego z Dekalogiem i sumieniem (odrzucenie zasady, że państwo stoi poza etyką)? [+ Podwyższa]
- **I05.5** Czy istnieje instytucja indywidualnego rachunku sumienia i osobistej odpowiedzialności przed Bogiem za każdą myśl i uczynek (np. symbol spowiedzi usznej)? [+ Podwyższa]
- **I05.6** Czy odrzuca się ślepy formalizm prawny (strictum ius - nadużywanie litery kodeksu wbrew słuszności i sumieniu)? [+ Podwyższa]
- **I05.7** Czy etyka uznawana jest za przodowniczkę prawa (prawo wywodzi się z etyki, a nie etyka jako dział administracji lub pochodna siły państwa)? [+ Podwyższa]
- **I05.8** Czy uznaje się personalizm – że jednostka jest suwerennym podmiotem posiadającym wolną wolę i bezpośredni stosunek do Boga i własnego sumienia? [+ Podwyższa]
- **I05.9** Czy uznaje się prymat Dobra (etykę totalną) – że państwo, polityka i prawo podlegają tym samym normom etycznym co życie prywatne? [+ Podwyższa]
- **I05.10** Czy istnieje ścisły dualizm prawny (rozdział sfery publicznej od prywatnej gwarantujący wolność sumienia niedostępną dla ingerencji państwa)? [+ Podwyższa]
- **I05.11** Czy prawo jest aposterioryczne (wyrasta z doświadczenia i etyki społeczeństwa, a nie jest narzucane apriorycznie według apriorycznego planu)? [+ Podwyższa]
- **I05.12** Czy odrzuca się wywłaszczenie sumienia przez sakralną kazuistykę prawną (gdzie drobiazgowość przepisów zastępuje potrzebę posiadania osobistego sumienia)? [+ Podwyższa]
- **I05.13** Czy odrzuca się bizantynizm i statolatrię (gdzie państwo uznaje się za wszechwładne i nieomylne, a biurokracja wprowadza mrok prawny zwalniający z odpowiedzialności)? [+ Podwyższa]
- **I05.14** Czy odrzuca się socjalizm i marksizm (gdzie sumienie sprowadza się do bojaźni przed szkodliwymi następstwami sprzeciwu wobec gromady)? [+ Podwyższa]
- **I05.15** Czy odrzuca się turański ustrój obozowy (gdzie jedynym źródłem obowiązku jest wola wodza i mechaniczny przymus znoszący osobistą odpowiedzialność etyczną)? [+ Podwyższa]

### I06 DUTY_SOURCE_PERSONALISTIC_INDEX (13)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I06.1** Czy poczucie obowiązku etycznego wyprzedza prawo stanowione (prawo jest tylko pieczęcią na etyce)? [+ Podwyższa]
- **I06.2** Czy jednostka spełnia obowiązki z własnej woli i dobrowolnego przekonania (zamiast lęku przed przymusem)? [+ Podwyższa]
- **I06.3** Czy relacja z Siłą Wyższą i sumieniem jest bezpośrednia i osobista (odpowiedzialność przed Bogiem)? [+ Podwyższa]
- **I06.4** Czy najwyższą instancją odwoławczą dla człowieka jest jego osobiste sumienie (autokrytyka moralna)? [+ Podwyższa]
- **I06.5** Czy raz podjęty obowiązek etyczny trwa niezależnie od możliwości sakralnego zrzucenia zobowiązania? [+ Podwyższa]
- **I06.6** Czy obowiązek etyczny odnosi się uniwersalnie do każdego człowieka (bliźniego), a nie tylko do własnej kasty? [+ Podwyższa]
- **I06.7** Czy poczucie obowiązku pobudza jednostkę do samodzielnej twórczości i inicjatywy? [+ Podwyższa]
- **I06.8** Czy uznaje się bezwzględny prymat etyki nad prawem (prawo musi oglądać się na sumienie)? [+ Podwyższa]
- **I06.9** Czy istnieje praktyka osobistej, szczegółowej samooceny i spowiedzi za każdą myśl, mowę i uczynek? [+ Podwyższa]
- **I06.10** Czy odrzuca się statolatrię i nieomylność państwa zwalniające urzędnika z odpowiedzialności przed sumieniem? [+ Podwyższa]
- **I06.11** Czy odrzuca się turański ustrój obozowy, gdzie jedynym źródłem obowiązku jest rozkaz wodza? [+ Podwyższa]
- **I06.12** Czy odrzuca się sakralny legalizm i drobiazgową kazuistykę przepisów zastępującą sumienie? [+ Podwyższa]
- **I06.13** Czy odrzuca się kolektywizm i rewolucjonizm uszczęśliwiający ludzi pod przymusem? [+ Podwyższa]

### I07 FAMILY_LAW_AUTONOMY_INDEX (14)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: O wielości cywilizacji, s. 78, 237; O ład w historii, s. 14–16 — pytanie o fakt `family_emancipation` w shared/koneczny_model.json; O wielości cywilizacji, s. 78, 234, 237 — pytanie o fakt `marriage_form` w shared/koneczny_model.json

- **I07.1** Czy syn jest samodzielny gdy pełnoletni?
- **I07.2** Czy zachodzi emancypacja rodziny z rodu? Czy rodzina stanowi odrębną, samodzielną jednostkę, czy jest wchłonięta przez ustrój rodowy (klanowy), w którym decyduje starosta rodowy?
- **I07.3** Czy syn uzyskuje pełnoletność i pełnoprawność za życia ojca? Czy dorosły mężczyzna może posiadać własny majątek i decydować o sobie, czy pozostaje „własnością” ojca aż do jego śmierci (jak w cywilizacji chińskiej czy bramińskiej)?
- **I07.4** Czy żona jest traktowana jako osoba wolna? Czy posiada własne prawo osobiste i majątkowe, czy też jest uznawana za przedmiot własności męża (np. poprzez kupno branki lub system lewiratu)?
- **I07.5** Czy małżeństwo opiera się na dobrowolnej ugodzie stron? Czy narzeczeni sami decydują o związku, czy jest on aranżowany lub przymusowy na mocy decyzji ojca lub kasty?
- **I07.6** Czy istnieje monogamia dożywotnia? Czy system prawny i obyczajowy wyklucza wielożeństwo oraz łatwe, jednostronne rozwody (charakterystyczne dla cywilizacji poza łacińską)?
- **I07.7** Czy państwo/religia ingeruje w metodę życia domowego? Czy przepisy zewnętrzne rozstrzygają o higienie, posiłkach czy sposobie spania, zastępując autonomiczną decyzję rodziny (sakralizm)?
- **I07.8** Czy rodzina posiada prawo do wyłącznej opieki i wychowania dzieci? Czy to rodzice decydują o edukacji i przyszłości potomstwa, czy też państwo lub wspólnota roszczą sobie do tego wyłączne prawo?
- **I07.9** Czy istnieje własność niezawisła od rodu czy państwa?
- **I07.10** Czy rodzinne prawo to teren niedostępny dla państwa? Państwo ma chronić rodzinę a nie nią zarządzać.
- **I07.11** Czy istnieje poligamia?
- **I07.12** Czy państwo rości sobie prawo regulowania życia prywatnego?
- **I07.13** Czy autonomia rodziny znika na rzecz państwa?
- **I07.14** Czy jest sakralizacja życia?

### I08 HEALTH_STATUS_INDEX (10)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I08.1** public_scientific_health_duty: Czy ochrona zdrowia opiera się na przyrodzonej nauce i medycynie (zamiast sakralizmu/rytuału)?
- **I08.2** res_sacra_miser_ethics: Czy obowiązuje zasada res sacra miser (cierpiący bliźni jest świętością)?
- **I08.3** patient_person_dignity: Czy medycyna szanuje godność i sumienie pacjenta jako wolnej osoby?
- **I08.4** rejection_of_medical_killing: Czy odrzuca się zabójstwo medyczne (eutanazja, eugenika) na rzecz ochrony życia?
- **I08.5** independent_medical_profession: Czy istnieje samorząd i instytucja lekarska niepodporządkowana biurokracji państwowej?
- **I08.6** public_hygiene_and_sanitation: Czy państwo dba o czystość środowiska, wodociągi i higienę publiczną z motywów etycznych?
- **I08.7** no_body_exploitation: Czy odrzuca się traktowanie ciała ludzkiego jako przedmiotu wyzysku lub eksperymentów?
- **I08.8** physician_conscience_clause: Czy lekarz ma autonomiczną swobodę wyboru leczenia zgodną z wiedzą i sumieniem?
- **I08.9** non_discriminatory_care: Czy pomoc medyczna jest dostępna bez dyskryminacji kastowej czy majątkowej?
- **I08.10** rational_disease_prevention: Czy odrzuca się zabobony i magię na rzecz racjonalnej profilaktyki medycznej?

### I09 INHERITANCE_CONTINUITY_INDEX (15)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I09.1** Czy dziedziczenie jest uznawane za przedłużenie osobowości rodziców w dzieciach? Czy prawo traktuje spadek jako naturalną kontynuację życia rodziny, czy jedynie jako techniczny transfer dóbr?
- **I09.2** Czy państwo obciąża spadki wysokimi podatkami? Czy dąży się do znoszenia tych ciężarów, czy też podatki są formą systematycznego „wywłaszczania” rodzin i sproletaryzowania obywateli?
- **I09.3** Czy istnieją instytucje typu majoratów lub niepodzielności majątku?
- **I09.4** Czy prawo dopuszcza (lub zachęca do) utrzymywania nieruchomości w całości, by zapobiec rozdrobnieniu, które niszczy potęgę ekonomiczną rodziny?
- **I09.5** Czy dziedziczenie dotyczy przede wszystkim własności nieruchomej?
- **I09.6** Czy ideałem jest trwanie rodziny na „ojcowiźnie” (ziemi, domu), co daje niezawisłość duchową, czy też mienia ruchomego, co sprzyja spekulacji i częstym zmianom właścicieli?
- **I09.7** Czy synowie uzyskują pełnię praw spadkowych dopiero po śmierci ojca? Czy w ustroju rodowym syn jest „własnością” ojca i nie posiada niczego na własność aż do jego zgonu?
- **I09.8** Czy występuje uprzywilejowanie pierworodnego (primogenitura)? Czy najstarszy syn otrzymuje np. „podwójną część spadku”, co pozwala mu utrzymać integralność majątku i tradycję rodową?
- **I09.9** Czy jest emancypacja rodziny? Dopóki trwa ustrój rodowy (gromadny), jednostka nie posiada własności osobistej, a wszystko należy do starosty rodowego. Dziedziczenie indywidualne zaczyna się tam, gdzie rodzina wyodrębniła się z klanu.
- **I09.10** Czy jest monogamia dożywotnia? Stabilna rodzina monogamiczna jest jedynym środowiskiem, w którym mienie nieruchome może trwać przez wieki. Rozbicie rodziny przez poligamię lub łatwe rozwody zawsze prowadzi do ataku na trwałość własności.
- **I09.11** Czy jest historyzm i Nazwiska Dziedziczne? Ciągłość nazwiska jest technicznym symbolem ciągłości dziedzictwa, łączącym pokolenia przeszłe z przyszłymi.
- **I09.12** Czy panuje system „używalności” zamiast własności? Gdy ziemia uznawana jest za własność bóstwa lub państwa, a majątki podlegają okresowym zwrotom, stała akumulacja pokoleniowa jest niemożliwa.
- **I09.13** Czy dominuje kapitał ruchomy i spekulacyjny? Gdy majątek jest traktowany jedynie jako „czasowa lokata kapitału”, która powinna jak najczęściej zmieniać właściciela, ciągłość rodzinna mienia zanik.
- **I09.14** Czy występuje Monizm Prawny (Statolatria): Tam, gdzie państwo (lub władca w turańszczyźnie) jest najwyższym właścicielem wszystkiego, a obywatel jedynie czasowym „posiadaczem”, dziedziczenie zależy od łaski władzy, a nie od prawa.
- **I09.15** Czy szerzą się ideologie kolektywistyczne (np. Socjalizm)? Które jawnie dążą do zniesienia dziedziczenia bezpośredniego, by uczynić ludzi „stertami drobnych ziarn piasku zależnymi od wiatru”.

### I10 JUSTICE_NATURE_INDEX (16)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I10.1** Czy etyczne poczucie "słuszności" stoi ponad martwą literą prawa (wyrok zgodny z ustawą może być uznamy za bezprawny, jeśli urąga etyce)? [+ Podwyższa]
- **I10.2** Czy sędzia ma prawo i obowiązek orzekać według sumienia i słuszności (zamiast być maszynką do stosowania paragrafów)? [+ Podwyższa]
- **I10.3** Czy uznaje się, że prawo wywodzi się z etyki i musi być pieczęcią na uprzednio uznanych postulatach etycznych? [+ Podwyższa]
- **I10.4** Czy odrzuca się ślepy formalizm prawny (strictum ius - używanie zapisu umowy do wyrządzania oczywistej krzywdy)? [+ Podwyższa]
- **I10.5** Czy państwo i jego ustawy bezwzględnie podlegają normom moralnym (państwo nie może czynić zła moralnym)? [+ Podwyższa]
- **I10.6** Czy uznaje się, że sprawiedliwość wymaga miłosierdzia i korekty etycznej niedoskonałego prawa ludzkiego? [+ Podwyższa]
- **I10.7** Czy odrzuca się "elephantiasis ustawodawczą" (skodyfikowanie wszystkiego pożerające sferę sumienia)? [+ Podwyższa]
- **I10.8** Czy uznaje się prymat Dobra nad prawem (że bezprawiem jest wszystko, co kłóci się z powszechną etyką)? [+ Podwyższa]
- **I10.9** Czy prawo uznawane jest za aposterioryczne (wyrastające z doświadczenia historycznego, a nie z wymyślonych planów)? [+ Podwyższa]
- **I10.10** Czy istnieje ścisły dualizm prawny (rozdział prawa prywatnego od publicznego przy podległości obu powszechnej etyce)? [+ Podwyższa]
- **I10.11** Czy przyznaje się sądom pełną niezawisłość w ocenie, czy dana ustawa jest zgodna ze słusznością i dobrymi obyczajami? [+ Podwyższa]
- **I10.12** Czy odrzuca się stan, w którym litera prawa zastępuje i pożera sumienie oraz normy etyczne? [+ Podwyższa]
- **I10.13** Czy odrzuca się sakralną kazuistykę prawną troszczącą się o litery przepisu zamiast o sprawiedliwą myśl? [+ Podwyższa]
- **I10.14** Czy odrzuca się bizantyńską statolatrię, gdzie "dobro państwa" i wola władcy usprawiedliwiają łamanie etyki? [+ Podwyższa]
- **I10.15** Czy odrzuca się turański ustrój obozowy, w którym źródłem sprawiedliwości jest kaprys wodza lub siła fizyczna? [+ Podwyższa]
- **I10.16** Czy odrzuca się socjalizm i kolektywizm zastępujący sumienie sędziego bojaźnią przed wolą gromady? [+ Podwyższa]

### I11 LAW_SOURCE_PLURALISM_INDEX (20)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I11.1** Czy prawo ma wiele współistniejących źródeł, takich jak prawo naturalne, etyka, zwyczaj, rozum, religia, ustawodawstwo?
- **I11.2** Czy odrzuca się monopol jednego wyłącznego źródła prawa (np. państwa lub dyktatora)?
- **I11.3** Czy prawo traktuje się jako odkrywane z życia i zwyczaju (a nie odgórnie narzucane)?
- **I11.4** Czy istnieje coś co może zakwestionować obowiązujące prawo jako niesprawiedliwe?
- **I11.5** Czy prawo może być osądzane pod kątem etyki?
- **I11.6** Czy uznaje się, że prawo stanowione może być złe i niesprawiedliwe?
- **I11.7** Czy prawo podlega weryfikacji przez rozum i etykę?
- **I11.8** Czy państwo uznaje prawo zwyczajowe za równorzędne z pisanym?
- **I11.9** Czy grupy społeczne (stany, zawody, korporacje) mają prawo do tworzenia własnych statutów?
- **I11.10** Czy władca i państwo są w pełni podlegli prawu?
- **I11.11** Czy prawo wywodzi się z uniwersalnej etyki (a nie ze sztywnego dogmatu)?
- **I11.12** Czy istnieje Prawo Narodów (Ius Gentium) obok prawa rodzimego?
- **I11.13** Czy prawo powstaje z życiowego doświadczenia społeczeństwa (aposterioryzm)?
- **I11.14** Czy istnieją niezależne korporacje, samorządy i autonomiczne organizacje?
- **I11.15** Czy istnieje ścisły podział na sferę prawa prywatnego i publicznego?
- **I11.16** Czy istnieje bezwzględny prymat społeczeństwa nad państwem?
- **I11.17** Czy odrzuca się istnienie jednego, sztywnego i niezmiennego źródła prawa?
- **I11.18** Czy odrzuca się samowolę i wyłączność woli wodza jako jedynego źródła prawa?
- **I11.19** Czy odrzuca się monopol państwa w stanowieniu prawa (uznając prawo zwyczajowe/społeczne)?
- **I11.20** Czy prawodawstwo jest wolne od apriorycznej doktryny socjalistycznej niszczącej tradycję?

### I12 LEGAL_DUALISM_INDEX (25)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: O wielości cywilizacji, s. 219–223, 234, 237 — pytanie o fakt `public_law_separate` w shared/koneczny_model.json

- **I12.1** Czy państwo uznaje niezależną od siebie sferę praw prywatnych jednostki?
- **I12.2** Czy rodzina posiada pełną autonomię niezależną od państwa?
- **I12.3** Czy własność prywatna jest bezwzględnie chroniona i wolna od konfiskat?
- **I12.4** Czy dziedziczenie podlega prawu naturalnemu i zależy wyłącznie od woli rodziny?
- **I12.5** Czy istnieją obiektywne i realne granice władzy państwowej?
- **I12.6** Czy istnieje nieskrępowane prawo sprzeciwu (opozycji) wobec władzy?
- **I12.7** Czy państwo jest w pełni podporządkowane uniwersalnej moralności?
- **I12.8** Czy zachowany jest podział na to co boskie (duchowe) i cesarskie (świeckie)?
- **I12.9** Czy król/państwo podlegają dokładnie tym samym normom etycznym co obywatele?
- **I12.10** Czy sędziowie są odrębnym organem niezależnym od administracji?
- **I12.11** Czy istnieje odpowiedzialność urzędnika przed obywatelem za wyrządzone szkody?
- **I12.12** Czy prawo wywodzi się z aposteriorycznego doświadczenia etycznego społeczeństwa?
- **I12.13** Czy istnieje pełna autonomia organizacji i zrzeszeń?
- **I12.14** Czy własność ziemska jest pełna i wolna od łaski władcy?
- **I12.15** Czy państwo uznaje i toleruje prawa lokalne i zwyczajowe?
- **I12.16** Czy prawo musi się oglądać na sumienie i słuszność etyczną?
- **I12.17** Czy rodzina jest w pełni wyemancypowana ze struktur rodowych?
- **I12.18** Czy istnieje bezwzględny prymat społeczeństwa nad państwem?
- **I12.19** Czy państwo traktowane jest jako środek, a społeczeństwo jako cel?
- **I12.20** Czy Kościół jest w pełni niezależny od państwa?
- **I12.21** Czy odrzuca się zjawisko statolatrii i monizmu prawa publicznego?
- **I12.22** Czy unika się monizmu prawa prywatnego (np. na wzór turański)?
- **I12.23** Czy mieszkańcy są wolni (a nie niewolnikami lub zakładnikami władcy)?
- **I12.24** Czy istnieje autonomiczne prawo świeckie (brak wyłączności prawa rytualnego)?
- **I12.25** Czy unika się nadmiaru przepisów pochłaniających prawo prywatne?

### I13 MORALITY_SUPREMACY_INDEX (21)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: O wielości cywilizacji, s. 224–228, 237; O ład w historii, s. 33–40 — pytanie o fakt `public_law_under_ethics` w shared/koneczny_model.json

- **I13.1** Czy prawo jest traktowane jedynie jako „pieczęć na postulatach etycznych” [3-5], czy też moralność wywodzi się z litery prawa (legalizm)?
- **I13.2** Czy jest etyka Totalna vs Dwoistość Etyki?
- **I13.3** Czy te same zasady moralne obowiązują w życiu prywatnym i publicznym (polityce), czy też polityka jest „zwolniona” z moralności (bizantynizm, turańszczyzna)?
- **I13.4** Czy etyka ma prymat nad Dobrobytem?
- **I13.5** Czy w razie kolizji interesu materialnego z zasadą etyczną, zrzeszenie uznaje, że „utylitaryzm winien być moralny”, a nie moralność utylitarna?
- **I13.6** Czy etyka ma prymat nad Prawdą (Nauką)? Czy dopuszcza się eksperymenty naukowe lub popularyzację wiedzy, które rażą poczucie moralne (np. eugenika, amoralna inżynieria społeczna)?
- **I13.7** Czy jest prymat nad sztuką?
- **I13.8** Czy sztuka i estetyka są podporządkowane wymogom etycznym, czy też panuje estetyzm dopuszczający „szpetotę moralną” w imię artyzmu?
- **I13.9** Czy jest dobrowolność vs Przymus?
- **I13.10** Czy rozwój moralny opiera się na dobrowolnym poczuciu obowiązku, czy też „moralnym” nazywa się jedynie zewnętrzne posłuszeństwo wymuszone sankcją karną?
- **I13.11** Czy jest sankcja Sumienia?
- **I13.12** Czy najwyższą instancją odwoławczą dla jednostki jest jej sumienie (autokrytyka moralna), czy też martwy paragraf zdejmujący z człowieka odpowiedzialność?
- **I13.13** Czy jest uznania Etyki za Kategorję Panującą by sprostać wymaganiom wysokiego indeksu
- **I13.14** W quincunxie Dobro musi stać na szczycie; wszystkie inne kategorie są współmierne, ale w razie sprzeczności decyduje postulat moralny?
- **I13.15** Czy jest Etyka Totalna? Państwo, polityka i wojsko muszą podlegać dekalogowi. Nie ma „racjonalnego” powodu, by urzędnik lub wódz był zwolniony z uczciwości.
- **I13.16** Czy jest osobisty stosunek do Boga i osobista odpowiedzialność przed sumieniem (symbolizowana przez spowiedź indywidualną) gwarantują, że etyka nie rozpuści się w bezosobowej „gromadności?
- **I13.17** Czy jest prymat Etyki nad Prawem? Prawo, które kłóci się z etyką, uznawane jest za bezprawie i „latrocinium” (wielkie zbójstwo).
- **I13.18** Czy jak w Cywilizacji Żydowskiej jest legalizm? Tutaj etyka opiera się na prawie; to, co nie jest zakazane paragrafem, jest moralnie obojętne. „Elephantiasis prawa” pożera miejsce na rozwój sumienia.
- **I13.19** Czy jak w Bizantynizmie i Turańszczyźnie (Amoralizm Państwowy):** Życie publiczne jest zwolnione z etyki. Moralność kończy się na progu urzędu, a „dobro państwa” (statolatria) staje się najwyższym prawem, pozwalającym na kłamstwo i gwałt [13-15, 43, 44].
- **I13.20** Czy jak w Systemach Monistycznych (Biologizm/Materializm), Tam, gdzie człowieka traktuje się jako cząstkę przyrody podległą jedynie prawom fizycznym lub biologicznym (np. „walce o byt”), odpowiedzialność moralna znika, a etyka staje się „zbędnym balastem’
- **I13.21** Czy jest jak W Cywilizacji Chińskiej (Tradycjonalizm)? Gdzie etyka bywa zastąpiona przez sztywny ceremoniał i etykietę (grzeczność zewnętrzną), a „świętość” jest trafem urodzenia, co blokuje postęp moralny?

### I14 MOTIVATION_INDEX (14)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I14.1** Czy Prawda i nauka są szukane dla nich samych (czysta ciekawość naukowa bez wymogu natychmiastowego zysku)? [+ Podwyższa]
- **I14.2** Czy relacja z Siłą Wyższą i wiara opierają się na bezinteresownej miłości (zamiast kontraktu "coś za coś")? [+ Podwyższa]
- **I14.3** Czy szanuje się zasadę "res sacra miser" (cierpiący jest rzeczą świętą) nakazującą bezinteresowną pomoc? [+ Podwyższa]
- **I14.4** Czy dążenie do zysku materialnego i utylitaryzm są bezwzględnie podporządkowane normie moralnej? [+ Podwyższa]
- **I14.5** Czy służba publiczna jest pełniona dla ideału Dobra wspólnego (bez traktowania państwa jako łupu)? [+ Podwyższa]
- **I14.6** Czy sztuka i twórczość kulturowa służą irracjonalnemu i bezinteresownemu pędowi ku Pięknu? [+ Podwyższa]
- **I14.7** Czy w systemie etycznym kładzie się nacisk na wartość dobrowolnego poświęcenia i wyrzeczenia? [+ Podwyższa]
- **I14.8** Czy etyka uznawana jest za przodowniczkę i hegemonizującą instancję nad polityką i prawem? [+ Podwyższa]
- **I14.9** Czy człowiek traktowany jest podmiotowo jako cel sam w sobie, a nie jako użytkowe narzędzie? [+ Podwyższa]
- **I14.10** Czy o wartości czynu decyduje uświęcenie wewnętrznej intencji (a nie tylko zewnętrzny efekt)? [+ Podwyższa]
- **I14.11** Czy odrzuca się czysty utylitaryzm transakcyjny uzależniający moralność od kalkulacji zysku? [+ Podwyższa]
- **I14.12** Czy odrzuca się religijność kontraktową (traktującą relację z bóstwem jako prawniczy pakt)? [+ Podwyższa]
- **I14.13** Czy odrzuca się utylitaryzm totalny zabijający wolny pęd do wiedzy i sztuki? [+ Podwyższa]
- **I14.14** Czy odrzuca się biologistyczne elimnowanie słabych i etykę opartą na sile fizycznej lub obozowej? [+ Podwyższa]

### I15 ORGANISM_MECHANISM_INDEX (12)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I15.1** Czy zrzeszenie posiada wewnętrzną zdolność do samoleczenia i organicznego rozwoju własnymi siłami?
- **I15.2** Czy jedność zrzeszenia budowana jest poprzez rozwój różnorodności stanowej i lokalnej?
- **I15.3** Czy odrzuca się traktowanie społeczeństwa jak bezdusznej maszyny/mechanizmu ("rządów inżynierskich")?
- **I15.4** Czy motorem działania społeczeństwa jest kultura czynu i własna inicjatywa (a nie bierność)?
- **I15.5** Czy zrzeszenie jest wolne od patologicznego przerostu biurokracji (elephantiasis)?
- **I15.6** Czy zrzeszenie uznaje rolę idei i abstraktów wykraczających poza czysty materializm?
- **I15.7** Czy państwo jest narzędziem (środkiem) służącym społeczeństwu, a nie celem samym w sobie?
- **I15.8** Czy panuje personalizm i bezwzględny szacunek dla wolnej woli człowieka?
- **I15.9** Czy istnieje dualizm prawny stanowiący oparcie dla wolnego społeczeństwa?
- **I15.10** Czy organizm społeczny wyrasta z tradycji i doświadczeń pokoleń (historyzm i aposterioryzm)?
- **I15.11** Czy odrzuca się aprioryzm i odgórne planowanie sztucznych relacji społecznych?
- **I15.12** Czy zrzeszenie opiera się na dobrowolnych więziach społecznych zamiast na przymusie państwowym?

### I16 PERSONALISM_INDEX (16)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: O wielości cywilizacji, s. 234, 237 — pytanie o fakt `camp_order` w shared/koneczny_model.json

- **I16.1** Czy relacja z Bogiem/etyką ma charakter indywidualny i osobisty (a nie gromadny)?
- **I16.2** Czy odpowiedzialność prawna i moralna jest wyłącznie osobista (a nie zbiorowa)?
- **I16.3** Czy spowiedź/wyznanie jest osobiste, a nie narzucone gromadnie?
- **I16.4** Czy rodzina jest wyemancypowana ze struktur rodowych, a syn usamodzielniony za życia ojca?
- **I16.5** Czy kobieta posiada pełną wolność osobistą (nie będąc własnością rodu ani klanu)?
- **I16.6** Czy istnieje własność prywatna dająca jednostce niezależność od władzy państwowej?
- **I16.7** Czy obowiązek moralny wobec bliźniego ma charakter uniwersalny (dotyczy każdego człowieka)?
- **I16.8** Czy pracę traktuje się jako uświęcenie i wolny wybór (a nie przymusowy ciężar)?
- **I16.9** Czy wykształcone jest głębokie poczucie osobistej odpowiedzialności moralnej?
- **I16.10** Czy istnieje wyemancypowana rodzina stanowiąca fundament personalizmu?
- **I16.11** Czy odrzuca się sztywny status społeczny wynikający wyłącznie z przywileju urodzenia?
- **I16.12** Czy odrzuca się ustrój kastowy uniemożliwiający osobisty rozwój jednostki?
- **I16.13** Czy unika się monizmu prawnego sprowadzającego wolną osobę do roli bezosobowego trybiku?
- **I16.14** Czy odrzuca się mechanicyzm traktujący personalizm i wolność jako anarchię?
- **I16.15** Czy kultywuje się historyzm widziany przez pryzmat osób i przodków (a nie bezosobowej masy)?
- **I16.16** Czy funkcjonują dziedziczne nazwiska rodzinne będące symbolem godności osobowej?

### I17 PROPERTY_RIGHTS_STABILITY_INDEX (17)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I17.1** Czy jest własność bezwzględna czy „używalność”?Czy obywatel posiada grunt na własność bezwzględną, czy jest jedynie jego „używalnikiem” (usufrukt), podczas gdy właścicielem najwyższym jest bóstwo lub państwo?
- **I17.2** Hierarchia mienia: nieruchome czy ruchome?
- **I17.3** Czy ideałem cywilizacyjnym jest posiadanie mienia nieruchomego (ziemi, domu), dającego „niezawisłość duchową”, czy też mienia ruchomego (kapitału, akcji), co sprzyja spekulacji?
- **I17.4** Zasada „Neminem Captivabimus” Czy państwo może skonfiskować majątek bez prawomocnego wyroku sądowego, czy też własność jest chroniona przed arbitralną decyzją władzy?
- **I17.5** Czy jest ciągłość rodzinna mienia?
- **I17.6** Czy prawo i obyczaj sprzyjają utrzymaniu majątku w rękach tej samej rodziny przez pokolenia, czy też dążą do „ułatwienia obrotu”, co prowadzi do częstej zmiany właścicieli?
- **I17.7** Czy państwo obciąża spadki wysokimi podatkami (zmierzając do sproletaryzowania obywateli), czy też uznaje dziedziczenie za przedłużenie osobowości rodziców w dzieciach?
- **I17.8** Czy urzędnik państwowy odpowiada za błędy własnym majątkiem (kaucja hipoteczna), czy też jest chroniony przez mechanizm państwowy kosztem obywatela?
- **I17.9** Czy jest zasada „Ius Primi Occupantis”?
- **I17.10** Czy tytuł własności wywodzi się z pracy i „ożywienia ziemi”, czy z łaski i nadania władcy, które może być w każdej chwili cofnięte?
- **I17.11** Czy jest monogamia dożywotnia? Koneczny wykazał, że własność osobista nie utrzyma się bez monogamii; rozbicie rodziny zawsze prowadzi do ataku na własność prywatną.
- **I17.12** Czy jest emancypacja syna od rodu? Syn musi mieć prawo do posiadania własnego, niezależnego majątku za życia ojca. W ustroju rodowym (gromadnym) stabilna własność indywidualna nie istnieje, bo wszystko należy do starosty rodowego.
- **I17.13** Czy jest dualizm prawny? Własność musi należeć do sfery prawa prywatnego, niedostępnej dla ingerencji państwa, chyba że w drodze sprawiedliwego odszkodowania
- **I17.14** Czy jest monizm prawny prywatny albo publiczny?
- **I17.15** Czy występuje sakralizacja majątku?Ziemia należy do Jehowy, co wymusza np. zwroty majątków w roku jubileuszowym, uniemożliwiając stałą akumulację i ewolucję gospodarczą
- **I17.16** Czy dominuje fiskalizm i biurokracja (Bizantynizm)? Państwo nakłada ciężary podatkowe przekraczające rentowność, a biurokracja kontroluje każdy przejaw inicjatywy prywatnej, co prowadzi do „nienormalnego stanu w życiu zbiorowym”.
- **I17.17** Czy szerzy się socjalizm i kolektywizm? Jako prądy dążące do „sproletaryzowania” społeczeństwa i zniesienia dziedziczenia, co Koneczny uważał za drogę do upadku cywilizacji.

### I18 PUBLIC_MORALITY_TOTALITY_INDEX (16)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: O wielości cywilizacji, s. 224–228, 237; O ład w historii, s. 33–40 — pytanie o fakt `public_law_under_ethics` w shared/koneczny_model.json

- **I18.1** Czy odrzuca się koncepcję „dwóch sumień”? Czy uznaje się, że urzędnik, żołnierz czy poseł nie może mieć odrębnego sumienia dla spraw publicznych, a innego dla prywatnych?
- **I18.2** Czy państwo podlega dekalogowi? Czy przyjmuje się, że przyrodzone prawo moralne obowiązuje państwo w tej samej mierze co jednostkę i rodzinę?
- **I18.3** Czy polityka jest dziedziną etyczną? Czy panuje przekonanie, że polityka winna być oparta na etyce (np. katolickiej), czy też jest od niej „zwolniona”?
- **I18.4** Czy prawo sprzeczne z etyką jest uznawane za bezprawie? Czy stosuje się zasadę quid sint regna remota iusticia, nisi magna latrocinia (czymże są państwa bez sprawiedliwości, jeśli nie wielkimi zbójstwami)?
- **I18.5** Czy zło popełnione „w imieniu państwa” pozostaje złem? Czy uznaje się, że państwo nie ma mocy czynienia zła moralnym i dozwolonym tylko dlatego, że służy to jego potędze?
- **I18.6** Czy od osób publicznych wymaga się surowszej etyki? Czy przyjmuje się, że w sprawach publicznych etyka winna być jeszcze surowsza niż w prywatnych, m.in. ze względu na brak przedawnienia win wobec narodu?
- **I18.7** Czy istnieje obowiązek walki ze złem w sferze publicznej? Czy etyka nakłada na obywatela obowiązek czynnego przeciwstawiania się niemoralności w życiu zbiorowym?
- **I18.8** Czy jest prymat etyki nad prawem?
- **I18.9** Czy jest personalizm i odpowiedzialność osobista?
- **I18.10** Czy jest dualizm prawny?
- **I18.11** Czy Dobro jest uznane za kategorię panującą.
- **I18.12** Czy jest dwoistość etyki jak w bizantyńskiej?
- **I18.13** Czy jsst supremacja siły fizycznej a źródłem prawa wola wodza?
- **I18.14** Czy jest statolatria?
- **I18.15** Czy legalizm zastepuje sumienie?
- **I18.16** Czy jest cezaropapizm? Gdy władza świecka rządzi sumieniami, etyka staje sie jedynie działem administracji państwowej.

### I19 QUINCUNX_COHERENCE_INDEX (11)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: Prawa dziejowe (Antyk 1997), s. 121 — „iloczyn społeczny”: uzasadnienie średniej geometrycznej w obliczeniu spójności Quincunxa

- **I19.1** **Czy uznaje się etykę totalną?** Czy ta sama moralność obowiązuje w życiu prywatnym, jak i publicznym (polityce, urzędzie, wojnie), wykluczając koncepcję „dwóch sumień”? [11-14].
- **I19.2** **Czy Dobro stoi nad prawem i siłą?** Czy uznaje się, że prawo sprzeczne z etyką jest bezprawiem, a „utylitaryzm winien być etyczny”? [9, 10, 15, 16].
- **I19.3** **Czy istnieje instytucja osobistej odpowiedzialności moralnej?** Czy jednostka odpowiada za czyny, myśli i mowy przed własnym sumieniem i Bogiem, czy jedynie przed paragrafem? [17-20].
- **I19.4** **Czy zrzeszenie uznaje Prawdę przyrodzoną?** Czy uprawia się naukę jako bezinteresowne dociekanie Prawdy, czy jedynie jako zbiór przepisów lub wynalazków technicznych? [21, 23-25].
- **I19.5** **Czy nauka cieszy się swobodą?** Czy badania naukowe i ich popularyzacja (oświata) są wolne od cenzury ideologicznej, religijnej lub państwowej? [26, 27].
- **I19.6** **Czy piecza o zdrowie jest obowiązkiem publicznym?** Czy państwo i społeczeństwo uznają ochronę zdrowia za swój cel, stosując naukowe metody medyczne, a nie rytualne? [28, 31, 32].
- **I19.7** **Czy medycyna współpracuje z etyką?** Czy uznaje się zasadę _res sacra miser_ (cierpiący jest świętością) i czy lekarz jest traktowany jako „współpracownik spowiednika”? [33-36].
- **I19.8** **Czy własność indywidualna jest fundamentem bytu?** Czy gospodarka opiera się na własności osobistej i dziedzicznej, czy na formach kolektywnych lub despocji? [41-44].
- **I19.9** **Czy zamożność jest traktowana jako obowiązek moralny?** Czy społeczeństwo uznaje, że dążenie do uczciwego dobrobytu ułatwia praktykowanie cnót i wspiera oświatę? [37, 38, 40, 45].
- **I19.10** **Czy Piękno jest alegorią Dobra?** Czy sztuka dąży do wyrażania ideałów moralnych i uduchowienia życia, czy ogranicza się do „strojności” i utylitarnej racjonalności? [46, 48-50].
- **I19.11** **Czy uprawiane są wszystkie dziedziny sztuki?** Czy zrzeszenie dopuszcza pełną swobodę twórczą w plastyce, muzyce i poezji bez zakazów sakralnych? [48, 51-53].

### I20 RESPONSIBILITY_TYPE_INDEX (16)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I20.1** Jaki jest charakter relacji z Bogiem? Czy jednostka nawiązuje z Nim kontakt bezpośredni i osobisty (personalizm), czy też relacja ta jest zapośredniczona przez przynależność do narodu wybranego, kasty lub innej gromady?
- **I20.2** Czy istnieje instytucja indywidualnego rachunku sumienia i spowiedzi? Czy jednostka uczy się odpowiadać osobiście za każdą swoją myśl, mowę i uczynek (symbol spowiedzi usznej), czy też stosuje się ryczałtowe spowiedzi gromadne?
- **I20.3** Czy rodzina jest wyemancypowana z rodu? Czy ojciec rodziny jest suwerennym podmiotem prawa, który sam bierze na siebie odpowiedzialność za byt żony i dzieci, czy też ród posiada prawo ingerencji i sprawuje dozór nad jednostką?
- **I20.4** Czy stosuje się zasadę odpowiedzialności solidarnej? Czy za czyn jednostki karany jest ród, kasta, lub rodzina (np. niewola dzieci za długi/winy ojca), czy też kara spotyka wyłącznie sprawcę?
- **I20.5** Jaki jest status „rozkazu służbowego”? Czy podwładny (żołnierz, urzędnik) odpowiada w swoim sumieniu za moralność czynu, który mu nakazano, czy też odpowiedzialność spoczywa wyłącznie na zwierzchniku, a od podwładnego wymaga się jedynie „ślepego posłuszeństwa”?
- **I20.6** Czy w państwie istnieją sfery „bezpańskie” pod względem odpowiedzialności? Czy dla każdej, nawet najdrobniejszej sprawy publicznej, można wskazać konkretną osobę za nią odpowiedzialną, czy też panuje „anonimowość zbrodni” i urzędnicze „krętactwo”?
- **I20.7** Czy jednostka odpowiada osobiście za czyny gromadne? Czy katolik/łacinnik uznaje swoją winę, jeśli milcząco aprobował zło popełnione przez jego grupę/państwo, czy też „zasłania się gromadnością”?
- **I20.8** Czy jest poczucie Osobistego Stosunku do Boga? To on jest „kolebką personalizmu” – jednostka czuje się samodzielnym podmiotem przed Stwórcą, a nie tylko „cząstką gatunku”.
- **I20.9** Czy jest emancypacja rodziny?
- **I20.10** Czy jest etyka Totalna? Uznania, że te same normy moralne i ta sama osobista odpowiedzialność obowiązują w urzędzie, na wojnie i w domu.
- **I20.11** Czy jest Wolna Wola? Przekonania, że człowiek ma realny wpływ na bieg wydarzeń, a nie jest jedynie przedmiotem determinizmu biologicznego lub „losu”.
- **I20.12** Czy jest mechanizm?
- **I20.13** Czy jest sakralizm?
- **I20.14** Czy jest turańszczyzna? Ustrój obozowy? Gdzie jedynym odpowiedzialnym jest wódz, a reszta to „nieodpowiedzialne trybiki” wykonujące rozkazy. Poza obozem/hordą jednostka jest „res nullius” (rzeczą niczyją) i nie posiada praw ani obowiązków.
- **I20.15** Czy jest Kolektywizm i Socjalizm? Ideologie te jawnie zwalczają personalizm, twierdząc, że jednostka „powinna zapomnieć o sobie w gatunku” lub „rodzić się na nowo w społeczności”, co znosi odpowiedzialność osobistą na rzecz mechanizmu.
- **I20.16** Czy jest bizantynizm i Protestantyzm Niemiecki? Gdzie państwo (monizm) pożera autonomię osoby, a biurokracja wprowadza „mrok prawny”, w którym nikt nie wie, za co odpowiada.

### I21 SACRALITY_INDEX (13)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: O wielości cywilizacji, s. 208, 234; O ład w historii, s. 25–28 — pytanie o fakt `religion_governs_all_law` w shared/koneczny_model.json; O wielości cywilizacji, s. 208, 237; O ład w historii, s. 25–28 — pytanie o fakt `sacral_variant` w shared/koneczny_model.json

- **I21.1** Czy trójprawo jest częścią tekstów świętych?
- **I21.2** Czy etyka opiera się na prawie? Jeśli tak to sakralna.
- **I21.3** Czy czynności fizjologiczne są regulowane religijnie?
- **I21.4** Czy struktura społeczna jest niezmienna i podzielona na kasty albo plemiona?
- **I21.5** Czy istnieje aprioryzm? Czy normy są na zawsze dla wszystkich bez względu na okoliczności?
- **I21.6** Czy jest zastój? To charakterystyczne dla sakralności gdyż w niezmiennych normach nie mieszczą się nowe przejawy życia.
- **I21.7** Czy istnieje podział na boskie i cesarskie?
- **I21.8** Czy stosunek do Boga jest indywidualny czy gromadny? Gromadny wskazuje na sakralność; indywidualny (osobisty) — na niesakralność (por. pyt. 9).
- **I21.9** Spowiedź jest grupowa czy osobista? Grupowa sakralna. Sakralizm wyklucza personalny stosunek do Boga i odpowiedzialność za czyny, ta spoczywa na grupie albo jej zwierzchniku.
- **I21.10** Czy personalizm rozkłada? Rozkłada sakralną, buduje niesakralną.
- **I21.11** Czy zrzeszenie dzieli się na swoich oraz obcych?
- **I21.12** Czy jest mechanizmem? Tak dla sakralnej.
- **I21.13** Czy jest podejrzliwa względem Prawdy i nauki jako dążenia do prawdy?

### I22 SPIRIT_SUPREMACY_INDEX (0)

Brak pytań: indeks złożony, średnia 12 indeksów (LEGAL_DUALISM, LAW_SOURCE_PLURALISM, APOSTERIORI_APRIORI, ORGANISM_MECHANISM, PERSONALISM, FAMILY_LAW_AUTONOMY, CHURCH_INDEPENDENCE, PROPERTY_RIGHTS_STABILITY, INHERITANCE_CONTINUITY, MORALITY_SUPREMACY, PUBLIC_MORALITY_TOTALITY, ADMINISTRATIVE_RESPONSIBILITY).

### I23 TIME_MASTERY_INDEX (24)

Źródło pytania (dzieło + strona): brak przy wszystkich. Źródło indeksu: O wielości cywilizacji, s. 214–218, 236 — pytanie o fakt `time_stage` w shared/koneczny_model.json

- **I23.1** Czy zrzeszenie posiada naukową chronologię i własną erę? Czy liczenie lat jest precyzyjne i powszechne, czy też poprzestaje się na czasomiernictwie opartym na zjawiskach przyrody (np. „liczba traw”, „od nowiu do nowiu”)?
- **I23.2** Czy tradycja jest czynna i krytyczna? Czy społeczeństwo potrafi „przesiewać” spuściznę przodków, odrzucając to, co złe, a rozwijając dobro, czy też tradycja jest bierna (ślepe naśladownictwo ojców), co prowadzi do zastoju?
- **I23.3** Czy występują nazwiska dziedziczne? Czy jednostka zahacza o przeszłość i przyszłość wspólnym mianem z przodkami, uznając się za ogniwo w paśmie pokoleń (historyzm prywatny), czy też określa się ją jedynie imieniem ojca lub przydomkiem zmiennym w każdym pokoleniu?
- **I23.4** Czy pojęcie „terminu” jest fundamentem życia publicznego i prywatnego? Czy wyznaczanie i dotrzymywanie terminów służy do opanowywania własnego losu, czy też czas jest pojęciem nieuchwytnym, a brak punktualności jest normą obyczajową?
- **I23.5** Czy społeczeństwo „kapitalizuje” czas? Czy występuje dążność do oszczędzania czasu, by następne pokolenia mogły zaczynać pracę tam, gdzie poprzednie skończyły, zamiast zaczynać wszystko od nowa (ab ovo)?
- **I23.6** Czy praca jest wykonywana sub specie aeternitatis? Czy jednostki podejmują wysiłki, których plon przypadnie dopiero potomnym (myślenie poza własny zgon), czy też żyje się wyłącznie „jednodniówką” i chwilą obecną?
- **I23.7** Czy język zrzeszenia jest bogaty w pojęcia dotyczące czasu? Czy struktura języka (np. spójniki czasowe) pozwala na precyzyjne wyrażanie zawiłych relacji czasowych i planowanie przyszłości?
- **I23.8** Czy występuje poczucie narodowe oparte na historyzmie? Czy jedność zrzeszenia wynika ze wspólnej świadomości historycznej (synteza Logosu i Ethosu), czy jest jedynie mechanicznym skutkiem wspólnego terytorium lub rasy
- **I23.9** Czy dokumenty i pamiętniki są systematycznie datowane? Czy brak datowania (nieczułość na chronologię) jest objawem „nieporządku” cywilizacyjnego i defektu wyobraźni historycznej?
- **I23.10** Wysoki wskaźnik (Historyzm) jest unikalny dla cywilizacji łacińskiej, czy jest obecny historyzm?
- **I23.11** Czy jest Synteza personalizmu z poczuciem zrzeszeniowym? Zdolności do dobrowolnego łączenia się pokoleń wokół wspólnego celu duchowego.
- **I23.12** Czy jest emancypacja rodziny? : Tylko wyodrębniona, trwała rodzina z własnym nazwiskiem staje się „warsztatem” historyzmu.
- **I23.13** Czy jest kult prawdy i dobra? Krytycznego badania przeszłości, które nie boi się wytykać błędów przodków w imię postępu etycznego.
- **I23.14** Czy jest mechanizm, sakralizm, gromadność?
- **I23.15** Czy dominuje bierna tradycja sakralna? Gdy tradycja religijna jest traktowana jako niezmienna („nic się nie zmienia”), zanika krytyczny stosunek do przeszłości i różnica pokoleń.
- **I23.16** Czy jest turańszczyzna i Bizantynizm? Gdzie ustrój „obozowy” lub wszechwładza biurokracji narzucają mechaniczną teraźniejszość, a społeczeństwo nie ma wpływu na bieg dziejów (brak celowości).
- **I23.17** Czy jest system rewolucyjny? Systemy Które dążą do „rozpoczynania historii od siebie”, niszcząc tradycję i ciągłość moralną pokoleń w imię apriorycznych schematów.
- **I23.18** Czy jest tylko reakcyjne na bdźce czy samo potrafi wyznaczać sobie cele wykraczające po za biologiczne przetrwanie?
- **I23.19** Czyli kreuje nowe wydarzenia, historię i pielęgnuje je w czasie, czyli tworzy tradycję?
- **I23.20** Czy są tylko reakcjami na bodźce czy są w stanie stac się zrzeszeniem hisorycznym?
- **I23.21** Czas dzieli zrzeszenia na te, które poprzestają na czasomiernictwie, oraz te, które wypracowały opanowanie czasu. Czasomiernictwo polega na biernej obserwacji zjawisk przyrody (np. liczeniu „traw” lub miesięcy księżycowych), natomiast opanowanie czasu to czynny stosunek do niego, wyrażający się w wyznaczaniu terminów, oszczędności czasu i kapitalizowaniu go dla przyszłych pokoleń. Ostatecznym wynikiem opanowania czasu jest historyzm (świadomość historyczna), który odróżnia narody od ludów prymitywnych
- **I23.22** Czy jest Chronologia i era: Bez nich nie ma historyzmu publicznego.
- **I23.23** Czy są nazwiska dziedziczne? Nazwiska dziedziczne: Stanowią one „historyzm prywatny”, bez którego nie powstanie naród.
- **I23.24** Czy jest poczucie narodowe? Naród to najwyższy wykwit historyzmu; bez opanowania czasu istnieją tylko ludy lub państwa, ale nie narody.

### I24 TRUTH_AND_SCIENCE_INDEX (10)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I24.1** pure_disinterested_truth: Czy Prawda jest szukana bezinteresownie dla niej samej (jako wartość autonomiczna)?
- **I24.2** academic_research_freedom: Czy badania naukowe są wolne od cenzury ideologicznej, państwowej i religijnej?
- **I24.3** aposteriori_empirical_science: Czy akceptuje się aposterioryczne doświadczenie przyrodzone w badaniu świata?
- **I24.4** state_monopoly_free_education: Czy oświata i szkolnictwo są wolne od monopolu i ideologizacji państwowej?
- **I24.5** truth_above_authority: Czy dopuszcza się krytykę i kwestionowanie dogmatów władzy w imię Prawdy?
- **I24.6** no_utilitarian_reductionism: Czy odrzuca się pragmatyzm i utylitaryzm sprowadzający naukę tylko do korzyści technicznych?
- **I24.7** free_academic_speech: Czy kultura akademicka szanuje wolność słowa i wolną debatę naukową?
- **I24.8** logos_and_logic_in_science: Czy nauka opiera się na rozumnym planowaniu i logice (Logos)?
- **I24.9** preservation_of_sources: Czy dokumentacja naukowa i faktograficzna jest rzetelnie gromadzona i chroniona?
- **I24.10** rejection_of_historical_revisionism: Czy odrzuca się fałszowanie historii na rzecz obiektywnej prawdy dziejowej?

### I25 WORK_ETHOS_INDEX (15)

Źródło pytania (dzieło + strona): brak przy wszystkich.

- **I25.1** Czy praca fizyczna jest uznawana za godną szacunku dla człowieka wolnego? Czy wykształcenie etyczne zrzeszenia zdejmuje z roboty ręcznej odium „hańby”, pozwalając oddawać się jej każdemu, a nie tylko niewolnikom lub najniższym kastom?
- **I25.2** Czy obowiązuje zasada etycznego przymusu pracy („Kto nie pracuje, niech nie je”)? Czy bezczynność i próżniactwo są potępiane moralnie, a praca (fizyczna lub umysłowa) uznawana za powszechny przykaz etyczny?
- **I25.3** Czy praca jest postrzegana jako „uświęcenie” i droga do godności? Czy panuje przekonanie, że rzetelny wysiłek podnosi wartość osoby w oczach Boga i społeczeństwa, stanowiąc realizację „kultury czynu”?
- **I25.4** Jaki jest stosunek do „próżniactwa reprezentacyjnego”? Czy w społeczeństwie występuje kult zewnętrznych oznak niepracowania (np. długie paznokcie, pogarda dla „zajęć zarobkowych”), które mają świadczyć o przynależności do wyższej sfery.
- **I25.5** Czy praca jest dobrowolną ofiarnością dla dobra wspólnego? Czy jednostki podejmują wysiłek z własnej woli i inicjatywy, czy jedynie pod wpływem zewnętrznego przymusu państwowego, fiskalnego lub sakralnego?
- **I25.6** Czy dopuszcza się „kreatywność” i wynalazczość w rzemiośle? Czy szacunek dla pracownika fizycznego umożliwia rozwój techniki i innowacji, czy też rzemiosło jest skrępowane martwą rutyną i brakiem intelektualnego Logosu?
- **I25.7** Czy dążenie do dobrobytu przez pracę jest uznawane za obowiązek moralny? Czy panuje przekonanie, że „utylitaryzm winien być etyczny”, a zamożność zdobyta pracą ułatwia praktykowanie cnoty i miłosierdzia?.
- **I25.8** Czy praca jest wykonywana sub specie aeternitatis (pod kątem wieczności)? Czy jednostka podejmuje wysiłki, których plon przypadnie dopiero potomnym, traktując pracę jako przekazywanie dorobku pokoleń?
- **I25.9** Czy państwo traktuje pracę obywatela jako pole do wyzysku biurokratycznego? Czy praca służy budowaniu niezależności materialnej osoby (podmiotowość), czy jest jedynie źródłem podatku (fiskalizm) dla wszechwładnego mechanizmu państwowego?
- **I25.10** Czy zaakceptowany jest chrześcijański postulat pracy? Uznania, że praca nie jest „klątwą” ani „karą”, lecz naturalnym stanem doskonalenia duszy i narzędziem realizacji dobra.
- **I25.11** Czy jest personalizm? Przekonania o godności każdego pracownika jako osoby, co prowadzi do dążenia do zniesienia niewolnictwa i poddaństwa.
- **I25.12** Czy jest harmonia logosu i ethosu? Podporządkowanie wysiłku fizycznego celom wyższym i rozumnemu planowaniu, co tworzy „kulturę czynu”.
- **I25.13** Czy panuje jawna pogarda dla pracy fizycznej, a ideałem jest „święte próżniactwo”?
- **I25.14** Czy jak w turańszczyznie i bizantynizmie gdzie praca jest przymusowa (niewolnicza lub kastowa), a państwo reguluje „ilość ludzi uprawnionych do wykonywania każdego działu gospodarczego”, zabijając inicjatywę?
- **I25.15** Czy jest jak w marksizmie Gdzie praca fizyczna podlega samouwielbieniu („dyktatura proletariatu”), ale jest odarta z Logosu i etyki osobistej, stając się jedynie mechanicznym narzędziem walki klas?

Uwagi do treści (bez analizy, tylko to, co widać przy wypisywaniu):

- PROPERTY_RIGHTS_STABILITY: pozycje 2–3, 5–6, 9–10 to pary „nagłówek + pytanie”; INHERITANCE 3–4 i 5–6 podobnie; MORALITY_SUPREMACY 7–8, 9–10, 11–12, 13–14 podobnie. Realnie mniej odrębnych pytań niż numerów.
- TIME_MASTERY 21 to akapit-definicja, nie pytanie; 10, 22–24 powtarzają 1, 3, 8.
- FAMILY_LAW_AUTONOMY 1 i 3 pytają o to samo (samodzielność syna).
- QUINCUNX_COHERENCE: pytania pogrubione markdownem (`**…**`), z przypisami bez dzieła.
- Wiele pytań odwrotnych („Czy jest statolatria?”, „Czy jest turańszczyzna?”) bez oznaczenia kierunku; w CONSCIENCE, DUTY, JUSTICE, MOTIVATION kierunek dano znacznikiem „[+ Podwyższa]”.

## 3. Hasła encyklopedii jako źródło cytatów

Hasła: `/home/user/a3/encyklopedia-konecznego/hasla/<slug>.md` (208 plików). Hasła to parafrazy z przypisami `[^KOD strona]` i krótkimi cytatami w „…”; cytat dosłowny dla v3.0 trzeba brać z przypisanej strony PDF. Wiersze z `/home/user/a3/docs-index.md` (tabela „Pojęcia metody → gdzie czytać” albo sekcja dzieła).

| Indeks | Hasła (slug) | Wiersze docs-index.md | Luka | Uwaga |
|---|---|---|---|---|
| ADMINISTRATIVE_RESPONSIBILITY_INDEX | `administracja`, `biurokracja`, `odpowiedzialnosc` | Społeczeństwo a państwo, administracja jako miernik cywilizacji; Odpowiedzialność | nie | kaucje urzędnicze: tylko administracja.md (DAP); sądownictwo administracyjne: administracja.md, dualizm-prawny.md |
| APOSTERIORI_APRIORI_INDEX | `aposterioryzm`, `aprioryzm`, `elephantiasis-prawodawcza` | Aposterioryzm a aprioryzm; Elephantiasis prawodawcza (nadmiar ustaw) | nie |  |
| BEAUTY_AND_ART_INDEX | `piekno`, `obrazoburstwo`, `tworczosc` | Piękno | częściowa | brak materiału o ochronie zabytków i o dostępie stanów do kultury; mecenat tylko jako krytyka (piekno.md, TPR 7–8) |
| CHURCH_INDEPENDENCE_INDEX | `kosciol-a-panstwo`, `cezaropapizm`, `cztery-postulaty-kosciola` | Kościół a państwo, cezaropapizm | nie |  |
| CONSCIENCE_STATUS_INDEX | `sumienie`, `legizm`, `elephantiasis-prawodawcza` | Sumienie; Etyka a prawo | nie |  |
| DUTY_SOURCE_PERSONALISTIC_INDEX | `generalia-etyki`, `sumienie`, `etyka-a-prawo` | Etyka a prawo; RM: Rozwój moralności (generalia etyki, s. PDF 41–73) | częściowa | brak osobnego hasła „obowiązek”; materiał tylko w generalia-etyki.md (RM) |
| FAMILY_LAW_AUTONOMY_INDEX | `emancypacja-rodziny`, `monogamia`, `trojprawo` | Ustrój rodowy, emancypacja rodziny; Poligamia a monogamia; Trójprawo (familijne, majątkowe, spadkowe) | nie |  |
| HEALTH_STATUS_INDEX | `zdrowie`, `quincunx` | Zdrowie | **TAK** | zdrowie.md ma ~4 KB i 11 cytatów; brak materiału o eutanazji/eugenice (poza CZ 922–923), samorządzie lekarskim, klauzuli sumienia lekarza, dostępności leczenia, higienie publicznej |
| INHERITANCE_CONTINUITY_INDEX | `dziedziczenie`, `wlasnosc`, `historyzm` | Dziedziczenie; Trójprawo (familijne, majątkowe, spadkowe) | nie | majoraty: tylko dziedziczenie.md; nazwiska dziedziczne: historyzm.md, personalizm.md |
| JUSTICE_NATURE_INDEX | `sprawiedliwosc`, `etyka-a-prawo`, `prawniczosc` | Sprawiedliwość; Etyka a prawo | nie | strictum ius: tylko etyka-podwojna.md |
| LAW_SOURCE_PLURALISM_INDEX | `zrodla-prawa`, `prawo-przyrodzone`, `prawo-wylonione` | Źródła prawa | nie | ius gentium: zrodla-prawa.md, pawel-wlodkowic.md |
| LEGAL_DUALISM_INDEX | `dualizm-prawny`, `monizm-prawny`, `spoleczenstwo-i-panstwo` | Dualizm a monizm prawny, prawo prywatne i publiczne; Prawo oporu, opozycja legalna | nie |  |
| MORALITY_SUPREMACY_INDEX | `hegemonia-etyki`, `etyka-a-prawo`, `etyka-totalna` | Etyka a prawo; Etyka totalna a państwo totalne | nie |  |
| MOTIVATION_INDEX | `generalia-etyki`, `abstrakty`, `etyka-naturalna` | RM: Rozwój moralności (generalia etyki); HET: Harmider etyk („bezinteresowność przeciw utylitaryzmowi”, s. 2) | częściowa | brak hasła „bezinteresowność”/„utylitaryzm”; słowo występuje w 11 hasłach, ale rozproszone |
| ORGANISM_MECHANISM_INDEX | `organizm`, `mechanizm` | Organizm a mechanizm | nie |  |
| PERSONALISM_INDEX | `personalizm`, `gromadnosc` | Personalizm a gromadność | nie |  |
| PROPERTY_RIGHTS_STABILITY_INDEX | `wlasnosc`, `trojprawo` | Własność | nie | „używalność”: wlasnosc.md, cywilizacja-turanska.md; neminem captivabimus: zrodla-prawa.md |
| PUBLIC_MORALITY_TOTALITY_INDEX | `etyka-w-zyciu-publicznym`, `etyka-podwojna`, `panstwo-totalne` | Etyka podwójna, bezetyczność życia publicznego; Etyka totalna a państwo totalne | nie |  |
| QUINCUNX_COHERENCE_INDEX | `quincunx`, `wspolmiernosc`, `iloczyn-spoleczny` | Quincunx; Współmierność; Iloczyn społeczny | nie | iloczyn-spoleczny.md nie ma ani jednego cytatu w cudzysłowie (sama parafraza) |
| RESPONSIBILITY_TYPE_INDEX | `odpowiedzialnosc`, `personalizm`, `gromadnosc` | Odpowiedzialność; Personalizm a gromadność | nie |  |
| SACRALITY_INDEX | `cywilizacje-sakralne`, `religia-a-cywilizacja`, `kastowosc` | Sakralność cywilizacji; Cywilizacje sakralne, półsakralne, niesakralne | nie |  |
| SPIRIT_SUPREMACY_INDEX | `supremacja-sil-duchowych`, `supremacja-sil-fizycznych` | Supremacja sił duchowych | nie | indeks złożony, bez własnych pytań |
| TIME_MASTERY_INDEX | `opanowanie-czasu`, `historyzm`, `chyzosc-historyczna` | Opanowanie czasu, historyzm | nie |  |
| TRUTH_AND_SCIENCE_INDEX | `nauka-i-prawda`, `oswiata` | Nauka i prawda | nie | cenzura: tylko pośrednio (samodzierzawie.md, etyka-w-zyciu-publicznym.md) |
| WORK_ETHOS_INDEX | `kultura-czynu`, `generalia-etyki`, `cztery-postulaty-kosciola` | Homo faber, kultura czynu; Acywilizacja, „kultura czynu”; HET: Harmider etyk („stosunek do pracy i do czasu”, s. 3) | częściowa | brak hasła „praca”; postulat pracy i „kto nie pracuje…” w kultura-czynu.md (RM), próżniactwo tylko w cztery-postulaty-kosciola.md |

Luka pełna: HEALTH_STATUS. Luka częściowa: BEAUTY_AND_ART, MOTIVATION, WORK_ETHOS, DUTY_SOURCE_PERSONALISTIC. Dla MOTIVATION, WORK_ETHOS, DUTY i (częściowo) RESPONSIBILITY, JUSTICE, CONSCIENCE, TIME najlepszym źródłem jest „Rozwój moralności” (RM, generalia etyki: obowiązek, bezinteresowność, odpowiedzialność, sprawiedliwość, sumienie, praca, czas; s. PDF 41–73), dziś streszczony w jednym haśle `generalia-etyki`. Pytania z HEALTH, BEAUTY i TRUTH to rozbudowa aplikacji (kwestionariusze „10 Pytań Diagnostycznych”); przy wielu z nich materiał u Konecznego nie istnieje, więc w modelu v2.0 powinny dostać `interpretation: true`.

## 4. Szkic przepływu v3.0

1. **Wejście:** tekst do analizy + pytania 24 indeksów (369 pozycji; po scaleniu par i duplikatów realnie ok. 300–330) + mapa indeks → hasła (sekcja 3).
2. **Deterministycznie:** dla każdego indeksu dołącz 1–3 krótkie cytaty Konecznego z haseł (wybór po slugu z tabeli, bez LLM).
3. **LLM, etap A:** krótkie odpowiedzi (tak / częściowo / nie / brak danych) na pytania indeksów, każda z 0–3 cytatami z analizowanego tekstu. Wariant 1: 1 wywołanie na indeks = 24 wywołania (równolegle). Wariant 2: 3–5 wywołań po 5–8 indeksów.
4. **Deterministycznie:** weryfikacja, że każdy cytat występuje w tekście (dopasowanie ciągu); odrzucenie odpowiedzi bez dowodu; wyniki indeksów jako odsetek odpowiedzi z danymi; SPIRIT_SUPREMACY (średnia 12) i QUINCUNX (średnia geometryczna) liczone kodem.
5. **Podsumowanie:** zestawienie odpowiedzi „tak/nie” z cytatami pogrupowane wg osi z `facts` (sacral, forces, trojprawo, law, ethics, time…). Szablon da się złożyć kodem; LLM potrzebny tylko na prozę podsumowania = 1 wywołanie (opcjonalne).
6. **LLM, etap B:** podsumowanie (albo same odpowiedzi z cytatami) → 13 pytań kluczowych, każda odpowiedź z cytatem = 1 wywołanie.
7. **Deterministycznie:** klasyfikator 5 kroków (s. 234, `konecznyModel.classify` / `backend/koneczny_model.py`), kroki rozwoju, fallback z wyników indeksów dla K01, K03, K04, K06, K07.

**Liczba wywołań LLM:** minimum 2 (etap A w jednym wywołaniu + etap B), realnie 4–7 (A w 3–5 partiach + opcjonalne podsumowanie + B), maksimum 26 (24 + 1 + 1). Deterministyczne: dobór cytatów Konecznego, sprawdzenie cytatów z tekstu, wszystkie liczby (indeksy, SPIRIT, QUINCUNX), szablon podsumowania, klasyfikacja i kroki rozwoju. Ryzyko: etap B pracuje na skrócie, więc K-pytania, których indeksy nie pokrywają (K08 camp_order, K09 society_strata, K11 religion_type, K12 society_goal), lepiej zadać wprost na tekście źródłowym w tym samym wywołaniu.
