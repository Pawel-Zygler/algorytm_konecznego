/**
 * TESTY AKCEPTACYJNE karty wyniku v3 (środek piramidy: moduł + DOM w Chromium, bez wtyczki) — OCZEKIWANE PORAŻKI.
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
    test.fail();
    await render(page, MIXED_PIS);
    const card = page.locator('[data-v3-result]');
    await expect(card).toHaveAttribute('data-key', 'mixed');
    await expect(card).toHaveAttribute('data-status', 'mixed');
    await expect(page.locator('[data-v3-dominant]')).toContainText('łacińska');
    const veto = page.locator('.v3-veto[data-id="QX-07"][data-civ="latin"]');
    await expect(veto).toHaveCount(1);
    await expect(veto).toContainText('KKK 2270');
  });

  test('reguła spoza Konecznego jest podpisana („etyka katolicka” przy QX-07)', async ({ page }) => {
    test.fail();
    await render(page, MIXED_PIS);
    await expect(page.locator('.v3-veto[data-id="QX-07"] .v3-rule-origin')).toHaveText('etyka katolicka');
  });

  test('negatywny: czysta postać bez wet nie pokazuje listy wet ani przewagi', async ({ page }) => {
    test.fail();
    await render(page, { ...MIXED_PIS, key: 'latin', status: 'determined', dominant: null, broken_vetoes: [], vetoes_by_civ: { latin: [] } });
    await expect(page.locator('[data-v3-result]')).toHaveAttribute('data-key', 'latin');
    await expect(page.locator('.v3-veto')).toHaveCount(0);
    await expect(page.locator('[data-v3-dominant]')).toHaveCount(0);
  });

  test('negatywny (XSS): treść z danych nie wykonuje skryptów', async ({ page }) => {
    test.fail();
    await render(page, { ...MIXED_PIS, broken_vetoes: [{ id: '<img src=x onerror="window.__xss=1">', civ: 'latin', kind: 'brak→wyklucza', answer: 'F' }] });
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
    await expect(page.locator('[data-v3-result]')).toHaveCount(1);
  });
});
