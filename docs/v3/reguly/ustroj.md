# Reguły decyzyjne: siły i religia (SD), czas (CZ), ustrój zbiorowości (US)

Dane: `docs/v3/dane/stwierdzenia.json`, wyznaczniki „Supremacja sił duchowych / religia i Kościół”, „Stosunek do czasu” i „Ustrój zbiorowości” (pierwotnie 49 stwierdzeń SD-01…SD-17, CZ-01…CZ-13, US-01…US-19; reguły dla SD-18, US-20, US-21 są w `uzupelnienia.md`).
Strony to strony PDF, jak w notatkach. „(wniosek)” oznacza regułę wyprowadzoną z tekstu, a nie sformułowaną przez Konecznego. Przy rozbieżnościach obowiązuje ustalenie z dzieła najnowszego (daty: `../zrodla/metoda.md`, akapit „Daty głównych dzieł”). Tezy o Żydach, Turańczykach, Rosjanach i ludach Azji to wyłącznie twierdzenia autora, krytykowane jako antyżydowskie albo jako stereotypy etniczne.

Kolejność sprawdzania: najpierw R0 (sakralność), potem R1 (siły duchowe), potem bloki SD, US i CZ. Reguły oznaczone „VETO” odpowiadają polu `veto` w JSON.

## R0. Pierwszy podział: sakralna, półsakralna czy niesakralna

- **R0.1** JEŻELI prawo religijne obejmuje wszystkie kategorie życia (SD-11 = T), TO kandydatami są tylko żydowska i bramińska, i dalej rozpoznaje się je po religii, a nie po ustroju (OWC s. 219; s. 234 z zastrzeżeniem, że tabela jest odtworzona).
- **R0.2** JEŻELI SD-11 = T i występują kasty (US-18 = T) albo doktryna awatarów, TO bramińska. JEŻELI SD-11 = T i występuje Zakon, mesjanizm i rabin jako źródło prawa (SD-14 = T), TO żydowska (OWC s. 224, 239).
- **R0.3** JEŻELI religia daje prawo prywatne (Koran), z którego wywodzi się prawo publiczne (SD-12 = T), TO arabska jako półsakralna: pierwszy węzeł diagramu jest trójwartościowy (sakralna / półsakralna → arabska / niesakralna). Na końcu drzewa ten sam sygnał (prawo z Koranu) i poligamia (OWC s. 194; PD s. 189–190) rozpoznają arabską, gdy półsakralności nie stwierdzono wprost. Samo wyznanie islamu NIE wystarcza, bo „cywilizacji muzułmańskiej” nie ma (OWC s. 208–209; OCL s. 39–40).
- **R0.4 VETO.** JEŻELI SD-11 = T, TO wyklucza łacińską (łacińska nie jest sakralna, sakralność to cofnięcie się; CZ s. 67; OCL s. 115–117) i chińską (areligijna; OLH s. 25).
- **R0.5 VETO.** JEŻELI SD-11 = F, TO wyklucza żydowską i bramińską (OWC s. 239). JEŻELI SD-12 = F, TO wyklucza arabską (wniosek z definicji).
- **R0.6** JEŻELI religia nie kształtuje metody życia zbiorowego (SD-13 = T), TO chińska albo turańska (OLH s. 25; OCL s. 39–40). Rozstrzyga ustrój: rodowy z biurokracją (US-07, US-13) daje chińską, obozowy (US-01) turańską.
- **R0.7** JEŻELI spuścizna jest święta i nienaruszalna (CZ-11 = T), TO jest to sygnał sakralności (żydowska, bramińska, częściowo arabska). Wyklucza historyzm (CZ s. 411–412) i łacińską (VETO).

## R1. Supremacja sił duchowych (najwyższa cecha różnicująca)

