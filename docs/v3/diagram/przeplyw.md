# Diagram przepływu v3: od tekstu do cywilizacji i jej przewagi

Tekstowa wersja diagramu aktywności UML z artefaktu „Diagram przepływu Konecznego” (generator `audyt-v3/macierz/gen/diagram.py`, stan 2026-12-09). Mermaid renderuje się na GitHubie, a w diffie widać każdą zmianę węzła. Pod każdym rysunkiem jest ta sama logika jako lista kroków.

Kolejność pytań odpowiada systematyce Konecznego: sakralność, siły duchowe, monizm publiczny, monizm prywatny, obozowość, areligijność, Koran (OWC s. 208, 219, 227–228, 234; PD s. 86–88). Kolejność dwóch ostatnich pytań to konstrukcja aplikacji. Tabela „Próbnego podziału” (OWC s. 234–236) rozsypała się w warstwie tekstowej PDF i została odtworzona z kontekstu (`../zrodla/metoda.md`, „Ograniczenia”), więc każdy węzeł oparty na s. 234 wymaga sprawdzenia w skanie. Semantyka odpowiedzi T/F/P/? i obsługa „?” w węzłach: `../reguly/uzupelnienia.md`, część B.

## Rysunek 1. Wyznaczanie kandydata

```mermaid
flowchart TD
  start((start)) --> A[Odpowiedz na 131 stwierdzeń dla badanej zbiorowości<br/>T / F / P / ?, z cytatem z tekstu]
  A --> Q1{Jedna metoda we wszystkich<br/>działach quincunxa? QX-13}
  Q1 -- nie --> MIX1[[Mieszanka → rys. 2]]
  Q1 -- tak --> Q2{Prawo religijne obejmuje<br/>całe życie? SD-11, PP-08}
  Q2 -- tak --> Q2a{Kasty? PP-18, US-18}
  Q2a -- tak --> BR([bramińska])
  Q2a -- nie --> JW([żydowska])
  Q2 -- "nie sakralne, ale SD-12 = T (półsakralne)" --> AR1([arabska, półsakralna])
  Q2 -- nie --> Q3{Siły duchowe wyemancypowane<br/>i nadrzędne? SD-01}
  Q3 -- tak --> LA([łacińska])
  Q3 -- nie --> Q4{Państwo pochłania prawo prywatne<br/>aż po rodzinę? PP-03}
  Q4 -- tak --> Q4a{Obóz i władca-właściciel?<br/>US-01, US-04}
  Q4a -- nie --> BZ([bizantyńska])
  Q4a -- "bez obozu, władca-właściciel<br/>US-01 = F, US-04 = T" --> MIX4[[Mieszanka: bizantyńska<br/>+ składnik turański]]
  Q4a -- tak --> MIX2[[Mieszanka, tło turańskie]]
  Q4 -- nie --> Q5{Prawo publiczne = prywatne<br/>prawo władcy? PP-02}
  Q5 -- "nie / ?" --> MIX3[[Żaden monizm: bizantynizm niemiecki<br/>lub mieszanka → rys. 2]]
  Q5 -- tak --> Q6{Ustrój obozowy, wódz jedynym<br/>źródłem prawa? PP-17, PP-04}
  Q6 -- tak --> TU([turańska])
  Q6 -- nie --> Q7{Areligijna, cesarz arcypatriarchą,<br/>półpoligamia? SD-13, TP-04}
  Q7 -- tak --> CH([chińska])
  Q7 -- nie --> Q8{Prawo z Koranu szkoły<br/>lub poligamia? PP-19, TP-03}
  Q8 -- tak --> AR2([arabska])
  Q8 -- nie --> ND[[Nieokreślone / mieszanka → rys. 2]]
  BR & JW & AR1 & LA & BZ & TU & CH & AR2 --> W[Każdy kandydat → rys. 2: sprawdzenie weta]
```

Kroki rysunku 1:

