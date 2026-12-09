/**
 * TESTY AKCEPTACYJNE karty wyniku v3 (środek piramidy: moduł + DOM w Chromium, bez wtyczki).
 * Kontrakt: docs/v3/KONTRAKT.md, część 6 (extension/services/resultCardV3.js). Plan: PLAN-MIGRACJI.md, PR12.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const ROOT = path.resolve(__dirname, '../../../..');
const MODULE = path.join(ROOT, 'extension/services/resultCardV3.js');
const STATEMENTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/v3/dane/stwierdzenia.json'), 'utf8')).stwierdzenia;

const MIXED_PIS = {
  version: '3.0.0', key: 'mixed', status: 'mixed', candidate: 'latin', dominant: 'latin', forces: null,
  broken_vetoes: [{ id: 'QX-07', civ: 'latin', kind: 'brak→wyklucza', answer: 'P' }],
  unchecked_vetoes: [], foreign: [], path: [], answered: 6,
  vetoes_by_civ: { latin: [{ id: 'QX-07', kind: 'brak→wyklucza', answer: 'P' }] },
};

async function render(page: any, result: any) {
  await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="card"></div></body></html>');
  await page.addScriptTag({ path: MODULE });
  await page.evaluate(([r, s]: any) => (window as any).ResultCardV3.render(document.getElementById('card'), r, s), [result, STATEMENTS]);
}

test.describe('[v3] Karta wyniku v3', () => {
  test('mieszanka: klucz, status, przewaga i lista złamanych wet ze źródłem', async ({ page }) => {
    await render(page, MIXED_PIS);
    const card = page.locator('[data-v3-result]');
    await expect(card).toHaveAttribute('data-key', 'mixed');
    await expect(card).toHaveAttribute('data-status', 'mixed');
    await expect(page.locator('[data-v3-dominant]')).toContainText('łacińskiej');
    const veto = page.locator('.v3-veto[data-id="QX-07"][data-civ="latin"]');
    await expect(veto).toHaveCount(1);
    await expect(veto).toContainText('KKK 2270');
  });

  test('reguła spoza Konecznego jest podpisana („etyka katolicka” przy QX-07)', async ({ page }) => {
    await render(page, MIXED_PIS);
    await expect(page.locator('.v3-veto[data-id="QX-07"] .v3-rule-origin')).toHaveText('etyka katolicka');
  });

  test('negatywny: czysta postać bez wet nie pokazuje listy wet ani przewagi', async ({ page }) => {
    await render(page, { ...MIXED_PIS, key: 'latin', status: 'determined', dominant: null, broken_vetoes: [], vetoes_by_civ: { latin: [] } });
    await expect(page.locator('[data-v3-result]')).toHaveAttribute('data-key', 'latin');
    await expect(page.locator('.v3-veto')).toHaveCount(0);
    await expect(page.locator('[data-v3-dominant]')).toHaveCount(0);
  });

  test('negatywny (XSS): treść z danych nie wykonuje skryptów', async ({ page }) => {
    await render(page, { ...MIXED_PIS, broken_vetoes: [{ id: '<img src=x onerror="window.__xss=1">', civ: 'latin', kind: 'brak→wyklucza', answer: 'F' }] });
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
    await expect(page.locator('[data-v3-result]')).toHaveCount(1);
  });
});

// ───── Sekcje 1B, 2B, 3B, 4C, 5B i diagram UML pod ⓘ (dane: fikstura PiS z cytatami) ─────
const PIS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/v3/partie.json'), 'utf8'))
  .przypadki.find((p: any) => p.id === 'pis').odpowiedzi;
const ASSETS = path.join(ROOT, 'extension/assets');

async function renderFull(page: any, result: any = MIXED_PIS, answers: any = PIS) {
  // pliki diagramu z extension/assets podawane jak z wtyczki (chrome.runtime.getURL)
  await page.route('https://v3.test/assets/*', (route: any) => route.fulfill({
    path: path.join(ASSETS, path.basename(new URL(route.request().url()).pathname)), contentType: 'image/svg+xml',
  }));
  await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="card"></div></body></html>');
  await page.addScriptTag({ path: MODULE });
  // kod jako tekst: tsx dodaje __name do funkcji przekazanych wprost, a przeglądarka go nie zna
  await page.addScriptTag({ content: `window.__args = ${JSON.stringify([result, STATEMENTS, answers, 'https://v3.test/assets/'])};
    ResultCardV3.render(document.getElementById('card'), __args[0], __args[1], __args[2], { assetUrl: function (f) { return __args[3] + f; } });` });
}

test.describe('[v3] Karta wyniku v3: sekcje', () => {
  test('pięć sekcji w kolejności 1B, 4C, 3B, 2B, 5B', async ({ page }) => {
    await renderFull(page);
    expect(await page.locator('.v3-section').evaluateAll(els => els.map(e => (e as HTMLElement).dataset.section)))
      .toEqual(['1B', '4C', '3B', '2B', '5B']);
  });

  test('1B: macierz 7 wyznaczników × 7 cywilizacji, komórka łacina/QX złamana', async ({ page }) => {
    await renderFull(page);
    await expect(page.locator('.v3-matrix-cell')).toHaveCount(49);
    await expect(page.locator('.v3-matrix-cell[data-civ="latin"][data-group="QX"]')).toHaveAttribute('data-state', 'broken');
    await expect(page.locator('.v3-matrix-cell[data-state="broken"]')).toHaveCount(1);
  });

  test('2B: trzy filary trójprawa, pytania szczegółowe w rozwijanej liście, spójność „brak danych” dla PiS', async ({ page }) => {
    await renderFull(page);
    await expect(page.locator('.v3-pillar')).toHaveCount(3);
    await expect(page.locator('.v3-tp-coherence')).toHaveAttribute('data-coherence', 'no_data');
    expect(await page.locator('.v3-tp-q').count()).toBeGreaterThanOrEqual(17);
  });

  test('3B: pięć działów, Dobro w środku kostki z dwiema metodami, całość niewspółmierna', async ({ page }) => {
    await renderFull(page);
    await expect(page.locator('.v3-area')).toHaveCount(5);
    await expect(page.locator('.v3-quincunx')).toHaveAttribute('data-commensurate', 'no');
    const dobro = page.locator('.v3-area[data-area="dobro"]');
    await expect(dobro).toHaveAttribute('data-method', 'several');
    // środek siatki 3×3
    const box = await dobro.boundingBox();
    const grid = await page.locator('.v3-quincunx').boundingBox();
    expect(Math.abs(box!.x + box!.width / 2 - (grid!.x + grid!.width / 2))).toBeLessThan(4);
  });

  test('4C: jedno pytanie naraz, cytat za i przeciw, przejście dalej i kropką z powrotem', async ({ page }) => {
    await renderFull(page);
    const cur = page.locator('.v3-kq-current');
    await expect(cur).toHaveAttribute('data-id', 'QX-07');
    await expect(page.locator('[data-section="4C"]')).toContainText('przerywania ciąży');
    await expect(page.locator('.v3-kq-prev')).toBeDisabled();
    await page.locator('.v3-kq-next').click();
    await expect(cur).not.toHaveAttribute('data-id', 'QX-07');
    await page.locator('.v3-kq-dot[data-idx="0"]').click();
    await expect(cur).toHaveAttribute('data-id', 'QX-07');
  });

  test('5B: 131 kolorowych kwadratów; klik pokazuje stwierdzenie, odpowiedź i cytat ze stroną', async ({ page }) => {
    await renderFull(page);
    await expect(page.locator('.v3-cell')).toHaveCount(131);
    await expect(page.locator('.v3-cell[data-answer]:not([data-answer="?"])')).toHaveCount(6);
    await page.locator('.v3-cell[data-id="ET-01"]').click();
    const body = page.locator('.v3-cell-detail-body');
    await expect(body).toHaveAttribute('data-id', 'ET-01');
    await expect(body).toContainText('zgodnie z zasadami moralności');
    await expect(body).toContainText('s. 14');
    await expect(page.locator('.v3-cell[data-id="ET-01"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('negatywny 5B: kwadrat bez odpowiedzi mówi, że tekst milczy', async ({ page }) => {
    await renderFull(page);
    await page.locator('.v3-cell[data-id="CZ-01"]').click();
    await expect(page.locator('.v3-cell-detail-body')).toContainText('milczy');
  });

  test('ⓘ: otwiera diagram UML (oba rysunki się ładują), Escape i „Zamknij” zamykają', async ({ page }) => {
    await renderFull(page);
    await page.locator('.v3-diagram-btn').click();
    const modal = page.locator('.v3-diagram-modal[role="dialog"]');
    await expect(modal).toBeVisible();
    const imgs = modal.locator('img');
    await expect(imgs).toHaveCount(2);
    await expect.poll(() => imgs.evaluateAll(els => els.every(e => (e as HTMLImageElement).naturalWidth > 0))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await page.locator('.v3-diagram-btn').click();
    await page.locator('.v3-diagram-close').click();
    await expect(modal).toHaveCount(0);
  });

  test('negatywny: bez odpowiedzi karta się rysuje, 4C mówi o braku pytań, nic nie jest złamane', async ({ page }) => {
    await renderFull(page, { ...MIXED_PIS, key: 'undetermined', status: 'undetermined', candidate: null, dominant: null, broken_vetoes: [], vetoes_by_civ: {} }, {});
    await expect(page.locator('[data-v3-result]')).toHaveAttribute('data-status', 'undetermined');
    await expect(page.locator('[data-section="4C"]')).toContainText('Brak pytań');
    await expect(page.locator('.v3-matrix-cell[data-state="broken"]')).toHaveCount(0);
  });

  test('negatywny (XSS): cytat z tekstu nie wykonuje skryptu w 4C ani 5B', async ({ page }) => {
    const evil = { 'QX-07': { odp: 'P', cytat: '<img src=x onerror="window.__xss=1">', strona: '1' } };
    await renderFull(page, MIXED_PIS, evil);
    await page.locator('.v3-cell[data-id="QX-07"]').click();
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });
});