- **R1.1 VETO.** JEŻELI siły duchowe nie są wyemancypowane od fizycznych (SD-01 = F), TO wyklucza łacińską. „Wszędzie poza łacińską panuje supremacja sił fizycznych” (OWC s. 227–228, 237).
- **R1.2 VETO.** JEŻELI SD-01 = T, TO wyklucza bizantyńską (bizantynizm głosi odwrotnie; OCL s. 26–27) i turańską (wyłączność siły fizycznej; CB2 s. 144–145). Dla pozostałych SD-01 = T jest tylko sygnałem pomocniczym.
- **R1.3** JEŻELI SD-01 = T, TO sprawdź warunki konieczne: monogamię i emancypację rodziny oraz odrębne prawo publiczne. Bez nich emancypacja sił duchowych jest pozorna (OWC s. 227–228). Przykład Maurów: częściowa emancypacja społeczeństwa bez pełnych warunków nie wystarczyła (OWC s. 227–228; OCL s. 41–42).
- **R1.4** JEŻELI opozycja legalna istnieje (SD-07 = T), TO SD-01 = T jest prawdopodobne, bo opozycja legalna możliwa jest dopiero po emancypacji sił duchowych (OWC s. 228).
- **R1.5** JEŻELI SD-01 = T, TO oczekuj narodu (US-14) lub społeczeństwa wyposażonego w głos (US-10), bo supremacja sił duchowych opiera się tylko na zrzeszeniu dobrowolnym, czyli na narodzie (OWC s. 233). Brak narodu nie unieważnia jednak SD-01 (zob. R5.3).

## R2. Kościół, władza i krytyka władcy

- **R2.1 VETO.** JEŻELI władca rozstrzyga sprawy wiary, mianuje duchownych albo zwołuje sobory (SD-04 = T), TO wyklucza czystą łacińską. Landeskirchen, cuius regio i traktowanie Kościoła jako „instrumentum status” autor nazywa „czystym bizantynizmem” także u władców katolickich (NOZ s. 128; OWC s. 226; J3W s. 9).
- **R2.2 VETO.** JEŻELI SD-04 = F, TO wyklucza bizantyńską, bo cezaropapizm jest jej cechą główną, a „istotą prawosławia jest cezaropapizm” (OLH s. 27; CB2 s. 249).
- **R2.3 VETO.** JEŻELI Kościół nie jest niezależny od władzy (SD-03 = F), TO wyklucza łacińską (OWC s. 203–205, 226; MP s. 240).
- **R2.4 (reguła Pawła).** JEŻELI istnieje niezależny Kościół, który krytykuje wodza (SD-03 = T, SD-07 = T), TO nie jest to jeszcze dowód przeciw obozowości: samo stwierdzenie nie przesądza o turańskiej. JEŻELI krytyk zostaje zabity lub zniszczony, a zbiorowość uznaje to za uprawnione (SD-08 = T), TO jest to już cecha turańska.
- **R2.5** JEŻELI władca zabił krytyka, ale zbiorowość potępiła czyn i władca poniósł skutki (SD-08 = F przy fakcie zabójstwa), TO rozstrzyga reakcja zbiorowości, a nie sam czyn. Przykładem jest spór św. Stanisława z Bolesławem Śmiałym, który według autora społeczeństwo wygrało (MP s. 240–241). (wniosek)
- **R2.6 VETO.** JEŻELI SD-08 = T, TO wyklucza łacińską jako metodę dominującą. Wskazuje turańską albo, przy sakralnym uzasadnieniu władzy (SD-10 = T), bizantyńską (PD s. 52: przy władcy-emanacji bóstwa sprzeciw jest świętokradztwem). (wniosek z reguły Pawła i OWC s. 228)
- **R2.7** JEŻELI władza ma uzasadnienie sakralne (SD-10 = T) i SD-04 = T, TO bizantyńska. JEŻELI SD-10 = P (tytuł „syna nieba”) i państwo wyrasta z rodu (US-07 = T), TO chińska (CB1 s. 134; OWC s. 221).
- **R2.8** JEŻELI kapłani lub uczeni w religii są źródłem prawa (SD-14 = T), TO sakralna (żydowska, bramińska) albo arabska (szkoły prawnicze, SD-14 = P). Klerykalizm NIE jest cechą łacińską, bo teokracja jest obca Kościołowi (CB2 s. 112–113; CZ s. 877).
- **R2.9** JEŻELI spełnione są trzy postulaty Kościoła, ale odrzucona niezależność Kościoła (SD-17 = P), TO bizantyńska (OWC s. 226). JEŻELI brak dożywotniej monogamii, TO odpadają łacińska i bizantyńska (OWC s. 219).
- **R2.10** JEŻELI religia jest uniwersalna (SD-15 = T), TO łacińska, bizantyńska albo arabska. Rozróżnia je dopiero R2.1–R2.3 i US-15/US-16 (MET s. 4–5).

