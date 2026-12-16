# Kontrakt klasyfikatora v3

Ten plik mówi, jak ma wyglądać interfejs kodu v3, żeby testy akceptacyjne (`tests/pw/**/v3/*.spec.ts`) mogły go sprawdzić. Logika metody jest w `reguly/`, `diagram/` i `dane/`. Kontrakt jej nie zmienia, tylko nazywa wejście i wyjście. Nazwy plików i pól są propozycją z planu migracji (`PLAN-MIGRACJI.md`); kto zmieni kontrakt, zmienia też testy w tym samym PR.

## 1. Moduł

`extension/services/konecznyModelV3.js`, w tym samym układzie UMD co `konecznyModel.js` (content script → `globalThis.KonecznyModelV3`, Node → `module.exports`). Dane z `shared/koneczny_model_v3.json`, generowanego z `docs/v3/dane/stwierdzenia.json` skryptem z kontrolą `--check` (wzór: `scripts/sync_koneczny_model.py`). Backend: `backend/koneczny_model_v3.py` z identycznymi wynikami (test zgodności na wspólnych przypadkach, jak dziś `tests/fixtures/koneczny_model_cases.json`).

## 2. Wejście

```js
KonecznyModelV3.classify(answers)
// answers: { [id stwierdzenia]: 'T' | 'F' | 'P' | '?' }
// brakujący klucz = '?'; nieznany klucz albo inna wartość = wyjątek
```

Odpowiedzi to odpowiedzi tekstu, nie wartości macierzy (semantyka: `reguly/uzupelnienia.md`, część B). Cytaty i strony niesie etap LLM. Klasyfikator dostaje już odpowiedzi po weryfikacji cytatów (S-01).

## 3. Wyjście

```js
{
  version: '3.x.y',                 // wersja danych v3
  key: 'latin' | 'byzantine' | 'turanian' | 'jewish' | 'brahmin' | 'arab' | 'chinese'
     | 'mixed' | 'undetermined',
  status: 'determined' | 'partial' | 'mixed' | 'undetermined',
  candidate: 'latin' | … | null,    // kandydat z rys. 1 przed sprawdzeniem wet
  dominant: 'latin' | … | null,     // przy key = 'mixed': przewaga z rys. 2, inaczej null
  forces: 'spiritual' | 'physical' | 'mixed_spiritual' | 'mixed_physical' | null,
  broken_vetoes: [ { id: 'QX-07', civ: 'latin', kind: 'brak→wyklucza', answer: 'P' } ],
  unchecked_vetoes: [ { id: 'ET-19', civ: 'latin' } ],   // weta kandydata z odpowiedzią '?'
  vetoes_by_civ: { latin: [ { id, kind, answer } ], byzantine: [], … },  // złamane weta każdej z 7 cywilizacji
  foreign: [ 'byzantine' ],         // obce składniki mieszanki (S-07)
  path: [ { node: 'Q2', ids: ['SD-11', 'PP-08'], answer: 'F', source: 'OWC s. 208, 219, 234' } ],
  answered: 12,                     // liczba odpowiedzi innych niż '?'
  // pola dodatkowe (silnik v3, 2026-12-09):
  dominance_step: { step: 1, label: '…' } | null,  // który krok rys. 2 rozstrzygnął przewagę (0 = remis, zostaje kandydat)
  mixture_reason: 'quincunx' | 'turanian_background' | 'no_monism' | null,  // mieszanka wskazana już na rys. 1
  notes: [ '…' ]                    // adnotacje (S-05, S-06, S-08)
}
```

Implementacja: `extension/services/konecznyModelV3.js`. Etap LLM (131 pytań w 7 porcjach po wyznaczniku, weryfikacja cytatów S-01, dopytanie o SD-02 przy S-08): `extension/services/llmV3.js`, wywoływany z `extension/background.js`. Wynik analizy niesie `result.v3 = { result, answers, mode, shown, downgraded, comparison }` albo `{ error, mode, shown: false }`. Odpowiedzi z PDF nie da się sprawdzić z tekstem w przeglądarce, więc mają `zweryfikowany: false`.

Błąd: `classify({'SD-01': 'P', 'SD-02': '?'})` rzuca wyjątek z kodem `brak_przewagi_sil` (S-08).

## 4. Niezmienniki sprawdzane przez testy

1. `key = 'mixed'` ⇔ `status = 'mixed'`; wtedy `broken_vetoes` jest niepuste albo mieszankę wskazał już rysunek 1 (QX-13 = F, obóz przy monizmie publicznym, brak monizmu), a `dominant` wskazuje cywilizację.
2. `status = 'determined'` ⇒ `broken_vetoes` i `unchecked_vetoes` puste oraz `answered ≥ 6` (S-04, S-05).
3. Każdy element `broken_vetoes` jest wetem kandydata z `docs/v3/dane/stwierdzenia.json` i odpowiedź go łamie według S-02/S-03.
4. Profil cywilizacji z macierzy (jej kolumna jako odpowiedzi tekstu) daje tę cywilizację: `key = civ`, `broken_vetoes` puste.
5. Profil cywilizacji z jednym odwróconym wetem (brak→wyklucza: F, obecnosc→wyklucza: T) daje `key ≠ civ`, a to weto jest w `vetoes_by_civ[civ]`. Profil bez zmian nie ma tego weta w `vetoes_by_civ[civ]`.
6. `forces` nigdy nie jest gołym `mixed`.

