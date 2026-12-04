/**
 * TESTY JEDNOSTKOWE — pozycja pływającej głowy Konecznego (przesuwanie w pionie).
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Fab = require(path.resolve(__dirname, '../../../extension/services/fabPosition.js'));
const ROOT = path.resolve(__dirname, '../../..');

test.describe('Unit: pozycja głowy (fabPosition.js)', () => {
  test('clampFabBottom: wartość w zakresie zostaje bez zmian (zaokrąglona)', () => {
    expect(Fab.clampFabBottom(300, 900)).toBe(300);
    expect(Fab.clampFabBottom(300.6, 900)).toBe(301);
  });

  test('clampFabBottom: głowa nie wychodzi poza górną krawędź okna', () => {
    // 900 - 52 (rozmiar) - 8 (margines) = 840
    expect(Fab.clampFabBottom(5000, 900)).toBe(840);
  });

  test('negatywny: clampFabBottom nie schodzi poniżej marginesu dolnego', () => {
    expect(Fab.clampFabBottom(-200, 900)).toBe(Fab.EDGE_MARGIN);
  });

  test('negatywny: śmieci w storage dają pozycję domyślną', () => {
    expect(Fab.clampFabBottom(undefined, 900)).toBe(Fab.DEFAULT_BOTTOM);
    expect(Fab.clampFabBottom('abc', 900)).toBe(Fab.DEFAULT_BOTTOM);
    expect(Fab.clampFabBottom(null, 900)).toBe(8); // Number(null) = 0 → margines
  });

  test('negatywny: bardzo niskie okno nie odwraca zakresu', () => {
    expect(Fab.clampFabBottom(100, 40)).toBe(Fab.EDGE_MARGIN);
  });

  test('draggedFabBottom: przeciągnięcie w górę zwiększa odległość od dołu, w dół zmniejsza', () => {
    expect(Fab.draggedFabBottom(24, -100, 900)).toBe(124);
    expect(Fab.draggedFabBottom(300, 100, 900)).toBe(200);
  });

  test('isFabDrag: drobny ruch to kliknięcie, większy to przeciąganie', () => {
    expect(Fab.isFabDrag(0)).toBe(false);
    expect(Fab.isFabDrag(3)).toBe(false);
    expect(Fab.isFabDrag(-4)).toBe(true);
    expect(Fab.isFabDrag(40)).toBe(true);
  });

  test('reguła: fabPosition.js ładuje się w manifeście przed content.js', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension/manifest.json'), 'utf8'));
    const js: string[] = manifest.content_scripts[0].js;
    expect(js).toContain('services/fabPosition.js');
    expect(js.indexOf('services/fabPosition.js')).toBeLessThan(js.indexOf('content.js'));
  });

  test('reguła: content.js nie ma już na sztywno wpisanej pozycji bottom:24px kontenera', () => {
    const contentJs = fs.readFileSync(path.join(ROOT, 'extension/content.js'), 'utf8');
    expect(contentJs).not.toContain("position:fixed;bottom:24px;right:24px");
  });
});