## R3. Ustrój obozowy i rodowość

- **R3.1 VETO.** JEŻELI zbiorowość nie jest zorganizowana obozowo (US-01 = F), TO wyklucza turańską, którą autor streszcza w słowie „obóz” (CB2 s. 13–15; OWC s. 220, 237).
- **R3.2** JEŻELI US-01 = T i prawo wojenne obowiązuje w pokoju (US-02 = T) i państwo trwa, dopóki podbija (US-03 = T), TO turańska (PD s. 86–87, 99, 105; OWC s. 237).
- **R3.3** JEŻELI zbiorowość tworzą ludzie werbowani niezależnie od pochodzenia (US-05 = T), TO turańska (PD s. 29–30; PLE1 s. 21–22). Ten sygnał odróżnia turańską od pozostałych cywilizacji rodowych.
- **R3.4** Samo wojsko nie oznacza ustroju obozowego. Wyodrębnione działy mechaniczne (wojsko, egzekutywa) istnieją też w łacińskiej (MP s. 230; PPL s. 75). Liczy się, czy organizacja wojskowa jest jedyną organizacją społeczną.
- **R3.5** JEŻELI ustrój jest rodowy (US-06 = T), TO jedna z czterech „cywilizacji rodowych”: turańska, chińska, bramińska albo arabska (OWC s. 219). Wybór: państwo jako wielka rodzina (US-07) daje chińską, kasty (US-18) bramińską, obóz (US-01) turańską, prawo z Koranu (SD-12) arabską.
- **R3.6 VETO.** JEŻELI rodowość jest TRWAŁA, połączona z poligamią lub półpoligamią i brakiem emancypacji rodziny jako zasady (US-06 = T przy TP-03 lub TP-04 = T i TP-07 = F), TO wyklucza łacińską (OWC s. 84–85, 219). Rodowość przejściowa tylko obniża pewność: wczesna łacińska współistniała z resztkami ustroju rodowego (OWC s. 77–78; PD s. 32–33; MP s. 235). JEŻELI US-06 = F, TO wyklucza chińską (OWC s. 77) i bramińską (OCL s. 23). Dla arabskiej i turańskiej brak rodowości nie wyklucza: kultura mauretańska wyemancypowała rodzinę i pozostała arabską (OCL s. 41–42), a kozaczyzna żyła bez rodu (CB2 s. 256–257).
- **R3.7** JEŻELI władca jest właścicielem państwa i ludzi (US-04 = T), TO monizm prawa prywatnego: turańska, arabska albo chińska (PD s. 86–88; najnowsze PPL s. 39–40; RMP s. 10). Wariant z 1930 r. dodaje bramińską (PMZ s. 2; MET s. 4), ale bramińską i tak rozstrzyga R0. JEŻELI natomiast wszystko pochłania państwo jako instytucja, a nie osoba (US-12 = T przy US-04 = P), TO monizm publiczny, czyli bizantyńska. Nie wolno łączyć tych dwóch w jeden „monizm” (PD s. 86–88).

## R4. Społeczeństwo a państwo, biurokracja

