# Pokrycie macierzy v3.0 testami silnika — wyniki (plik generowany)

Generator: `npx tsx scripts/v3/pokrycie-macierzy.ts`. Macierz: `tests/fixtures/v3/macierz/all.json` (131 stwierdzeń, 82 weta). Przypadków: 7148.

| Rodzina | Przypadków |
|---|---|
| profil | 7 |
| komorka | 2751 |
| remis S-06 | 2577 |
| weto | 334 |
| mieszanka | 336 |
| diagram | 492 |
| mało | 56 |
| rys2 | 13 |
| pairwise | 582 |

## Tabela pokrycia: cywilizacja × wyznacznik × weto

Komórka „x/y · w/v”: x z y komórek ma przypadki T, F, P i ?; w z v wet ma przypadki T, F, P i ?.

| Cywilizacja | TP | PP | QX | ET | SD | CZ | US | Razem |
|---|---|---|---|---|---|---|---|---|
| łacińska | 19/19 · 5/5 | 23/23 · 5/5 | 16/16 · 4/4 | 21/21 · 4/4 | 18/18 · 11/11 | 13/13 · 2/2 | 21/21 · 10/10 | 131/131 · 41/41 |
| bizantyńska | 19/19 · 0/0 | 23/23 · 2/2 | 16/16 · 1/1 | 21/21 · 1/1 | 18/18 · 2/2 | 13/13 · 0/0 | 21/21 · 2/2 | 131/131 · 8/8 |
| turańska | 19/19 · 0/0 | 23/23 · 3/3 | 16/16 · 1/1 | 21/21 · 0/0 | 18/18 · 1/1 | 13/13 · 0/0 | 21/21 · 2/2 | 131/131 · 7/7 |
| żydowska | 19/19 · 0/0 | 23/23 · 1/1 | 16/16 · 2/2 | 21/21 · 0/0 | 18/18 · 2/2 | 13/13 · 1/1 | 21/21 · 1/1 | 131/131 · 7/7 |
| bramińska | 19/19 · 0/0 | 23/23 · 2/2 | 16/16 · 2/2 | 21/21 · 0/0 | 18/18 · 2/2 | 13/13 · 1/1 | 21/21 · 3/3 | 131/131 · 10/10 |
| arabska | 19/19 · 0/0 | 23/23 · 0/0 | 16/16 · 1/1 | 21/21 · 0/0 | 18/18 · 1/1 | 13/13 · 0/0 | 21/21 · 1/1 | 131/131 · 3/3 |
| chińska | 19/19 · 0/0 | 23/23 · 1/1 | 16/16 · 2/2 | 21/21 · 0/0 | 18/18 · 1/1 | 13/13 · 0/0 | 21/21 · 2/2 | 131/131 · 6/6 |

Komórek bez pełnego T/F/P/?: **0**. Wet bez pełnego T/F/P/?: **0**.

Pary cywilizacji w mieszankach: 42 z 42 uporządkowanych.

## Analiza mutacyjna macierzy (wszystkie mutanty, w pamięci)

Czas: 331 s. Każdy mutant pada w teście danych (`dane.unit.spec.ts`, porównanie komórka po komórce). Poniżej zabicia **zachowaniem**, czyli innym werdyktem silnika niż wyrocznia ze zmutowanej macierzy:

| Mutanty | Wszystkie | Zabite zachowaniem | Odsetek |
|---|---|---|---|
| wartość komórki (3 na komórkę) | 2751 | 2727 | 99.1% |
| pole weta (2 na komórkę) | 1834 | 1833 | 99.9% |

| Cywilizacja | TP | PP | QX | ET | SD | CZ | US |
|---|---|---|---|---|---|---|---|
| łacińska | 95/95 | 115/115 | 80/80 | 104/105 | 86/90 | 64/65 | 105/105 |
| bizantyńska | 95/95 | 115/115 | 80/80 | 105/105 | 89/90 | 65/65 | 105/105 |
| turańska | 95/95 | 115/115 | 77/80 | 105/105 | 89/90 | 65/65 | 105/105 |
| żydowska | 95/95 | 115/115 | 77/80 | 105/105 | 89/90 | 65/65 | 105/105 |
| bramińska | 95/95 | 114/115 | 77/80 | 105/105 | 87/90 | 65/65 | 105/105 |
| arabska | 95/95 | 115/115 | 80/80 | 105/105 | 89/90 | 65/65 | 105/105 |
| chińska | 95/95 | 115/115 | 79/80 | 105/105 | 89/90 | 65/65 | 105/105 |

Mutanty, które przeżyły testy zachowania (25), dotyczą 7 stwierdzeń. To komórki stwierdzeń, które remis S-06 musi pominąć (QX-13, PP-08, SD-01, SD-02 sterują diagramem) albo które wpływają tylko na liczby zgodności bez przypadku na remisie, oraz jeden mutant równoważny (rodzaj weta SD-17 nie ma znaczenia, bo S-03 łamie je tylko przy F). Wszystkie łapie test danych.

<details><summary>Lista przeżywających mutantów</summary>

- PP-08 × brahmin: T→?
- QX-13 × turanian: T→F
- QX-13 × turanian: T→P
- QX-13 × turanian: T→?
- QX-13 × jewish: T→F
- QX-13 × jewish: T→P
- QX-13 × jewish: T→?
- QX-13 × brahmin: T→F
- QX-13 × brahmin: T→P
- QX-13 × brahmin: T→?
- QX-13 × chinese: T→?
- ET-12 × latin: F→?
- SD-01 × byzantine: F→P
- SD-01 × turanian: F→P
- SD-01 × brahmin: F→P
- SD-01 × brahmin: F→?
- SD-02 × latin: F→T
- SD-02 × latin: F→P
- SD-02 × latin: F→?
- SD-02 × jewish: ?→F
- SD-02 × brahmin: ?→F
- SD-02 × arab: ?→F
- SD-02 × chinese: ?→F
- weto SD-17 × latin: brak→wyklucza→obecnosc→wyklucza
- CZ-13 × latin: T→?

</details>
