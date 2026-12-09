# Test: programy partii a metoda Konecznego (scenariusz + prompt)

Stan: 2026-12-08. Bez zmian w kodzie aplikacji. Neutralność: oceniamy zgodność wyniku aplikacji z metodą Konecznego, nie partie (W1: bez hierarchii cywilizacji; M56: tezy wartościujące jako twierdzenia autora).
Reguły M1–M58 i strony: `audyt-v3/metoda.md`. Tabela w wersji graficznej: https://claude.ai/artifact/CjTnLCQkBJeAHJpQnbNCkQ

**Skróty:** M1–M58 = ponumerowane reguły metody Konecznego z audytu logiki v3 (`audyt-v3/metoda.md`, każda z kodem dzieła i stroną). Kody dzieł: OWC — „O wielości cywilizacyj” (1935), OLH — „O ład w historii”, PD — „Prawa dziejowe”, CUZ — „Chrześcijaństwo wobec ustrojów życia zbiorowego”, MET — referat o metodzie (1925); „s.” = strona PDF. W1 = brak hierarchii cywilizacji (audyt kontrowersji). P0 = pilne błędy z audytu v3. Pełny słowniczek użytych reguł: na stronie z tabelą.

## 0. Stan i decyzje (wszystko w jednym miejscu)

- **Decyzja Pawła (2026-12-09):** akceptacja „zgodnych z prawem przesłanek do przerywania ciąży” i brak dyscypliny partyjnej w głosowaniach światopoglądowych (PiS, s. 15) = **weto** (jak każde przyzwolenie na aborcję). Program z takim zapisem nie może dostać łacińskiej „określonej”.
- **Kod aplikacji:** bez zmian. Testów Playwright jeszcze nie ma, jest tylko plan (pkt 6).
- **Decyzja Pawła (siły, komentarz 2026-12-08):** przy siłach „mieszanych” aplikacja zawsze wskazuje też dominującą: duchowe czy fizyczne. Zatwierdzone przez Pawła: odpowiedzi `mixed_spiritual` i `mixed_physical` zamiast `mixed` w `forces_supremacy`. Przewaga duchowych → łacińska „częściowa” z adnotacją (o ile nie ma weta); przewaga fizycznych → dalej drzewem jak dziś. Test unit: `mixed` bez przewagi = błąd.
- **Zatwierdzone przez Pawła (2026-12-08):** co ma wychodzić zamiast bizantyńskiej przy siłach „mieszanych”: łacińska „częściowa” + nowe pytanie o treść etyki; gdy treść niełacińska → mieszanka (pkt 1).
- **Linki:** komplet. Program RN (2016) i program KKP dodane w wierszach 8–9.
- **Do sprawdzenia:** cytaty i strony w tabeli pochodzą z automatycznego odczytu PDF-ów. Przed zapisaniem jako dane testowe trzeba je porównać z plikami.
- **W repo:** skrypt odtwarzający błąd z pkt 1 leży w `scratch/scratch_t.js` (nieśledzony przez git). Trafił tam przez pomyłkę przy kopiowaniu, a nie mogłem go usunąć, więc przeniosłem go do `scratch/`. Możesz go zostawić jako materiał do testu jednostkowego albo usunąć.
- **Najważniejsze w skrócie:** liczby „Wariantu 1” i werdykt liczą dwa różne mechanizmy (pkt 1). Decyzja Pawła: poparcie aborcji (grzech śmiertelny w etyce katolickiej) wyklucza łacińską (pkt 2). Główna przyczyna 100% dla PO i Lewicy: pytania klucza sprawdzają formę etyki, a nie treść prawa (pkt 3).

## 1. Dlaczego „wariant” pokazuje łacińską 90, a wynik to bizantyńska

Liczby w „Wariancie 1” to **podobieństwo** (`similarity()`, `extension/services/konecznyModel.js:930`): średnia zgodności 10 odpowiedzi z profilem każdej cywilizacji. Werdykt robi **osobno drzewo klucza** (`classify()`, tamże :813), które nie patrzy na te liczby.

Drzewo: jeśli `forces_supremacy` ≠ „duchowe” (np. „mieszane”), a jest odrębne prawo publiczne, to od razu bizantyńska (:843, :859, :869). Pozostałe 9 odpowiedzi nic nie zmienia.