- **R4.1 VETO.** JEŻELI społeczeństwo nie organizuje się samodzielnie (US-09 = F), TO wyklucza łacińską. Odrębność organizacji społecznej od państwowej to jedna z trzech cech zasadniczych (PLE2 s. 13).
- **R4.2 VETO.** JEŻELI społeczeństwo nie ma głosu w państwie (US-10 = F), TO wyklucza łacińską. W łacińskiej nigdy nie było silnego państwa przy słabym społeczeństwie (MP s. 230; PD s. 332–333).
- **R4.3** JEŻELI US-09 = T i US-10 = F, TO NIE łacińska, lecz chińska (społeczeństwo autonomiczne bez wpływu na państwo) albo bramińska (autonomia kast), a przy samorządzie gmin bez własnego państwa także żydowska w ujęciu autora (OWC s. 220–221; CZ s. 357–358). Autonomia społeczeństwa nie wystarcza do łacińskiej. (wniosek)
- **R4.4** JEŻELI społeczeństwo działa tylko pod kontrolą i za zgodą państwa (US-09 = F), a państwo opiera się na biurokracji (US-13 = T), TO bizantyńska (OWC s. 222–223; OCL s. 25–27).
- **R4.5 VETO.** JEŻELI państwo jest celem, a społeczeństwo środkiem (US-11 = T), TO wyklucza łacińską (CB1 s. 242, 264; PPL s. 242–249). JEŻELI US-11 = F, TO wyklucza bizantyńską, bo statolatria jest jej rdzeniem (CB2 s. 65, 85).
- **R4.6 VETO.** JEŻELI etatyzm, czyli państwu wolno wszystko (US-12 = T), TO wyklucza łacińską (OWC s. 198; PD s. 383–384). Bramińską wyklucza w praktyce autonomia kast (OWC s. 220).
- **R4.7 VETO.** JEŻELI państwo opiera się na biurokracji, a nie na samorządzie (US-13 = T), TO wyklucza łacińską jako metodę dominującą (PD s. 333, 388). (wniosek; podział na państwa biurokratyczne i obywatelskie autor uważa za jedyny zasadniczy)
- **R4.8** JEŻELI społeczeństwo zmienia ustrój tylko przewrotem (US-19 = T) w kontekście chińskim (cesarz-arcypatriarcha, areligijność), TO wzmacnia to chińską (OWC s. 221; PD s. 393). Poza tym kontekstem US-19 = T jest sygnałem mieszanki i mechanizmu (US-17), a nie dowodem chińskiej: „bez mieszanki nie ma rewolucji”, a rewolucyjność rodzi się tylko w mechanizmach (PD s. 392–394, 397). Biurokracja i rewolucja wzajemnie się rodzą (NOZ s. 176).

## R5. Naród, jedność, organizm

- **R5.1 VETO.** JEŻELI występuje naród w sensie Konecznego (US-14 = T: dobrowolny, ze społeczeństwa, nie z państwa, z ojczyzną, językiem ojczystym i historyzmem), TO wyklucza jako czyste bizantyńską, turańską, żydowską, bramińską, arabską i chińską. Naród istnieje tylko w łacińskiej (OWC s. 231–232; CUZ s. 136; CB2 s. 200). Obecność narodu u ludu innej cywilizacji wskazuje na składnik łaciński w mieszance; tak autor tłumaczy ruskie poczucie narodowe (NOZ s. 133–134) i XIX-wieczną ideę narodową Żydów (CZ s. 821).
- **R5.2** JEŻELI tekst mówi o „narodzie”, ale wywodzi go z państwa, języka albo krwi, TO US-14 = F (nie jest to naród w sensie autora; OWC s. 230; PPL s. 206). Poczucie narodowe przy dwóch cywilizacjach to utopia (OWC s. 231–232).
- **R5.3** JEŻELI US-14 = F, TO NIE wyklucza to łacińskiej, bo we wczesnym średniowieczu „narodów nie było”, a łacińska istniała (CB2 s. 17, 36). Brak narodu obniża tylko pewność rozpoznania.
- **R5.4 VETO.** JEŻELI jedność osiąga się przez ujednostajnienie (US-15 = T), TO wyklucza łacińską. Kult jednostajności u ludów niebizantyńskich to bizantyński przeżytek (OCL s. 217; OWC s. 198). JEŻELI brak jedności w rozmaitości (US-16 = F), TO także wyklucza łacińską.
- **R5.5 VETO.** JEŻELI państwo jest urządzone jako mechanizm (US-17 = T), TO wyklucza łacińską: państwo łacińskie może być tylko organizmem, a mieszanina organizmu i mechanizmu to „trucizna” (MP s. 230; PPL s. 7). Wyjątek: wyodrębnione działy mechaniczne (R3.4).
- **R5.6** JEŻELI US-17 = T, TO rozróżnij: mechanizm obozowy daje turańską (MP s. 230–231), mechanizm biurokratyczny z cezaropapizmem bizantyńską (CB1 s. 188), mechanizm rytualny z państwem-rodziną chińską (RM s. 230–232), mechanizm z aprioryzmu sakralnego żydowską w ujęciu autora (CZ s. 871–873).

