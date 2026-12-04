// Koneczny Civilization Analyzer — pozycja pływającej głowy (czyste funkcje, testowalne bez przeglądarki)
(function (root) {
  'use strict';

  const DEFAULT_BOTTOM = 24; // px od dolnej krawędzi okna (pozycja domyślna)
  const SIZE = 52;           // średnica przycisku
  const EDGE_MARGIN = 8;     // minimalny odstęp od górnej/dolnej krawędzi
  const DRAG_THRESHOLD = 4;  // ruch poniżej tylu px to zwykłe kliknięcie

  /** Ogranicza odległość od dołu tak, żeby głowa zawsze mieściła się w oknie. */
  function clampFabBottom(value, viewportHeight) {
    const n = Number(value);
    const v = Number.isFinite(n) ? n : DEFAULT_BOTTOM;
    const h = Number(viewportHeight);
    const max = Number.isFinite(h) ? Math.max(EDGE_MARGIN, h - SIZE - EDGE_MARGIN) : Infinity;
    return Math.round(Math.min(Math.max(EDGE_MARGIN, v), max));
  }

  /** Nowa odległość od dołu po przeciągnięciu o dy px (dy > 0 = w dół ekranu). */
  function draggedFabBottom(startBottom, dy, viewportHeight) {
    return clampFabBottom(Number(startBottom) - Number(dy), viewportHeight);
  }

  /** Czy ruch wskaźnika jest już przeciąganiem (a nie kliknięciem). */
  function isFabDrag(dy) {
    return Math.abs(Number(dy) || 0) >= DRAG_THRESHOLD;
  }

  const api = { DEFAULT_BOTTOM, SIZE, EDGE_MARGIN, DRAG_THRESHOLD, clampFabBottom, draggedFabBottom, isFabDrag };

  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.KonecznyFab = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
