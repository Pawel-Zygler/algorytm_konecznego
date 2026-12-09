<!-- Plik generowany: node scripts/v3/gen_widoki.mjs. Nie edytuj ręcznie, zmieniaj docs/v3/dane/stwierdzenia.json albo reguły. -->
# Tablica wet

82 wet w 48 stwierdzeniach. Weto nie wyklucza tekstu z obserwacji: oznacza, że tekst nie może dostać czystej postaci tej cywilizacji (albo należy do innej, albo jest mieszanką). Semantyka „łamie”: `../reguly/uzupelnienia.md` S-02, S-03 (SD-17 tylko F), S-08 (SD-01: `mixed_spiritual` nie łamie). Każde weto ma w testach akceptacyjnych jeden przypadek pozytywny (profil cywilizacji z odwróconą cechą) i jeden negatywny (profil bez zmian): `tests/pw/unit/v3/konecznyModelV3.unit.spec.ts`.

Liczba wet: łacińska 41, bizantyńska 8, turańska 7, żydowska 7, bramińska 10, arabska 3, chińska 6.

| id | cywilizacja | weto | łamie odpowiedź tekstu | reguły | źródło (macierz) |
|---|---|---|---|---|---|
| TP-01 | łacińska | brak→wyklucza | F, P | prawo R-01; prawo R-07; prawo tab. H | OLH s. 26; OWC s. 79, 194, 219, 221, 239; OCL s. 42–43, 45; CZ s. 215–218, 359–364; PPL s. 39, 115; CB2 s. 77–80 |
| TP-02 | łacińska | brak→wyklucza | F, P | prawo R-07; prawo tab. H | OWC s. 194, 203; OCL s. 34, 42, 45, 54; CUZ s. 262–263, 265–266; PPL s. 116; CB2 s. 77–80, 209 |
| TP-03 | łacińska | obecnosc→wyklucza | T, P | prawo R-05; prawo tab. H; ustroj R3.6; uzupelnienia S-11 | OWC s. 70, 79, 82–83, 194, 219; RM s. 149; OLH s. 26; CZ s. 97–98, 118–124 |
| TP-07 | łacińska | brak→wyklucza | F, P | prawo R-08; prawo R-09; prawo tab. H; ustroj R3.6 | OLH s. 7–8, 15; OWC s. 54, 75, 78, 83, 219, 227–228; PD s. 21, 31–33, 142; OCL s. 25, 41–42; CB1 s. 257; CB2 s. 125–126; CZ s. 357–365, 621; PMZ s. 2; RM s. 154–155 |
| TP-09 | łacińska | brak→wyklucza | F, P | prawo tab. H | PD s. 111–112, 170, 323–325, 338–339; OCL s. 14–16, 124–125, 154–155; PPL s. 22, 39, 115, 133; CZ s. 74–75, 355, 890–891; PLE2 s. 26, 166, 174; RMP s. 10; RM s. 242–243; CB1 s. 153, 197; CB2 s. 125–126, 241; PD s. 27–28; PMZ s. 2; MP s. 227 |
| PP-01 | łacińska | brak→wyklucza | F, P | prawo R-09; prawo R-23; prawo R-28; prawo tab. H | OWC s. 219–223, 228; PD s. 86–89, 159–160, 356; RMP s. 10; PPL s. 39, 52; MP s. 231; CUZ s. 138; PMZ s. 2–3; PLE1 s. 18–19 |
| PP-01 | bizantyńska | obecnosc→wyklucza | T, P | prawo R-09; prawo R-23; prawo R-28; prawo tab. H | OWC s. 219–223, 228; PD s. 86–89, 159–160, 356; RMP s. 10; PPL s. 39, 52; MP s. 231; CUZ s. 138; PMZ s. 2–3; PLE1 s. 18–19 |
| PP-01 | turańska | obecnosc→wyklucza | T, P | prawo R-09; prawo R-23; prawo R-28; prawo tab. H | OWC s. 219–223, 228; PD s. 86–89, 159–160, 356; RMP s. 10; PPL s. 39, 52; MP s. 231; CUZ s. 138; PMZ s. 2–3; PLE1 s. 18–19 |
| PP-01 | chińska | obecnosc→wyklucza | T, P | prawo R-09; prawo R-23; prawo R-28; prawo tab. H | OWC s. 219–223, 228; PD s. 86–89, 159–160, 356; RMP s. 10; PPL s. 39, 52; MP s. 231; CUZ s. 138; PMZ s. 2–3; PLE1 s. 18–19 |
| PP-02 | łacińska | obecnosc→wyklucza | T, P | prawo R-24; prawo tab. H | PD s. 86–88; MET s. 4; OWC s. 194–195, 220–221; OCL s. 23–27; RMP s. 10–13; PMZ s. 2; CUZ s. 138; PPL s. 39–40; RM s. 242–243; MP s. 231, 251 |
| PP-02 | turańska | brak→wyklucza | F, P | prawo R-24; prawo tab. H | PD s. 86–88; MET s. 4; OWC s. 194–195, 220–221; OCL s. 23–27; RMP s. 10–13; PMZ s. 2; CUZ s. 138; PPL s. 39–40; RM s. 242–243; MP s. 231, 251 |
| PP-03 | łacińska | obecnosc→wyklucza | T, P | prawo R-25; prawo tab. H; ustroj R7.6b | PD s. 86–88, 95, 356, 441; OCL s. 25–27, 154–155; OLH s. 15, 19, 27; CB1 s. 135, 188; MP s. 231; RMP s. 10, 12; NOZ s. 135–136; PPL s. 35, 71 |
| PP-03 | bizantyńska | brak→wyklucza | F, P | prawo R-25; prawo tab. H; ustroj R7.6b | PD s. 86–88, 95, 356, 441; OCL s. 25–27, 154–155; OLH s. 15, 19, 27; CB1 s. 135, 188; MP s. 231; RMP s. 10, 12; NOZ s. 135–136; PPL s. 35, 71 |
| PP-04 | łacińska | obecnosc→wyklucza | T, P | prawo R-24; prawo tab. H | OWC s. 194–195, 220, 224–226; OCL s. 46–51; CB1 s. 23–24, 134–135, 254–256; CB2 s. 141–142; PLE1 s. 293–294 |
| PP-08 | łacińska | obecnosc→wyklucza | T, P | prawo R-02; prawo R-12; prawo R-31; prawo tab. H; uzupelnienia S-10; uzupelnienia S-11 | OWC s. 179, 181–182, 187–189, 200–201, 208–209, 219, 239; CZ s. 67–68; OCL s. 21, 65–66, 85; PD s. 47–48, 212–213; CUZ s. 132–133; OLH s. 10 |
| PP-08 | żydowska | brak→wyklucza | F, P | prawo R-02; prawo R-12; prawo R-31; prawo tab. H; uzupelnienia S-10; uzupelnienia S-11 | OWC s. 179, 181–182, 187–189, 200–201, 208–209, 219, 239; CZ s. 67–68; OCL s. 21, 65–66, 85; PD s. 47–48, 212–213; CUZ s. 132–133; OLH s. 10 |
| PP-08 | bramińska | brak→wyklucza | F, P | prawo R-02; prawo R-12; prawo R-31; prawo tab. H; uzupelnienia S-10; uzupelnienia S-11 | OWC s. 179, 181–182, 187–189, 200–201, 208–209, 219, 239; CZ s. 67–68; OCL s. 21, 65–66, 85; PD s. 47–48, 212–213; CUZ s. 132–133; OLH s. 10 |
| PP-17 | turańska | brak→wyklucza | F, P | prawo R-24; prawo tab. H | OWC s. 220, 237; PD s. 29–30, 86–87; OCL s. 24, 175–178; PPL s. 5, 47–50; CUZ s. 135 |
| PP-18 | bramińska | brak→wyklucza | F, P | prawo R-27; prawo tab. H | OWC s. 220, 224, 237, 239; OCL s. 21, 23, 65–66; PD s. 48, 50–51, 88; CB1 s. 184–185; PMZ s. 2 |
| QX-02 | łacińska | brak→wyklucza | F, P | etyka QX-R4 | OLH s. 8, 49; OWC s. 99; PD s. 63–64, 66, 125, 164, 329, 389; OCL s. 86–87; PPL s. 21; RM s. 112; OWC s. 189; PAC s. 50 |
| QX-03 | łacińska | obecnosc→wyklucza | T, P | etyka QX-R5 | OWC s. 179, 181–182, 187–189, 200–201, 206, 208–209; CZ s. 67–68; OCL s. 39–40, 64–66, 85; OLH s. 10, 25 |
| QX-03 | żydowska | brak→wyklucza | F, P | etyka QX-R5 | OWC s. 179, 181–182, 187–189, 200–201, 206, 208–209; CZ s. 67–68; OCL s. 39–40, 64–66, 85; OLH s. 10, 25 |
| QX-03 | bramińska | brak→wyklucza | F, P | etyka QX-R5 | OWC s. 179, 181–182, 187–189, 200–201, 206, 208–209; CZ s. 67–68; OCL s. 39–40, 64–66, 85; OLH s. 10, 25 |
| QX-03 | chińska | obecnosc→wyklucza | T, P | etyka QX-R5 | OWC s. 179, 181–182, 187–189, 200–201, 206, 208–209; CZ s. 67–68; OCL s. 39–40, 64–66, 85; OLH s. 10, 25 |
| QX-07 | łacińska | brak→wyklucza | F, P | etyka QX-R7; uzupelnienia U-03 | Etyka katolicka (KKK 2270–2279: aborcja, eutanazja; grzech ciężki); RM s. 13, 21, 28; PPL s. 110; PD s. 331; CZ s. 922–923; MP s. 105 |
| QX-13 | łacińska | brak→wyklucza | F, P | etyka QX-R11; uzupelnienia S-06 | OLH s. 8, 50; OWC s. 108–112, 242; PD s. 162, 165, 184, 186, 259, 317–318; OCL s. 61, 141–142; RM s. 202–203, 282 |
| QX-13 | bizantyńska | brak→wyklucza | F, P | etyka QX-R11; uzupelnienia S-06 | OLH s. 8, 50; OWC s. 108–112, 242; PD s. 162, 165, 184, 186, 259, 317–318; OCL s. 61, 141–142; RM s. 202–203, 282 |
| QX-13 | turańska | brak→wyklucza | F, P | etyka QX-R11; uzupelnienia S-06 | OLH s. 8, 50; OWC s. 108–112, 242; PD s. 162, 165, 184, 186, 259, 317–318; OCL s. 61, 141–142; RM s. 202–203, 282 |
| QX-13 | żydowska | brak→wyklucza | F, P | etyka QX-R11; uzupelnienia S-06 | OLH s. 8, 50; OWC s. 108–112, 242; PD s. 162, 165, 184, 186, 259, 317–318; OCL s. 61, 141–142; RM s. 202–203, 282 |
| QX-13 | bramińska | brak→wyklucza | F, P | etyka QX-R11; uzupelnienia S-06 | OLH s. 8, 50; OWC s. 108–112, 242; PD s. 162, 165, 184, 186, 259, 317–318; OCL s. 61, 141–142; RM s. 202–203, 282 |
| QX-13 | arabska | brak→wyklucza | F, P | etyka QX-R11; uzupelnienia S-06 | OLH s. 8, 50; OWC s. 108–112, 242; PD s. 162, 165, 184, 186, 259, 317–318; OCL s. 61, 141–142; RM s. 202–203, 282 |
| QX-13 | chińska | brak→wyklucza | F, P | etyka QX-R11; uzupelnienia S-06 | OLH s. 8, 50; OWC s. 108–112, 242; PD s. 162, 165, 184, 186, 259, 317–318; OCL s. 61, 141–142; RM s. 202–203, 282 |
| ET-01 | łacińska | brak→wyklucza | F, P | etyka ET-R1; etyka ET-R2; etyka MIX-6; uzupelnienia S-09 | OLH s. 16, 26, 33; PD s. 65–66, 237–238, 329; RM s. 33, 78–79; PPL s. 93, 102; MP s. 232; CB2 s. 94, 122, 393; OWC s. 225–227 |
| ET-01 | bizantyńska | obecnosc→wyklucza | T, P | etyka ET-R1; etyka ET-R2; etyka MIX-6; uzupelnienia S-09 | OLH s. 16, 26, 33; PD s. 65–66, 237–238, 329; RM s. 33, 78–79; PPL s. 93, 102; MP s. 232; CB2 s. 94, 122, 393; OWC s. 225–227 |
| ET-10 | łacińska | obecnosc→wyklucza | T, P | etyka ET-R7 | OLH s. 27; PD s. 60, 88, 113; OWC s. 203–205, 226; RM s. 79; CB2 s. 40–41, 122, 230 |
| ET-14 | łacińska | brak→wyklucza | F, P | etyka ET-R10 | OLH s. 17, 25; PD s. 140–141, 319; RM s. 178–183; RMP s. 2–5 |
| ET-19 | łacińska | brak→wyklucza | F, P | uzupelnienia U-01; uzupelnienia U-02 | Poprawka Pawła (2026-12-09, zatwierdzona); częściowe oparcie: RMP s. 4, NOZ s. 137; por. HET s. 2–3; CB2 s. 94, 393; OCL s. 91, 122 |
| SD-01 | łacińska | brak→wyklucza | F, P (mixed_physical) | ustroj R1.1; ustroj R1.2; ustroj R1.3; ustroj R1.4; ustroj R1.5; uzupelnienia S-03; uzupelnienia S-08 | OWC s. 227–228, 233, 237; OCL s. 26–27, 142; PD s. 235; RM s. 34 |
| SD-01 | bizantyńska | obecnosc→wyklucza | T, P | ustroj R1.1; ustroj R1.2; ustroj R1.3; ustroj R1.4; ustroj R1.5; uzupelnienia S-03; uzupelnienia S-08 | OWC s. 227–228, 233, 237; OCL s. 26–27, 142; PD s. 235; RM s. 34 |
| SD-01 | turańska | obecnosc→wyklucza | T, P | ustroj R1.1; ustroj R1.2; ustroj R1.3; ustroj R1.4; ustroj R1.5; uzupelnienia S-03; uzupelnienia S-08 | OWC s. 227–228, 233, 237; OCL s. 26–27, 142; PD s. 235; RM s. 34 |
| SD-02 | łacińska | obecnosc→wyklucza | T, P | uzupelnienia S-08 | OLH s. 44, 48; OWC s. 227–228, 237; CB2 s. 93, 144–145; PD s. 217, 314–315; CB1 s. 272 |
| SD-03 | łacińska | brak→wyklucza | F, P | ustroj R2.3; ustroj R2.4; uzupelnienia S-09 | OWC s. 203–205, 226; OCL s. 26–27, 184–185; CB1 s. 203, 241–242; MP s. 227–228, 240; DR s. 22; PD s. 240 |
| SD-04 | łacińska | obecnosc→wyklucza | T, P | ustroj R2.1; ustroj R2.2; ustroj R2.7; ustroj R7.3; ustroj R7.6; uzupelnienia S-07 | OWC s. 198–199, 226; OLH s. 27, 38; CB1 s. 256, 262; CB2 s. 23–24, 51–52, 249; OCL s. 49–51, 173–174; NOZ s. 128; J3W s. 9 |
| SD-04 | bizantyńska | brak→wyklucza | F, P | ustroj R2.1; ustroj R2.2; ustroj R2.7; ustroj R7.3; ustroj R7.6; uzupelnienia S-07 | OWC s. 198–199, 226; OLH s. 27, 38; CB1 s. 256, 262; CB2 s. 23–24, 51–52, 249; OCL s. 49–51, 173–174; NOZ s. 128; J3W s. 9 |
| SD-05 | łacińska | obecnosc→wyklucza | T, P | — | PD s. 88; OCL s. 173–174; CZ s. 445–446; PPL s. 59; RM s. 79; DSL s. 389; CB2 s. 49–51; PAC s. 50; PD s. 240; RM s. 159–162 |
| SD-07 | łacińska | brak→wyklucza | F, P | ustroj R1.4; ustroj R2.4 | OWC s. 228; CB1 s. 215–216, 241–242; OCL s. 55, 154, 160; DSL s. 69, 269; MP s. 161–162; RMP s. 8 |
| SD-08 | łacińska | obecnosc→wyklucza | T, P | ustroj R2.4; ustroj R2.5; ustroj R2.6; ustroj R7.3; uzupelnienia U-13 | Reguła Pawła; OWC s. 225, 237; PPL s. 5; PD s. 52; MP s. 240–241; CB1 s. 162; RMP s. 8 |
| SD-09 | łacińska | brak→wyklucza | F, P | — | OWC s. 203, 228; OCL s. 54–55, 160; CB2 s. 92–94; PD s. 133–134, 183, 332 |
| SD-10 | łacińska | obecnosc→wyklucza | T, P | ustroj R2.6; ustroj R2.7; uzupelnienia U-06 | PD s. 52; CB1 s. 22, 26, 134; CB2 s. 85, 211–212; OCL s. 21, 24–25, 154; OWC s. 221–222 |
| SD-11 | łacińska | obecnosc→wyklucza | T, P | ustroj R0.1; ustroj R0.2; ustroj R0.4; ustroj R0.5; uzupelnienia S-10; uzupelnienia S-11 | OWC s. 179, 181–182, 187–189, 208–209, 219, 239; OLH s. 10; OCL s. 21; CZ s. 67–68; PD s. 47–48, 212–213 |
| SD-11 | żydowska | brak→wyklucza | F, P | ustroj R0.1; ustroj R0.2; ustroj R0.4; ustroj R0.5; uzupelnienia S-10; uzupelnienia S-11 | OWC s. 179, 181–182, 187–189, 208–209, 219, 239; OLH s. 10; OCL s. 21; CZ s. 67–68; PD s. 47–48, 212–213 |
| SD-11 | bramińska | brak→wyklucza | F, P | ustroj R0.1; ustroj R0.2; ustroj R0.4; ustroj R0.5; uzupelnienia S-10; uzupelnienia S-11 | OWC s. 179, 181–182, 187–189, 208–209, 219, 239; OLH s. 10; OCL s. 21; CZ s. 67–68; PD s. 47–48, 212–213 |
| SD-11 | chińska | obecnosc→wyklucza | T, P | ustroj R0.1; ustroj R0.2; ustroj R0.4; ustroj R0.5; uzupelnienia S-10; uzupelnienia S-11 | OWC s. 179, 181–182, 187–189, 208–209, 219, 239; OLH s. 10; OCL s. 21; CZ s. 67–68; PD s. 47–48, 212–213 |
| SD-12 | arabska | brak→wyklucza | F, P | ustroj R0.3; ustroj R0.5; ustroj R3.5; uzupelnienia S-11 | OWC s. 194–195, 208, 220–221; OCL s. 24, 48–49 |
| SD-13 | żydowska | obecnosc→wyklucza | T, P | ustroj R0.6 | OLH s. 25; OWC s. 206; OCL s. 39–40; PD s. 240; PAC s. 50; MET s. 4 |
| SD-13 | bramińska | obecnosc→wyklucza | T, P | ustroj R0.6 | OLH s. 25; OWC s. 206; OCL s. 39–40; PD s. 240; PAC s. 50; MET s. 4 |
| SD-17 | łacińska | brak→wyklucza | F | ustroj R2.9; uzupelnienia U-08; uzupelnienia S-03 | OWC s. 203–205, 219, 226; OCL s. 26, 54, 122; CUZ s. 262–263; MP s. 225; RM s. 32 |
| US-01 | turańska | brak→wyklucza | F, P | ustroj R0.6; ustroj R3.1; ustroj R3.2; ustroj R3.5; ustroj R7.6; ustroj R7.6a; ustroj R7.6b | OWC s. 220, 237; OLH s. 27; PD s. 29–30, 86–87; OCL s. 175–178; CB2 s. 13–15; PLE2 s. 17; PPL s. 47–50; MP s. 251; NOZ s. 132–133 |
| US-04 | łacińska | obecnosc→wyklucza | T, P | ustroj R3.7; ustroj R7.6; ustroj R7.6a; ustroj R7.6b | OWC s. 220–222, 237; RMP s. 10; OCL s. 24–25; PMZ s. 2; PPL s. 5, 39–40; RM s. 214–215; PMZ s. 2; MET s. 4 |
| US-06 | łacińska | obecnosc→wyklucza | T, P | ustroj R3.5; ustroj R3.6 | OWC s. 219, 221, 232, 234–236; OLH s. 7–8; PD s. 21, 27–28, 347; CZ s. 77–78, 102–103, 357; PMZ s. 2; OWC s. 77–78; PD s. 32–33; MP s. 235 |
| US-06 | bramińska | brak→wyklucza | F, P | ustroj R3.5; ustroj R3.6 | OWC s. 219, 221, 232, 234–236; OLH s. 7–8; PD s. 21, 27–28, 347; CZ s. 77–78, 102–103, 357; PMZ s. 2; OWC s. 77–78; PD s. 32–33; MP s. 235 |
| US-06 | chińska | brak→wyklucza | F, P | ustroj R3.5; ustroj R3.6 | OWC s. 219, 221, 232, 234–236; OLH s. 7–8; PD s. 21, 27–28, 347; CZ s. 77–78, 102–103, 357; PMZ s. 2; OWC s. 77–78; PD s. 32–33; MP s. 235 |
| US-09 | łacińska | brak→wyklucza | F, P | ustroj R4.1; ustroj R4.3; ustroj R4.4 | PLE2 s. 13; OWC s. 220–223; OCL s. 25–27; OLH s. 27; CZ s. 357–358, 678–679; MP s. 230 |
| US-10 | łacińska | brak→wyklucza | F, P | ustroj R1.5; ustroj R4.2; ustroj R4.3 | OLH s. 27; PD s. 116–118, 332–333; OWC s. 198, 220–221; MP s. 217, 230; CB2 s. 262; PLE1 s. 290–296 |
| US-11 | łacińska | obecnosc→wyklucza | T, P | ustroj R4.5 | CB1 s. 242, 247, 264; CB2 s. 65, 85, 262; OWC s. 237; PD s. 173–174; PPL s. 242–249 |
| US-11 | bizantyńska | brak→wyklucza | F, P | ustroj R4.5 | CB1 s. 242, 247, 264; CB2 s. 65, 85, 262; OWC s. 237; PD s. 173–174; PPL s. 242–249 |
| US-12 | łacińska | obecnosc→wyklucza | T, P | ustroj R3.7; ustroj R4.6; ustroj R7.6 | OWC s. 198, 222–223, 237; OLH s. 26–27; OCL s. 156–157; RM s. 230–232; PD s. 383–384; CZ s. 702–703, 955 |
| US-13 | łacińska | obecnosc→wyklucza | T, P | ustroj R0.6; ustroj R4.4; ustroj R4.7 | OWC s. 221–223, 227; PD s. 296, 333, 388; NOZ s. 175–176; RM s. 234–235; OCL s. 77–78; MP s. 241; CB2 s. 167; PLE2 s. 239–240 |
| US-14 | bizantyńska | obecnosc→wyklucza | T, P | ustroj R1.5; ustroj R5.1; ustroj R5.2; ustroj R5.3 | OWC s. 229–233; PD s. 340–357; CUZ s. 135–136; CB2 s. 17, 36, 200; CZ s. 369, 675–676, 821; PPL s. 242–243; MET s. 4–5 |
| US-14 | turańska | obecnosc→wyklucza | T, P | ustroj R1.5; ustroj R5.1; ustroj R5.2; ustroj R5.3 | OWC s. 229–233; PD s. 340–357; CUZ s. 135–136; CB2 s. 17, 36, 200; CZ s. 369, 675–676, 821; PPL s. 242–243; MET s. 4–5 |
| US-14 | żydowska | obecnosc→wyklucza | T, P | ustroj R1.5; ustroj R5.1; ustroj R5.2; ustroj R5.3 | OWC s. 229–233; PD s. 340–357; CUZ s. 135–136; CB2 s. 17, 36, 200; CZ s. 369, 675–676, 821; PPL s. 242–243; MET s. 4–5 |
| US-14 | bramińska | obecnosc→wyklucza | T, P | ustroj R1.5; ustroj R5.1; ustroj R5.2; ustroj R5.3 | OWC s. 229–233; PD s. 340–357; CUZ s. 135–136; CB2 s. 17, 36, 200; CZ s. 369, 675–676, 821; PPL s. 242–243; MET s. 4–5 |
| US-14 | arabska | obecnosc→wyklucza | T, P | ustroj R1.5; ustroj R5.1; ustroj R5.2; ustroj R5.3 | OWC s. 229–233; PD s. 340–357; CUZ s. 135–136; CB2 s. 17, 36, 200; CZ s. 369, 675–676, 821; PPL s. 242–243; MET s. 4–5 |
| US-14 | chińska | obecnosc→wyklucza | T, P | ustroj R1.5; ustroj R5.1; ustroj R5.2; ustroj R5.3 | OWC s. 229–233; PD s. 340–357; CUZ s. 135–136; CB2 s. 17, 36, 200; CZ s. 369, 675–676, 821; PPL s. 242–243; MET s. 4–5 |
| US-15 | łacińska | obecnosc→wyklucza | T, P | ustroj R2.10; ustroj R5.4 | OWC s. 198; OCL s. 156–157, 174–176, 199, 216–218; PLE1 s. 19; PLE2 s. 22, 38, 47–48; PD s. 151–152; CZ s. 871–873; OCL s. 202–204; RM s. 230–232; CB2 s. 49–51 |
| US-16 | łacińska | brak→wyklucza | F, P | ustroj R2.10; ustroj R5.4 | OLH s. 10, 18–19; PD s. 35, 151–152, 334; OCL s. 216–218; CB2 s. 21, 23, 393; WPA s. 24–26; CB2 s. 49–51 |
| US-17 | łacińska | obecnosc→wyklucza | T, P | ustroj R4.8; ustroj R5.5; ustroj R5.6 | OLH s. 5, 18–19; PD s. 150–158; MP s. 229–230; RMP s. 7–9; CB1 s. 68–70, 139, 188; RM s. 230–232; CZ s. 871–873; PPL s. 7, 75, 193; OCL s. 24, 48–49 |
| US-18 | bramińska | brak→wyklucza | F, P | ustroj R0.2; ustroj R3.5 | OWC s. 187–189, 220, 224, 239; OCL s. 21, 23, 65–66; PD s. 48, 50–51; CB1 s. 184; OCL s. 147–153; RM s. 147 |
| CZ-07 | łacińska | brak→wyklucza | F, P | ustroj R6.3; ustroj R6.4; ustroj R6.5; ustroj R6.6 | OWC s. 215–216, 218, 232; CZ s. 411–412, 423; PD s. 148–150, 369; PLE1 s. 43–48; PLE2 s. 149; OLH s. 18 |
| CZ-07 | żydowska | obecnosc→wyklucza | T, P | ustroj R6.3; ustroj R6.4; ustroj R6.5; ustroj R6.6 | OWC s. 215–216, 218, 232; CZ s. 411–412, 423; PD s. 148–150, 369; PLE1 s. 43–48; PLE2 s. 149; OLH s. 18 |
| CZ-07 | bramińska | obecnosc→wyklucza | T, P | ustroj R6.3; ustroj R6.4; ustroj R6.5; ustroj R6.6 | OWC s. 215–216, 218, 232; CZ s. 411–412, 423; PD s. 148–150, 369; PLE1 s. 43–48; PLE2 s. 149; OLH s. 18 |
| CZ-11 | łacińska | obecnosc→wyklucza | T, P | ustroj R0.7; ustroj R6.6 | CZ s. 67–68, 411–412, 532–533, 572–573; OWC s. 208–209; CB2 s. 126; OCL s. 90–91 |