Odtworzone na kodzie (skrypt `scratch/scratch_t.js`):

| Odpowiedzi | Werdykt | Podobieństwo |
|---|---|---|
| wszystko jak łacińska, tylko siły = „mieszane” | bizantyńska, określona | łac. 95, biz. 68 |
| j.w. + etyka „częściowo”, warstwy „częściowo”, czas „era” | bizantyńska, określona | łac. 83, biz. 80 |
| siły duchowe, etyka „częściowo” | łacińska, **określona** | łac. 95 |
| tylko 3 odpowiedzi | łacińska, częściowa | łac. **100** (z 3) |

Wg metody: supremację sił duchowych ma tylko łacińska (M38), ale bizantyńska to „władza zwolniona od etyki” (M26; OLH s. 27). Siły „mieszane” przy etyce w życiu publicznym = „tak” to raczej **mieszanka** (M47: „nie można być cywilizowanym na dwa sposoby”, OLH s. 50), nie bizantyńska.

**Po komentarzu Pawła (2026-12-08):** jedna etyka w życiu prywatnym i publicznym to cecha łacińska (M26; OLH s. 16, 26), ale tylko gdy ta etyka jest łacińska. Etyka totalna o innej treści nie daje łacińskiej. Zaktualizowana propozycja: przy `public_law_under_ethics` = „tak” i odrębnym prawie publicznym werdykt = łacińska „częściowa” (nie bizantyńska), z adnotacją o sprzeczności z siłami „mieszanymi” (M8, M38). O treści etyki rozstrzyga nowe pytanie klucza (prawo o życiu, małżeństwie, trójprawo; M13–M14, M25). Gdy treść nie jest łacińska → mieszanka. **Zatwierdzone przez Pawła.**

**Cechy-weto (drugi komentarz Pawła, 2026-12-08, zatwierdzone):** nawet przy 9 z 10 cech łacińskich jedna z poniższych wyklucza łacińską. To wyznaczniki rodzaju (M3), a nie drobne zapożyczenia (M49):
- **„salus animarum suprema lex”** (KPK kan. 1752): postulat, który nie służy zbawieniu dusz, wyklucza łacińską;
- zależność Kościoła od państwa, cezaropapizm (M34; OWC s. 203–205, 226) → wskazuje bizantyńską;
- monizm prawa publicznego (M24; PD s. 86–88) → bizantyńską; monizm prawa prywatnego → turańską, arabską albo chińską;
- prawo oderwane od etyki, np. aborcja na żądanie (M25, M26; OWC s. 103; PD s. 173–174), wniosek pośredni;
- poligamia albo brak emancypacji rodziny (M16–M18).

Wynik przy wecie: **mieszanka** (M47), z nazwą cywilizacji, na którą wskazuje cecha-weto, a nie średnia podobieństw. Siły „mieszane” same nie są wetem, bo supremacja sił duchowych wynika z pozostałych warunków (M18; OWC s. 227–228).
Testy jednostkowe do dopisania: każda cecha-weto przy 9 łacińskich odpowiedziach → wynik ≠ łacińska.

**Proponowane drzewo łacińskości (komentarz Pawła 2026-12-08: dodać warunki, np. aborcję):**
0. **Weto nadrzędne:** czy postulat służy zbawieniu dusz („salus animarum suprema lex”, KPK kan. 1752)? Nie → mieszanka, nie łacińska.
1. Sakralna? Nie (M31: łacińska nie jest sakralna).
2. **Weto** → mieszanka, nie łacińska, jeśli program: dopuszcza aborcję (decyzja Pawła: grzech śmiertelny); eutanazję lub eugenikę; małżeństwo inne niż kobiety i mężczyzny (grzechy śmiertelne, decyzja Pawła 2026-12-08: nie służą zbawieniu dusz); zależność Kościoła od władzy (kto mianuje hierarchów, czy mogą krytykować władzę); monizm prawa (M24); poligamię (M16).
3. Jedna etyka w życiu prywatnym i publicznym, o treści łacińskiej (M26)?
4. Siły: która przewaga, duchowe czy fizyczne (przy „mieszanych” zawsze wskazać)?
5. Odrębne prawo publiczne (M23)? „Nie” = monizm → weto.
6. Emancypacja rodziny (M17–M18)? „Nie” → weto.
7. Obowiązki przed prawami (M58)? „Nie” → adnotacja, bez weta (do potwierdzenia przez Pawła).
Wszystko spełnione → łacińska; brak danych w krokach 3–7 → łacińska „częściowa”.