1. QX-13 = F (kilka metod w działach quincunxa) → mieszanka (OLH s. 8, 50; PD s. 184, 186, 259; OCL s. 141–142; etyka.md QX-R11). QX-13 = „?” → dalej, ze statusem najwyżej „częściowa” (uzupelnienia.md S-06, S-04). W pozostałych węzłach „?” przerywa drzewo i kandydata wskazuje zgodność kolumn macierzy (S-06).
2. SD-11 albo PP-08 = T → sakralna (OWC s. 179, 208–209, 219, 234; CZ s. 67–68). PP-18 albo US-18 = T (kasty) → bramińska, inaczej żydowska (OWC s. 220, 224, 239; ustroj.md R0.2).
3. Niesakralna (SD-11 i PP-08 ≠ T), ale SD-12 = T → arabska półsakralna; pierwszy węzeł jest trójwartościowy (OWC s. 194–195, 208; decyzja Pawła 2026-12-08; uzupelnienia.md S-11; ustroj.md R0.3). Od 2026-12-19 SD-12 = T wystarcza także przy SD-11 = PP-08 = F albo „?”.
4. SD-01 = T → łacińska; SD-01 = P → przewaga według uzupelnienia.md S-08 (OWC s. 227–228, 237).
5. PP-03 = T → bizantyńska, chyba że US-01 i US-04 = T, wtedy mieszanka z tłem turańskim (PD s. 86–88, 95; NOZ s. 135; RMP s. 13; ustroj.md R7.6b). US-04 = T przy US-01 = F (władca-właściciel bez obozu) → kandydat bizantyński w mieszance z turańską jako składnikiem (MP s. 251; NOZ s. 132–133; ustroj.md R7.6a).
6. PP-02 = F albo „?” → żaden monizm: „bizantynizm niemiecki” albo mieszanka (OLH s. 43; OCL s. 182–183; ustroj.md R7.7).
7. PP-17 i PP-04 = T → turańska (OWC s. 220, 225, 237; prawo.md R-24).
8. SD-13 i TP-04 = T (z US-07) → chińska (OLH s. 25–27; OWC s. 82–83, 221; prawo.md R-24).
9. PP-19 albo TP-03 = T → arabska (OWC s. 194–195, 225; OCL s. 48–49; prawo.md R-24).
10. Nic nie pasuje → nieokreślone (M6; OWC s. 112, 211–213).

## Rysunek 2. Weta i przewaga w mieszance

```mermaid
flowchart TD
  start((start)) --> K[Kandydat z rys. 1<br/>albo mieszanka / nieokreślone]
  K --> V{Wszystkie weta kandydata<br/>spełnione? tablica wet}
  V -- tak --> PURE([Wynik: cywilizacja X, czysta postać])
  V -- nie --> L[Mieszanka: wypisz złamane weta<br/>i czyje to cechy, obce składniki]
  L --> S1{1. Czyje prawo prywatne, trójprawo,<br/>faktycznie obowiązuje? PD s. 221–222}
  S1 -- rozstrzyga --> R1([Mieszanka z przewagą Y + obce składniki])
  S1 -- remis --> S2{2. Praktyka przed deklaracją;<br/>reakcja na krytykę władzy, OWC s. 222–223}
  S2 -- rozstrzyga --> R2([Mieszanka z przewagą Y + obce składniki])
  S2 -- remis --> S3{3. Która etyka rządzi<br/>życiem publicznym? PPL s. 50–51}
  S3 -- rozstrzyga --> R3([Mieszanka z przewagą Y + obce składniki])
  S3 -- remis --> S4{4. Kolejność: sakralność > siły<br/>> ustrój > czas, OWC s. 219, 234}
  S4 -- rozstrzyga --> R4([Mieszanka z przewagą Y + obce składniki])
  S4 -- remis --> S5[5. Remis łaciński ze wschodnim: niższa bez mieszanek<br/>silniejsza, PD s. 318; nie „zawsze”, PD s. 293–294]
  S5 --> R5([Mieszanka z przewagą Y + obce składniki])
```

Kroki rysunku 2:

0. Weta kandydata według tablicy wet (`../widoki/weta.md`) i semantyki uzupelnienia.md S-02…S-04. Wszystkie spełnione → czysta postać; „?” na wecie → status „częściowa”.
1. O przewadze rozstrzyga to, czyje prawo, zwłaszcza prywatne, faktycznie obowiązuje; religia i język są zawodne (PD s. 221–222; M53; prawo.md R-36; etyka.md MIX-2).
2. Praktyka przed deklaracją: liczy się, kto faktycznie mianuje duchownych i co spotyka krytyka władzy (SD-04, SD-08); bizantyńska według autora jest „w teorii bliżej łacińskiej, w praktyce obok turańskiej” (OWC s. 222–223; ustroj.md R7.3–R7.4).
3. Etyka publiczna wyznacza kierunek, bo „niemoralność u góry demoralizuje dół” (PPL s. 50–51; PAC s. 49; etyka.md MIX-1).
4. Pierwszeństwo kryteriów: sakralność, siły, ustrój, czas (OWC s. 219, 227–228, 234; ustroj.md R7.2). Kolejność wewnątrz ustroju i czasu to konstrukcja aplikacji.
5. Remis łacińskiej ze wschodnią: przy równych współczynnikach górę bierze niższa bez mieszanek (PD s. 318; OCL s. 183, 193–194), ale nie z konieczności (PD s. 293–294; etyka.md MIX-3).

Uwaga: „wyższa” (więcej wymagań moralnych, M58; PD s. 114, 130, 313–314) to ocena metody, a nie rozstrzygnięcie, która metoda faktycznie przeważa (prawo.md R-44). Koneczny nie podaje wag ani progów (PD s. 119).