## R6. Stosunek do czasu

Skala według OWC s. 214–215: czasomiernictwo (CZ-01), cykl (CZ-02), kalendarz (CZ-03), era (CZ-05), historyzm (CZ-07). Szczebli nie trzeba przechodzić po kolei: kalendarz nie musi prowadzić do ery (Egipt, Chiny), a era do historyzmu (Żydzi, Arabowie, Turcja).

- **R6.1** Stosunek do czasu różnicuje rodzaj, a nie szczebel (OWC s. 217). Nie wolno go liczyć jako „poziomu rozwoju” wspólnego dla wszystkich cywilizacji.
- **R6.2** JEŻELI jest kalendarz bez ery (CZ-03 = T, CZ-05 = F) i cykl (CZ-02 = T), TO chińska (OWC s. 214–215). JEŻELI kalendarz ustala władza (CZ-04 = T), TO wzmacnia to chińską (OLH s. 26; RM s. 230–232).
- **R6.3** JEŻELI jest era bez historyzmu (CZ-05 = T, CZ-07 = F), TO arabska, żydowska albo turańska w odmianie tureckiej (OWC s. 214–215). Według późniejszego CZ (1943) dawni Izraelici ery nie mieli, więc dla żydowskiej era jest tylko częściowa (CZ s. 406–410).
- **R6.4 VETO.** JEŻELI brak historyzmu (CZ-07 = F), TO wyklucza łacińską: „cywilizacja zachodnia nigdzie nie obywa się bez historyzmu” (PLE2 s. 149; OWC s. 215–216; CZ s. 423).
- **R6.5 VETO.** JEŻELI CZ-07 = T, TO wyklucza żydowską i bramińską, bo w sakralnej cała spuścizna jest święta (CZ s. 411–412). Dla pozostałych historyzm wskazuje na składnik łaciński (CZ s. 423: ma go tylko łacińska).
- **R6.6** Historyzm to nie konserwatyzm. JEŻELI tekst powtarza przeszłość bezkrytycznie albo zakazuje zmian z racji świętości, TO CZ-07 = F i CZ-11 = T. Historyzm maksymalny to zastój (PLE1 s. 46), a ślepy konserwatyzm ludu to nie historyzm (PLE1 s. 74–75).
- **R6.7** JEŻELI działania mają terminy, czas jest oszczędzany, a obowiązki uzasadnia się dobrem następnych pokoleń (CZ-08, CZ-09, CZ-10 = T), TO jest to sygnał łaciński (OWC s. 216–217; MP s. 213). Przypisanie nierozumienia terminu ludom Azji (PD s. 42–43; MP s. 213) to stereotyp autora: w tekście ocenia się metodę, a nie pochodzenie piszącego.
- **R6.8** JEŻELI przeszłość jest czczona jako kult przodków bez chronologii (CZ-12 = T), TO chińska (PD s. 148–149).
- **R6.9** Zmiana kalendarza sama nie zmienia cywilizacji (OWC s. 239). Nie traktuj reformy kalendarza jako dowodu zmiany rodzaju.
- **R6.10** W jednym zrzeszeniu może panować tylko jedno czasomiernictwo i jedna metoda opanowania czasu (OWC s. 108–112). JEŻELI tekst łączy dwie metody, TO jest to sygnał mieszanki.

## R7. Rozstrzyganie dominacji w mieszance (dla działów SD, CZ, US)