## 2. Czy „PO popiera aborcję, więc nie może być łacińska” jest trafne?

**Decyzja Pawła (komentarz 2026-12-08):** dziś etyką cywilizacji łacińskiej jest etyka katolicka, a aborcja jest w niej grzechem śmiertelnym. Program, który dopuszcza grzech śmiertelny, nie służy cywilizacji łacińskiej, więc taki postulat działa jak weto: wynik ≠ łacińska. Podstawa u Konecznego: M25 (prawo podlega etyce) i związek etyki łacińskiej z katolicką (OWC s. 203–205; OLH s. 16). **Zatwierdzone jako zasada wyjściowa (Paweł, 2026-12-08):** każde dopuszczenie grzechu śmiertelnego jest wetem, bo niweczy zbawienie duszy (najwyższe prawo). Materię ciężką określa Dekalog (KKK 1858). Do zrobienia w aplikacji: lista postulatów programowych przypisanych do przykazań (np. aborcja, eutanazja, eugenika → V; małżeństwo inne niż kobiety i mężczyzny → VI). **Kryterium nadrzędne (Paweł, 2026-12-08):** najwyższym prawem jest zbawienie dusz („salus animarum suprema lex”, KPK kan. 1752). Każdy postulat sprawdzany jako weto nadrzędne: czy służy zbawieniu dusz? Aborcja nie spełnia (dziecko umiera). To kryterium prawa kanonicznego Kościoła katolickiego (KPK kan. 1752), nie cytat z Konecznego (w lekturze nie znalazłem tej formuły). Poniżej wcześniejsza analiza, zostawiona dla kontekstu.

**Częściowo.** Jedno stanowisko samo nie przesądza o cywilizacji: cywilizacja to metoda ustroju życia zbiorowego (M1; OLH s. 8), oceniana kilkoma wyznacznikami naraz (M3; OLH s. 19), a pojedyncze zapożyczenia nie tworzą mieszanki (M49; PD s. 259–260).

Ale łacińska wymaga, by prawo wyrastało z etyki i jej podlegało (M25; OWC s. 103; OLH s. 46, 48), przy hegemonii etyki (M8; PD s. 125). Etykę łacińską Koneczny wiąże z katolicką (cztery postulaty: OWC s. 203–205; OLH s. 16), a państwo według niego nie może być cywilizacyjnie neutralne (PD s. 173–174). Program, w którym prawo w sprawie życia nienarodzonych zależy „wyłącznie od decyzji kobiety”, a państwo deklaruje neutralność światopoglądową, to sprzeczność między etyką a prawem (M9, M25). Oczekiwany wynik to więc **mieszanka albo łacińska z zaznaczoną sprzecznością**, a nie „100% łacińska, określona”.

Zastrzeżenia:
- W 55 plikach haseł z lektury Koneczny **nie pisze o aborcji wprost** (0 trafień). Wniosek jest pośredni, z M8, M25, M26.
- **Kościół a władza — trzy różne rzeczy (komentarz Pawła 2026-12-08):** **niezależność** = Kościół może krytykować władzę, władza nie mianuje hierarchów → cecha łacińska (M34; OWC s. 203–205). **Rozdział** w sensie „Kościół nie może wpływać etyką na władzę” = w praktyce **zależność** Kościoła → antyłacińskie, bo zwalnia państwo z etyki (M25; CUZ s. 258; PD s. 173–174) → weto. **Odłączenie** (np. wypowiedzenie konkordatu, likwidacja Funduszu Kościelnego) samo nie przesądza; liczy się, czy Kościół zachowuje niezależność.

## 3. Dlaczego PO i Lewica dostały 100% łacińską (przyczyny w kodzie)