## 5. Przełącznik v2/v3

`extension/services/modelSwitch.js` (UMD):

```js
ModelSwitch.resolveVersion(config)   // 'v2' | 'v3' (domyślnie od 2026-12-09, decyzja Pawła) | 'both'; config.modelVersion z chrome.storage
ModelSwitch.compare(v2Result, v3Result)
// → { same: boolean, v2: { key, status }, v3: { key, status }, diffs: [ { field, v2, v3 } ] }
```

Popup: pole `<select id="modelVersion">` z opcjami `v2`, `v3` (domyślnie), `both`, zapisywane w `chrome.storage` jako `modelVersion`.

Backend: pole `model_version` w `POST /api/analyze` i zmienna środowiskowa `KONECZNY_MODEL_VERSION`, te same wartości. Tryb `both` liczy obie wersje, pokazuje v2, a wynik v3 zapisuje w `result.v3` do porównania. Szczegóły: `PLAN-MIGRACJI.md`, część 4.

## 6. Interfejs (dashboard)

Od wersji 3.0 (2026-12-16, wariant A) dashboard w trybie v3 rysuje `extension/services/resultViewV3.js` (UMD), `ResultViewV3.render(container, result, statements, answers?, opts?)`: sekcja „Cywilizacja” z v2 zostaje nad nim, reszta v2 i karta `ResultCardV3` są schowane. Elementy: `[data-v3-view]`, ścieżka `.kv3-node[data-node][data-step][data-visited]` z koralikami `.kv3-bead[data-id][data-answer]`, szuflady `[data-drawer="T|P|F|?"]`, liczniki `[data-count]`, szczegóły `.kv3-det[data-detail]` ze znacznikiem `.v3-rule-origin`. Z `result` widok czyta tylko `path` (węzły rys. 1) i `dominance_step` (krok rys. 2); werdyktu nie pokazuje. Poniżej opis karty z 2026-12-09, która działa dalej jako moduł, ale nie jest już wyświetlana.

Renderer: `extension/services/resultCardV3.js` (UMD), `ResultCardV3.render(container, result, statements, answers?, opts?)`, gdzie `answers` to odpowiedzi tekstu z cytatami w formacie `tests/fixtures/v3/partie.json` → `odpowiedzi` (bez nich karta pokazuje „brak danych”), a `opts.assetUrl(file)` podaje adres plików diagramu (domyślnie `chrome.runtime.getURL('assets/…')`). Sekcje: `[data-section]` 1B (werdykt, macierz wet `.v3-matrix-cell[data-civ][data-group][data-state]`, przycisk `.v3-diagram-btn` otwiera `.v3-diagram-modal` z dwoma rysunkami UML z `extension/assets/diagram-przeplywu-rys{1,2}.svg`), 4C (`.v3-kq-current[data-id]`, `.v3-kq-prev/next/dot`), 3B (`.v3-quincunx[data-commensurate]`, `.v3-area[data-area][data-method][data-cultivation]`), 2B (`.v3-pillar`, `.v3-tp-coherence[data-coherence]`, `.v3-tp-q`), 5B (131 × `.v3-cell[data-id][data-answer]`, klik → `.v3-cell-detail-body`). Treść stwierdzeń we wtyczce: `extension/services/stwierdzeniaV3.js` (generowany, `scripts/v3/gen_stwierdzenia_ext.mjs --check`). Wcześniej: `ResultCardV3.render(container, result, statements)`, gdzie `statements` to tablica `stwierdzenia` z danych v3 (do cytatów źródeł przy wetach). Wynik v3 w panelu: element `[data-v3-result]` z atrybutami `data-key` i `data-status`; przy mieszance lista `.v3-veto` z atrybutami `data-id` i `data-civ` (po jednym na złamane weto, z cytatem z tekstu i źródłem z macierzy) oraz `[data-v3-dominant]`. Wynik oparty na regule spoza Konecznego (ET-19, QX-07 w części o aborcji, SD-08) ma znacznik `.v3-rule-origin` z tekstem „poprawka Pawła”, „etyka katolicka” albo „reguła Pawła”.

Werdykt w wariancie 1B (wybór Pawła z 2026-12-09) to macierz cywilizacje × weta zbudowana z `vetoes_by_civ`, pogrupowana po wyznaczniku; komórka kandydata pokazuje złamane weta z `broken_vetoes`, a niesprawdzone z `unchecked_vetoes`. Pozostałe sekcje: `PLAN-MIGRACJI.md`, część 2.4.
