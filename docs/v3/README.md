# Algorytm Konecznego 3.0: specyfikacja

Ten katalog to specyfikacja v3.0 w plikach tekstowych, które da się porównywać w diffie. Wtyczka (`extension/`) ma jeden silnik, który ją implementuje: `konecznyModelV3.js` z etapem LLM `llmV3.js`.

Spis plików: `docs-index.md`.

Komendy:

- `npm run test:v3`: testy spójności specyfikacji i testy akceptacyjne v3.
- `npm run test:v3:macierz`: silnik v3 = macierz v3.0 (każda komórka, weto, para i węzeł diagramu); opis w `testy/macierz-pokrycie.md`. Hook przed merge'em: `npm run hooks:install`.
- `node scripts/v3/gen_widoki.mjs`: odświeża `widoki/` po zmianie danych lub reguł; `--check` sprawdza, czy są aktualne.

Zmiana metody zaczyna się od `dane/stwierdzenia.json` albo `reguly/`, ze źródłem (dzieło + strona). Reguły spoza Konecznego są oznaczone jako „poprawka Pawła”, „reguła Pawła” albo „etyka katolicka”.