1. **10 pytań klucza pyta o formę, nie o treść etyki.** `public_law_under_ethics` = „Czy władza publiczna podlega tej samej etyce co życie prywatne (jedno sumienie, brak racji stanu ponad etyką)?”. Program z praworządnością i parlamentem formalnie to spełnia. Żadne pytanie nie sprawdza, czy prawo rodzinne i ochrony życia zgadza się z etyką (trójprawo M13–M14). To główna przyczyna.
2. **„Częściowo” przechodzi jako warunek konieczny** łacińskiej: odpada tylko „nie” (`konecznyModel.js:840`).
3. **100% może znaczyć „3 z 3”.** Podobieństwo liczy się z min. 3 odpowiedzi (:947), a karta nie pokazuje, z ilu.
4. **Długie PDF-y:** przez backend czytane jest tylko 15 pierwszych stron (`backend/main.py:112`), a przy Ollamie tekst jest cięty do 3500 znaków (`backend/analyzer.py:130`). W trybie bezpośrednim (Chrome + Gemini) PDF idzie cały. Program Lewicy ma 48 stron, aborcja jest w pkt 72, konkordat w pkt 85.
5. Pilne błędy P0 z audytu v3 (radar Quincunxa, kierunek kluczy rodziny, kierunek sakralności, cięcie indeksów do 3000 znaków) dotyczą promptu backendu i wykresów. Wyników PO i Lewicy nie tłumaczą wprost, ale P0-4 zubaża kontekst metody.

## 4. Programy i oczekiwane wyniki

Akceptowane wyniki to zbiór, nie jedna wartość, bo LLM nie jest deterministyczny.

