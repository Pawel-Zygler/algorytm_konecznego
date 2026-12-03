/**
 * TESTY JEDNOSTKOWE (podstawa piramidy) — extension/services/resultCard.js
 * „Karta wyniku” (kompaktowy widok wyników, wariant A). Pozytywne i negatywne przypadki.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const RC = require(path.resolve(__dirname, '../../../extension/services/resultCard.js'));
const ROOT = path.resolve(__dirname, '../../..');
const contentJs = fs.readFileSync(path.join(ROOT, 'extension/content.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension/manifest.json'), 'utf8'));

const OPTS = [
  { key: 'dualism', label: 'Dualizm' },
  { key: 'monism_public', label: 'Monizm publiczny' },
  { key: 'monism_private', label: 'Monizm prywatny' },
  { key: 'no_data', label: 'Brak danych w tekście' }
];

test.describe('splitOptions', () => {
  test('wydziela aktywną opcję i zachowuje kolejność nieaktywnych', () => {
    const { active, inactive } = RC.splitOptions(OPTS, 'monism_public');
    expect(active.key).toBe('monism_public');
    expect(inactive.map((o: any) => o.key)).toEqual(['dualism', 'monism_private', 'no_data']);
  });
  test('negatywny: nieznany klucz → brak aktywnej, wszystkie nieaktywne', () => {
    const { active, inactive } = RC.splitOptions(OPTS, 'xyz');
    expect(active).toBeNull();
    expect(inactive).toHaveLength(4);
  });
  test('negatywny: brak opcji / null w liście nie psuje podziału', () => {
    expect(RC.splitOptions(undefined, 'a')).toEqual({ active: null, inactive: [] });
    expect(RC.splitOptions([null, OPTS[0]], 'dualism').inactive).toEqual([]);
  });
});

test.describe('toggleLabel / toggleAriaLabel', () => {
  test('zwinięte „+N”, rozwinięte „zwiń” / „less”', () => {
    expect(RC.toggleLabel(4, false, 'pl')).toBe('+4');
    expect(RC.toggleLabel(4, true, 'pl')).toBe('zwiń');
    expect(RC.toggleLabel(4, true, 'en')).toBe('less');
  });
  test('negatywny: ujemna lub nieliczbowa liczba → +0', () => {
    expect(RC.toggleLabel(-3, false, 'pl')).toBe('+0');
    expect(RC.toggleLabel('abc', false, 'pl')).toBe('+0');
  });
  test('opis dla czytnika ekranu zawiera nazwę wiersza i liczbę', () => {
    expect(RC.toggleAriaLabel(4, 'Prawo', 'pl')).toBe('Pokaż pozostałe opcje (4): Prawo');
    expect(RC.toggleAriaLabel(1, 'Law', 'en')).toBe('Show 1 other option: Law');
  });
});

test.describe('stepStatus (pasek kroków rozwoju)', () => {
  test('osiągnięty krok wygrywa z jego stanem', () => {
    expect(RC.stepStatus(2, 2, 'yes')).toBe('reached');
  });
  test('wcześniejsze kroki z „tak” lub punktem wyjścia są zaliczone', () => {
    expect(RC.stepStatus(0, 2, 'start')).toBe('done');
    expect(RC.stepStatus(1, 2, 'yes')).toBe('done');
  });
  test('krok w toku oznaczony osobno', () => {
    expect(RC.stepStatus(3, 2, 'partly')).toBe('partly');
  });
  test('negatywny: późniejszy krok z „tak” nie jest zaliczony (bez osiągnięcia wcześniejszych)', () => {
    expect(RC.stepStatus(4, 2, 'yes')).toBe('open');
    expect(RC.stepStatus(3, 2, 'not_reached')).toBe('open');
    expect(RC.stepStatus(1, 2, 'unknown')).toBe('open');
  });
});

test.describe('Reguła: karta wyniku w content.js (wariant A)', () => {
  test('manifest ładuje resultCard.js przed content.js', () => {
    const js: string[] = manifest.content_scripts[0].js;
    expect(js.indexOf('services/resultCard.js')).toBeGreaterThanOrEqual(0);
    expect(js.indexOf('services/resultCard.js')).toBeLessThan(js.indexOf('content.js'));
  });
  test('5 wierszy z opcjami renderowanych przez renderResultRow (ⓘ zostaje w renderChips)', () => {
    for (const sec of ['civ', 'legal', 'rel', 'goal', 'fam']) {
      expect(contentJs).toMatch(new RegExp(`renderResultRow\\([^\\n]*'${sec}'`));
    }
    expect(contentJs).toContain('RC.bindToggles(content');
    expect(contentJs).toContain('RC.bindStageRail(');
  });
  test('negatywny: zdublowane kafelki statusu i stare schody usunięte', () => {
    for (const gone of ["'DOMINACJA'", "'TRÓJPRAWO'", "'OSOBA / KLAN'", 'mountainOrder', 'stg-curr-pill', '6 Status Cards Grid']) {
      expect(contentJs).not.toContain(gone);
    }
  });
  test('negatywny: nieaktywne opcje nie są już renderowane jako pełny rząd chipów', () => {
    expect(contentJs).not.toMatch(/renderChips\((civ|legal|rel|goal|fam)Options, active\w+Key/);
  });
});

test.describe('Reguła: pełny ekran wykorzystuje szerokość (3 sekcje obok siebie)', () => {
  test('dashboard ma sekcje Wynik, Klucz Konecznego i Profil w tej kolejności', () => {
    const iR = contentJs.indexOf('dash-col dash-col--result');
    const iT = contentJs.indexOf('dash-col dash-col--tree');
    const iP = contentJs.indexOf('dash-col dash-col--profile');
    expect(iR).toBeGreaterThan(0);
    expect(iT).toBeGreaterThan(iR);
    expect(iP).toBeGreaterThan(iT);
  });
  test('na pełnym ekranie siatka 3 kolumn z obszarami result/tree/profile', () => {
    expect(contentJs).toContain('grid-template-areas: "result tree profile" !important;');
  });
  test('negatywny: dashboard na pełnym ekranie nie jest ograniczony do 1240 px', () => {
    expect(contentJs).not.toContain('max-width: 1240px !important;');
  });
});
