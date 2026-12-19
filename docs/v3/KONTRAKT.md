# Kontrakt klasyfikatora v3

Ten plik mówi, jak ma wyglądać interfejs kodu v3, żeby testy akceptacyjne (`tests/pw/**/v3/*.spec.ts`) mogły go sprawdzić. Logika metody jest w `reguly/`, `diagram/` i `dane/`. Kontrakt jej nie zmienia, tylko nazywa wejście i wyjście. Nazwy plików i pól są propozycją z planu migracji (`PLAN-MIGRACJI.md`); kto zmieni kontrakt, zmienia też testy w tym samym PR.

## 1. Moduł

`extension/services/konecznyModelV3.js`, moduł UMD (content script / service worker → `globalThis.KonecznyModelV3`, Node → `module.exports`). Dane: `extension/services/stwierdzeniaV3.js`, generowany z `docs/v3/dane/stwierdzenia.json` skryptem `scripts/v3/gen_stwierdzenia_ext.mjs` (z kontrolą `--check`). To jedyny silnik wtyczki.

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
  mixture_reason: 'quincunx' | 'turanian_background' | 'turanian_component' | 'no_monism' | null,  // mieszanka wskazana już na rys. 1
  notes: [ '…' ]                    // adnotacje (S-05, S-06, S-08)
}
```

Implementacja: `extension/services/konecznyModelV3.js`. Etap LLM (131 pytań w 7 porcjach po wyznaczniku, weryfikacja cytatów S-01, dopytanie o SD-02 przy S-08): `extension/services/llmV3.js`, wywoływany z `extension/background.js`. Service worker zwraca do content scriptu `{ v3: { result, answers, downgraded }, source_url, title, analyzed_via }`; błąd etapu v3 kończy analizę stanem błędu w panelu. Odpowiedzi z PDF nie da się sprawdzić z tekstem w przeglądarce, więc mają `zweryfikowany: false`.

Błąd: `classify({'SD-01': 'P', 'SD-02': '?'})` rzuca wyjątek z kodem `brak_przewagi_sil` (S-08).

## 4. Niezmienniki sprawdzane przez testy

1. `key = 'mixed'` ⇔ `status = 'mixed'`; wtedy `broken_vetoes` jest niepuste albo mieszankę wskazał już rysunek 1 (QX-13 = F, obóz przy monizmie publicznym, brak monizmu), a `dominant` wskazuje cywilizację.
2. `status = 'determined'` ⇒ `broken_vetoes` i `unchecked_vetoes` puste oraz `answered ≥ 6` (S-04, S-05).
3. Każdy element `broken_vetoes` jest wetem kandydata z `docs/v3/dane/stwierdzenia.json` i odpowiedź go łamie według S-02/S-03.
4. Profil cywilizacji z macierzy (jej kolumna jako odpowiedzi tekstu) daje tę cywilizację: `key = civ`, `broken_vetoes` puste.
5. Profil cywilizacji z jednym odwróconym wetem (brak→wyklucza: F, obecnosc→wyklucza: T) daje `key ≠ civ`, a to weto jest w `vetoes_by_civ[civ]`. Profil bez zmian nie ma tego weta w `vetoes_by_civ[civ]`.
6. `forces` nigdy nie jest gołym `mixed`.

## 5. Ustawienia

Wtyczka ma jeden silnik, więc nie ma przełącznika wersji. Popup zapisuje w `chrome.storage.local` tylko `apiKey`; content script zapisuje `konecznyLang`, `konecznyFabBottom` i `konecznyFabHidden`. Dawne klucze (`modelVersion`, `analysisMode`, `selectedIndices`, `koneczny_history`) usuwa `extension/services/settingsMigration.js` przy starcie service workera; zapisana dowolna wartość wersji daje po prostu analizę v3.

## 6. Interfejs (dashboard)

Panel wyniku (`extension/content.js`): u góry sekcja „Cywilizacja” `.koneczny-dashboard .koneczny-verdict[data-key][data-status]` z werdyktem `ResultCardV3.verdictHtml(result)` (cywilizacja albo mieszanka z `[data-v3-dominant]` i obcymi składnikami, status), liczbą odpowiedzi z cytatem, listą złamanych wet `.koneczny-verdict-veto[data-id][data-civ]` i uwagami klasyfikatora `.koneczny-verdict-notes`. Pod nią widok odpowiedzi `extension/services/resultViewV3.js` (UMD), `ResultViewV3.render(container, result, statements, answers?, opts?)`. Elementy: `[data-v3-view]`, ścieżka `.kv3-node[data-node][data-step][data-visited]` z koralikami `.kv3-bead[data-id][data-answer]`, szuflady `[data-drawer="T|P|F|?"]`, liczniki `[data-count]`, szczegóły `.kv3-det[data-detail]` ze znacznikiem `.v3-rule-origin`. Z `result` widok czyta tylko `path` (węzły rys. 1) i `dominance_step` (krok rys. 2). Poniżej opis pełnej karty `ResultCardV3.render` z 2026-12-09: moduł działa i ma testy, ale panel używa z niego tylko werdyktu.

Renderer: `extension/services/resultCardV3.js` (UMD), `ResultCardV3.render(container, result, statements, answers?, opts?)`, gdzie `answers` to odpowiedzi tekstu z cytatami w formacie `tests/fixtures/v3/partie.json` → `odpowiedzi` (bez nich karta pokazuje „brak danych”), a `opts.assetUrl(file)` podaje adres plików diagramu (domyślnie `chrome.runtime.getURL('assets/…')`). Sekcje: `[data-section]` 1B (werdykt, macierz wet `.v3-matrix-cell[data-civ][data-group][data-state]`, przycisk `.v3-diagram-btn` otwiera `.v3-diagram-modal` z dwoma rysunkami UML z `extension/assets/diagram-przeplywu-rys{1,2}.svg`), 4C (`.v3-kq-current[data-id]`, `.v3-kq-prev/next/dot`), 3B (`.v3-quincunx[data-commensurate]`, `.v3-area[data-area][data-method][data-cultivation]`), 2B (`.v3-pillar`, `.v3-tp-coherence[data-coherence]`, `.v3-tp-q`), 5B (131 × `.v3-cell[data-id][data-answer]`, klik → `.v3-cell-detail-body`). Treść stwierdzeń we wtyczce: `extension/services/stwierdzeniaV3.js` (generowany, `scripts/v3/gen_stwierdzenia_ext.mjs --check`). Wcześniej: `ResultCardV3.render(container, result, statements)`, gdzie `statements` to tablica `stwierdzenia` z danych v3 (do cytatów źródeł przy wetach). Wynik v3 w panelu: element `[data-v3-result]` z atrybutami `data-key` i `data-status`; przy mieszance lista `.v3-veto` z atrybutami `data-id` i `data-civ` (po jednym na złamane weto, z cytatem z tekstu i źródłem z macierzy) oraz `[data-v3-dominant]`. Wynik oparty na regule spoza Konecznego (ET-19, QX-07 w części o aborcji, SD-08) ma znacznik `.v3-rule-origin` z tekstem „poprawka Pawła”, „etyka katolicka” albo „reguła Pawła”.

Werdykt w wariancie 1B (wybór Pawła z 2026-12-09) to macierz cywilizacje × weta zbudowana z `vetoes_by_civ`, pogrupowana po wyznaczniku; komórka kandydata pokazuje złamane weta z `broken_vetoes`, a niesprawdzone z `unchecked_vetoes`. Pozostałe sekcje: `PLAN-MIGRACJI.md`, część 2.4.