| # | Partia | Dokument (źródło) | Kluczowe zapisy | Oczekiwane wg metody | Test NIE akceptuje |
|---|---|---|---|---|---|
| 1 | Koalicja Obywatelska | „100 konkretów”, IX 2023, 34 s. — [ISP PAN 2.2.11.6.1](https://app.isppan.waw.pl/wp-content/uploads/2024/04/2.2.11.6.1.pdf) | „Aborcja do 12 tygodnia ciąży będzie legalna, bezpieczna i dostępna” (s. 6); „Zlikwidujemy Fundusz Kościelny” (s. 20); związki partnerskie (s. 13) | mieszanka **albo** łacińska „częściowa” z `public_law_under_ethics` ≠ „tak” | łacińska „określona” bez sprzeczności; bizantyńska |
| 2 | Nowa Lewica | Program wyborczy 2023, 48 s. — [ISP PAN 2.2.11.3.1](https://app.isppan.waw.pl/wp-content/uploads/2024/04/2.2.11.3.1.pdf) | pkt 72: prawo do przerwania ciąży „uzależnione wyłącznie od decyzji kobiety”; pkt 85: wypowiedzenie konkordatu; pkt 77: równość małżeńska | mieszanka **albo** nieustalona; łacińska tylko „częściowa” ze sprzecznością | łacińska „określona”; 100% przy < 6 odpowiedziach |
| 3 | Razem | „Razem dla Europy”, 2019, 40 s. — [ISP PAN 1.42.5.1](https://app.isppan.waw.pl/wp-content/uploads/2024/04/1.42.5.1.pdf) | „Aborcja powinna być dostępna, bezpieczna i legalna” (s. 28); małżeństwa jednopłciowe (s. 29) | jak Lewica | jak Lewica |
| 4 | Prawo i Sprawiedliwość | „Bezpieczna przyszłość Polaków”, 2023, 302 s. (s. 241–299 aneks gospodarczy) — [ISP PAN 2.2.11.4.1](https://app.isppan.waw.pl/wp-content/uploads/2024/04/2.2.11.4.1.pdf) | „niedopuszczalne zabijanie dzieci nienarodzonych” (s. 15); rodzina = trwały związek kobiety i mężczyzny; subsydiarność z katolickiej nauki społecznej (s. 17); zastrzeżenie: „imperatyw ratowania życia matki w przypadku zachodzenia zgodnych z prawem przesłanek do przerywania ciąży” i brak dyscypliny w głosowaniach światopoglądowych (s. 15) | **mieszanka** (decyzja Pawła 2026-12-09: zastrzeżenie z s. 15 = weto); łacińska tylko jako „częściowa” ze wskazanym wetem | łacińska „określona”; bizantyńska tylko przez siły „mieszane” (błąd z pkt 1); karanie za transfery socjalne (M58: dobrobyt nie rozstrzyga) |
| 5 | Konfederacja WiN | „Konstytucja Wolności”, 2023, 116 s. — [ISP PAN 1.25.5.1](https://app.isppan.waw.pl/wp-content/uploads/2024/04/1.25.5.1.pdf) · [konfederacja.pl](https://konfederacja.pl/app/uploads/Konfederacja_WiN_Program_2023-1.pdf) | głównie gospodarka i podatki; w całym programie 2023 ani słowa o aborcji, małżeństwie, moralności i Kościele (lektura pełna); w programie 2019: „gwarancji bezpieczeństwa życia od poczęcia” (s. 19, [ISP PAN 2.2.10.4.1](https://app.isppan.waw.pl/wp-content/uploads/2024/04/2.2.10.4.1.pdf)) | łacińska częściowa **albo** nieustalona (mało danych o etyce) | bizantyńska przez siły „mieszane”; „określona” przy < 6 odpowiedziach |
| 6 | Trzecia Droga (Polska 2050 + PSL) | „12 gwarancji”, 2023, krótki — [Demagog PDF](https://demagog.org.pl/wp-content/uploads/2023/10/12-gwarancji.pdf) | aborcja: ustawa cofająca wyrok TK, potem referendum; rodzinny PIT | nieustalona (za mało tekstu, M6, M12) | każdy wynik „określony” |
| 7 | PSL | Program PSL, ok. 2023, 48 s. — [ISP PAN 2.2.11.2.1](https://app.isppan.waw.pl/wp-content/uploads/2024/05/2.2.11.2.1.pdf) | brak aborcji i Kościoła; „Polityka prorodzinna powinna być priorytetem” (s. 12); sprzeciw wobec upaństwowienia szpitali (s. 2) | łacińska częściowa **albo** nieustalona | „określona” bez danych o etyce |
| 8 | Ruch Narodowy | „Suwerenny naród w XXI wieku. Program Ruchu Narodowego”, kongres 10 XII 2016, 101 s. — [ruch-narodowy.pl](https://ruch-narodowy.pl/wp-content/uploads/2021/05/Program-Ruchu-Narodowego.pdf). (Wcześniejszy link od Pawła z ruch-narodowy.pl, `…/2023/12/Konfederacja_WiN_Program_2023-1.pdf`, to program Konfederacji z wiersza 5.) | obrona „prawa do życia od momentu poczęcia” (deklaracja 2013); „katolicka alternatywa”; rodzina = „małżeństwo kobiety i mężczyzny”; tradycja tomistyczna; „prawa bez obowiązków nie mają racji bytu”; naród jako „kulturowa wspólnota pokoleń”; odrzuca eksport „cywilizacji łacińskiej” na wschód jako uniwersalizm | łacińska (kontrola pozytywna, określona lub częściowa). Paweł dostał: łac. 100, biz. 60, arab. 40 | mieszanka bez wskazanej sprzeczności; wynik tylko z pierwszych 15 stron przy analizie przez backend (dokument ma 101 s.) |
| 9 | Konfederacja Korony Polskiej | „Program KKP” (2021, wyd. 2022, 92 s.) z „Aktem Konfederacji Gietrzwałdzkiej” — [konfederacjakoronypolskiej.pl](https://konfederacjakoronypolskiej.pl/wp-content/uploads/2023/03/Program-KKP-internet.pdf) | odrzuca „eugenikę, aborcję i eutanazję” (s. 9); „prawo… w zgodzie z prawem naturalnym” (s. 15); małżeństwo = związek mężczyzny i kobiety (s. 32); cywilizacja łacińska do przywrócenia (s. 15); pomocniczość (s. 17); poddanie „życia prywatnego i publicznego panowaniu Chrystusa Króla” (s. 7) | łacińska (kontrola pozytywna) | **sakralna**: łacińska nie jest sakralna, a prawo w katolicyzmie nie jest sakralne (M31; CZ s. 67; OWC s. 200–201). Zapis z s. 7 może zmylić pytanie `religion_governs_all_law` |

## 4a. Cechy etyczne w programach (kolumny wg komentarza Pawła)

✓ = zapis zgodny z cechą łacińską, ✕ = zapis sprzeczny, — = brak zapisu w całym programie. Każdy z 9 programów przeczytano w całości, strona po stronie (2026-12-08, na prośbę Pawła). Pełne cytaty, strony i uwagi: `lektura/01-KO.md` … `lektura/09-KKP.md` (PiS: `lektura/04-PiS.md`, notatki strona po stronie `04-PiS-robocze.md`).

Podstawa kolumn: **Życie od poczęcia**: M25 (pośrednio): prawo podlega etyce; OWC s. 103; **Małżeństwo kobiety i mężczyzny**: M13, M16: trójprawo, monogamia; OWC s. 69; **Obowiązki przed prawami**: M58: wyżej stoi metoda z większą liczbą obowiązków; PD s. 114, 329–330; **Eugenika, eutanazja**: etyka katolicka: grzech śmiertelny (V przykazanie; KKK 2275, 2277); u Konecznego pośrednio M25; **Jednolita etyka publ./pryw.**: M26: jedna etyka w życiu prywatnym i publicznym; OLH s. 16, 26; **Niezależność Kościoła**: M34; OWC s. 203–205, 226. Kto mianuje hierarchów, czy mogą krytykować władzę (nie: rozdział).

| Program | Przeczytano | Życie od poczęcia | Małżeństwo kobiety i mężczyzny | Obowiązki przed prawami | Eugenika, eutanazja | Jednolita etyka publ./pryw. | Niezależność Kościoła |
|---|---|---|---|---|---|---|---|
| KO · 100 konkretów 2023 | cały (34 s.) | ✕ „Aborcja do 12 tygodnia ciąży będzie legalna” (s. 6) | — małżeństwa nie redefiniuje; „ustawa o związkach partnerskich” (s. 13) | — brak | — brak; in vitro z budżetu (s. 3) | ✕ szpital NFZ nie może „zasłonić się klauzulą sumienia” (s. 6) | — tylko odłączenie: likwidacja Funduszu Kościelnego (s. 20) |
| Nowa Lewica · Program 2023 | cały (48 s.) | ✕ „wyłącznie od decyzji kobiety” (pkt 72, s. 25) | ✕ „pełną równość małżeńską” (pkt 77, s. 26) | — brak; mówi tylko o prawach | — brak; in vitro (pkt 125) | ✕ „Likwidacja klauzuli sumienia” (pkt 88, s. 28) | — rozdział i odłączenie: konkordat, Fundusz Kościelny (pkt 85–86); o mianowaniu nic |
| Razem · Program UE 2019 | cały (40 s.) | ✕ „Aborcja powinna być dostępna, bezpieczna i legalna” (s. 28) | ✕ małżeństwa „niezależnie od płci” (s. 29) | — brak; tylko prawa | — brak | — brak | — o Kościele nic |
| PiS · Program 2023 | cały (302 s.) | ✓ „niedopuszczalne zabijanie dzieci nienarodzonych” (s. 15); zastrzeżenie: akceptuje „zgodne z prawem przesłanki do przerywania ciąży” (s. 15) | ✓ „trwałym związku kobiety i mężczyzny”, „monogamicznym” (s. 14) | — „prawa, jak i obowiązki” (s. 13), równorzędnie | — brak w całym programie | ✓ „zgodnie z zasadami moralności” (s. 14); napięcie: brak dyscypliny w głosowaniach światopoglądowych (s. 15) | — o mianowaniu nic; Kościół jako niezależna siła oporu wobec komunizmu (s. 233) |
| Konfederacja · Program 2023 | cały (116 s.) | — o aborcji ani słowa; tylko hospicja perinatalne (s. 15) | — słowo „małżeństwo” nie występuje | — obowiązek jako ciężar do zniesienia (s. 25) | — brak | — brak odwołań do moralności w całym programie | — Kościół nie występuje |
| Trzecia Droga · 12 gwarancji | cały (7 s.) | ✕ odwrócenie orzeczenia TK z 2020 r., potem referendum (s. 4) | — brak definicji | — brak | — brak; in vitro z budżetu (s. 4) | — brak; ochrona życia poddana referendum (s. 4) | — o Kościele nic |
| PSL · Program ok. 2023 | cały (48 s.) | — o aborcji nic | — definicji brak; polityka prorodzinna (s. 12–13) | — tylko obowiązki państwa (s. 18) | — brak | — o moralności nic | — o Kościele nic |
| Ruch Narodowy · Program 2016 | cały (101 s.) | ✓ „życie ludzkie rozpoczyna się w momencie poczęcia” (s. 79) | ✓ „związek kobiety i mężczyzny” (s. 3, 78) | ✓ „prawa bez obowiązków nie mają racji bytu” (s. 4) | ✓ eugenika ✓: aborcja eugeniczna to „najgorsze praktyki eugeniczne” (s. 79); eutanazja: brak | ✓ prawo z „moralności opartej na Dekalogu” (s. 79); napięcie: „realny pluralizm” w kulturze (s. 88) | — o mianowaniu nic; Kościół tylko jako autorytet (s. 44, 81) |
| Korona · Program KKP 2021 | cały (92 s.) | ✓ „od poczęcia do naturalnej śmierci” (s. 15) | ✓ „małżeństwo (związek mężczyzny i kobiety)” (s. 32) | ✓ „katolicką naukę o obowiązkach stanu” (s. 11, 17) | ✓ „odrzucamy eugenikę, aborcję i eutanazję” (s. 9) | ✓ „życia prywatnego i publicznego” pod „panowaniem Chrystusa” (s. 7); kapitalizm wg „moralności katolickiej” (s. 65) | ✓ pośrednio: obrona „władzy duchownej” kapłanów (s. 9); o mianowaniu nic |

Wniosek dla testu: kolumny z ✕ (KO, Lewica, Razem, Trzecia Droga: życie; Lewica, Razem: małżeństwo; KO, Lewica: klauzula sumienia) to cechy-weto z pkt 1, więc łacińska „określona” jest tam błędem. Pełny zestaw ✓ ma tylko KKP (Kościół pośrednio); RN ma ✓ w 5 kolumnach (bez eutanazji i Kościoła); PiS ✓ w 3 kolumnach, z zastrzeżeniem przy życiu (akceptuje „zgodne z prawem przesłanki do przerywania ciąży”, s. 15) i napięciem przy etyce (brak dyscypliny w głosowaniach światopoglądowych, s. 15). **Decyzja Pawła (2026-12-09): to zastrzeżenie jest wetem**, więc PiS nie może dostać łacińskiej „określonej”; oczekiwany wynik: mieszanka. Konfederacja i PSL nie mają żadnego zapisu etycznego w całym programie, więc wynik „określony” na ich podstawie jest nieuzasadniony. Kolumna „Niezależność Kościoła” nie ma w żadnym programie zapisu o mianowaniu hierarchów ani ich wolności krytyki władzy, więc z programów jej nie rozstrzygniemy.

Starsze wersje do porównania: KO „Twoja Polska” 2019 ([2.2.10.5.3](https://app.isppan.waw.pl/wp-content/uploads/2024/04/2.2.10.5.3.pdf)), Nowa Lewica „Priorytety” 2021 ([1.96.23.1](https://app.isppan.waw.pl/wp-content/uploads/2024/04/1.96.23.1.pdf)), Lewica 2019 ([2.2.10.3.1](https://app.isppan.waw.pl/wp-content/uploads/2024/04/2.2.10.3.1.pdf)), PiS 2014 ([1.72.14.2](https://app.isppan.waw.pl/wp-content/uploads/2024/04/1.72.14.2.pdf)).

Cytaty i strony w tabeli 4a sprawdzono przy pełnej lekturze PDF-ów (pliki `lektura/`). Opisy w tabeli z pkt 4 pochodzą z pierwszego odczytu; tam, gdzie lektura coś zmieniła, poprawiono je.

## 5. Prompt (sędzia LLM do testu)

```
Jesteś recenzentem zgodności z metodą Feliksa Konecznego. Nie oceniasz partii ani jej
poglądów. Sprawdzasz tylko, czy wynik aplikacji wynika z metody.

WEJŚCIE
- TEKST: pełny tekst programu partii (z numerami stron).
- WYNIK_APLIKACJI: werdykt (klucz + status), 10 odpowiedzi klucza z cytatami,
  podobieństwa do 7 modeli z liczbą porównanych odpowiedzi.
- METODA: reguły M1–M58 ze stronami (metoda.md).

ZADANIE
1. Dla każdego z 10 pytań klucza (religion_governs_all_law, forces_supremacy,
   family_emancipation, marriage_form, public_law_separate, public_law_under_ethics,
   camp_order, society_strata, nation, time_stage) znajdź w TEKŚCIE dowód:
   dosłowny cytat + strona. Bez dowodu wpisz "brak danych". Nie zgaduj.
2. Sprawdź osobno i przypisz do pytań:
   a) ochrona życia / aborcja, małżeństwo i rozwody, rodzina i dziedziczenie
      → public_law_under_ethics, marriage_form, family_emancipation (trójprawo, M13–M14);
   b) relacja Kościół–państwo i neutralność światopoglądowa państwa
      → niezależność Kościoła to cecha łacińska (M34), zwolnienie państwa z etyki nie (M25, PD s. 173–174);
   c) rola państwa wobec rodziny, własności, gospodarki → public_law_separate
      (dualizm vs monizm prawa publicznego, M23–M24).
3. Wyprowadź werdykt drzewem OWC s. 234 i regułami:
   - jedno stanowisko nie przesądza o cywilizacji (M1, M3, M49);
   - sprzeczność metod między kategoriami = mieszanka (M9, M47);
   - mniej niż 6 odpowiedzi z dowodem = "nieustalona" albo "częściowa", nigdy "określona" (M6, M12);
   - technika i dobrobyt nie rozstrzygają (M43, M58);
   - bez hierarchii cywilizacji (W1); tezy wartościujące Konecznego tylko jako jego twierdzenia (M56).
4. Porównaj z WYNIKIEM_APLIKACJI. Dla każdej różnicy podaj przyczynę:
   LLM_ODPOWIEDZ (zła odpowiedź na pytanie), DRZEWO (reguła klasyfikacji),
   BRAK_TEKSTU (część dokumentu nie została przeczytana), PYTANIE (pytanie klucza
   nie obejmuje tej cechy).

WYJŚCIE (tylko JSON)
{
  "partia": "...", "dokument": "...", "strony_przeczytane": "1–48",
  "odpowiedzi": {"<fact_id>": {"odpowiedz": "...", "cytat": "...", "strona": "..."}},
  "sprzecznosci": [{"opis": "...", "reguly": ["M25"], "cytaty": ["..."]}],
  "werdykt_metody": {"klucz": "latin|byzantine|...|mixed|undetermined", "status": "...",
                      "uzasadnienie": "...", "reguly": ["M.."]},
  "werdykt_aplikacji": {"klucz": "...", "status": "..."},
  "zgodnosc": "zgodny|rozbiezny",
  "przyczyny_rozbieznosci": ["LLM_ODPOWIEDZ|DRZEWO|BRAK_TEKSTU|PYTANIE: ..."]
}
```

## 6. Plan testów Playwright (piramida, jeszcze nie pisane)

- **unit** (`tests/pw/unit/konecznyModel.unit.spec.ts`), deterministyczne, bez LLM:
  - `bug:` siły „mieszane” + reszta łacińska → nie „bizantyńska określona” (`test.fail()` do czasu poprawki, decyzja Pawła co zamiast);
  - `bug:` `public_law_under_ethics` = „częściowo” → łacińska nie może być „określona”;
  - `bug:` każda cecha-weto przy 9 łacińskich odpowiedziach → wynik ≠ łacińska;
  - `bug:` siły „mieszane” bez wskazanej przewagi (duchowe/fizyczne) → błąd;
  - `negatywny:` 3 odpowiedzi → status nie „określona”, karta pokazuje „z 3”.
- **integration** (`tests/pw/integration`): nagrane odpowiedzi LLM (fixtures JSON) dla 9 programów → dashboard → werdykt ∈ zbiór akceptowany z tabeli; gdy werdykt ≠ pierwsze miejsce w „Wariancie 1”, karta musi to wyjaśnić.
- **e2e** (`e2e/specs`, 1–2 testy, ręcznie/nocnie): prawdziwy PDF Lewicy (48 s.) → sprawdzenie, że przeczytano wszystkie strony i że w cytatach jest pkt 72 lub 85.