- **R7.1** JEŻELI stwierdzenia z jednego bloku wskazują różne cywilizacje, TO najpierw zastosuj weta (R0.4–R6.5). Cywilizacja z wetem nie może być dominująca, nawet jeśli ma najwięcej trafień. (wniosek; czynnik niewspółmierny liczy się jako ujemny, PD s. 184) **Rozstrzygnięcie S-14 (decyzja Pawła 2026-12-16): weto łamie tylko czystą postać; przewagę liczy rys. 2 z wpływów w tekście, więc ta reguła opisuje metodę, a nie zmienia wyniku.**
- **R7.2** Pierwszeństwo kryteriów: sakralność (R0) przed supremacją sił (R1), ta przed ustrojem (R3–R5), a ten przed czasem (R6). Uzasadnienie: kolejność systematyki (OWC s. 219, 227–228, 234). Kolejność wewnątrz R3–R6 to konstrukcja aplikacji, nie Konecznego.
- **R7.3** O przewadze w mieszance rozstrzyga faktycznie obowiązująca metoda, a nie deklaracja. Najpewniejszym kryterium jest to, czyje prawo faktycznie obowiązuje, zwłaszcza prywatne; religia i język bywają zawodne (PD s. 221–222). Dla bloku SD oznacza to: liczy się, kto faktycznie mianuje duchownych i co spotyka krytyka władzy (SD-04, SD-08), a nie deklaracje o wolności religii.
- **R7.4** JEŻELI deklaracje są łacińskie (np. niezależność Kościoła, samorząd), a praktyka bizantyńska albo turańska (cezaropapizm, biurokracja, karanie krytyków), TO dominuje praktyka. Według autora bizantyńska jest „w teorii bliżej łacińskiej, w praktyce obok turańskiej” (OWC s. 222–223). **Rozstrzygnięcie S-14 (decyzja Pawła 2026-12-16): weto łamie tylko czystą postać; przewagę liczy rys. 2 z wpływów w tekście, więc ta reguła opisuje metodę, a nie zmienia wyniku.**
- **R7.5** JEŻELI przy równych pozostałych sygnałach ścierają się metoda łacińska i wschodnia, TO zgodnie z obserwacją autora górę bierze pierwiastek wschodni (OCL s. 183, 193–194; OWC s. 240), a niższa bez mieszanek jest silniejsza od wyższej z mieszankami (PD s. 318). To nie wyrok „zawsze”: PD s. 293–294 wyklucza konieczność, więc reguła działa tylko jako rozstrzygnięcie remisu.
- **R7.6** JEŻELI cechy bizantyńskie i turańskie występują razem (SD-04 i US-01, US-12 i US-04), TO rozważ mieszankę z tłem turańskim, jak w Rosji według autora: Moskwa jest turańska, a bizantyńska tylko w sprawach cerkiewnych (OWC s. 198, 220; CB2 s. 171–172). Cezaropapizm bez obozowości wskazuje bizantyńską, obozowość bez cezaropapizmu turańską.
- **R7.6a** JEŻELI porządek publiczny opiera się na prawie prywatnym władcy-właściciela lub magnatów, ale bez ustroju obozowego (US-04 = T, US-01 = F), TO turańska jest składnikiem mieszanki, a nie wykluczona; weto US-01 dotyczy tylko czystej turańskiej (czasy saskie: MP s. 251; NOZ s. 132–133).
- **R7.6b** JEŻELI państwo pochłania prawo prywatne (PP-03 = T), a zarazem jest obóz i władca-właściciel (US-01, US-04 = T), TO wynik to mieszanka z tłem turańskim, a nie czysta bizantyńska (NOZ s. 135: bolszewizm „arcybizantynizm, ale przede wszystkim motywy turańskie”; RMP s. 13).
- **R7.7** JEŻELI cechy łacińskie (naród, historyzm, samorząd) współistnieją z cezaropapizmem i jednostajnością, TO rozważ „bizantynizm niemiecki” jako odmianę bizantyńskiej na Zachodzie (OLH s. 43; CB2 s. 239–240; OCL s. 182–183).
- **R7.8** Mieszanka nie daje nowej cywilizacji, tylko acywilizację (PD s. 259). Wynik „mieszanka” musi wskazywać dominującą metodę i obce składniki, a nie tworzyć syntezy. Drobne zapożyczenia zgodne z własną metodą, np. zmiana kalendarza, nie tworzą mieszanki (PD s. 259–260; OWC s. 239).
- **R7.9** Rozstrzyga metoda stawiająca większe wymagania moralne, a nie technika ani bogactwo (M58; PD s. 114, 130, 313–314). Dla działów SD i US: sprawność biurokracji, siła wojska ani skuteczność podbojów nie są argumentem za wyższością metody.
- **R7.10** Wszelkie wagi i progi przy tych regułach są konstrukcją aplikacji. Koneczny nie podaje punktacji, a iloczyn społeczny jest jakościowy (PD s. 119).
