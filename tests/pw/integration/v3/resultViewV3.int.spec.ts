/**
 * Widok v3 w dashboardzie (wersja 3.0, wariant A): moduł + DOM w Chromium, bez wtyczki.
 * extension/services/resultViewV3.js: ścieżka diagramu, cztery szuflady, szczegóły pytania.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const ROOT = path.resolve(__dirname, '../../../..');
const MODULE = path.join(ROOT, 'extension/services/resultViewV3.js');
const STATEMENTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/v3/dane/stwierdzenia.json'), 'utf8')).stwierdzenia;
const PIS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/v3/partie.json'), 'utf8'))
  .przypadki.find((p: any) => p.id === 'pis').odpowiedzi;
const RESULT = { key: 'mixed', status: 'mixed', path: [{ node: 'Q1', ids: ['QX-13'] }], dominance_step: { step: 1 } };

async function render(page: any, answers: any, result: any = RESULT, opts: any = {}) {
  await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body style="background:#0b1120;width:900px"><div id="v"></div></body></html>');
  await page.addScriptTag({ path: MODULE });
  await page.evaluate(([r, s, a, o]: any) => (window as any).ResultViewV3.render(document.getElementById('v'), r, s, a, o), [result, STATEMENTS, answers, opts]);
}

test.describe('[v3] Widok: ścieżka i szuflady w DOM', () => {
  test('131 koralików, szuflady PiS i liczniki', async ({ page }) => {
    await render(page, PIS);
    await expect(page.locator('.kv3-bead')).toHaveCount(131);
    await expect(page.locator('[data-drawer="T"] .kv3-qc')).toHaveCount(3);
    await expect(page.locator('[data-drawer="P"] .kv3-qc')).toHaveCount(3);
    await expect(page.locator('[data-drawer="?"] .kv3-qchip')).toHaveCount(125);
    await expect(page.locator('[data-count="veto"]')).toContainText('6 z 48');
    await expect(page.locator('.kv3-node[data-node="Q1"]')).toHaveAttribute('data-visited', 'true');
    await expect(page.locator('.kv3-node[data-node="K1"]')).toHaveAttribute('data-visited', 'true');
    await expect(page.locator('.kv3-node[data-node="Q3"]')).toHaveAttribute('data-visited', 'false');
  });

  test('na start otwarte pierwsze pytanie z odpowiedzią; klik w koralik pokazuje cytat za i przeciw', async ({ page }) => {
    await render(page, PIS);
    await expect(page.locator('.kv3-det')).toHaveAttribute('data-detail', /.+/);
    await page.locator('.kv3-bead[data-id="QX-07"]').click();
    const det = page.locator('.kv3-det[data-detail="QX-07"]');
    await expect(det).toContainText('Uznajemy za niedopuszczalne zabijanie dzieci nienarodzonych');
    await expect(det).toContainText('Wierzymy w imperatyw ratowania życia matki');
    await expect(det.locator('.v3-rule-origin')).toHaveText('etyka katolicka');
    await expect(det.locator('td.vx[data-civ="latin"]')).toHaveCount(1);
    await expect(page.locator('.kv3-bead[data-id="QX-07"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('klik w krok zawęża szuflady do jego pytań, „pokaż wszystkie” wraca', async ({ page }) => {
    await render(page, PIS);
    await page.locator('.kv3-node[data-node="K3"] .kv3-nt').click();
    await expect(page.locator('[data-drawer="P"] .kv3-qc')).toHaveCount(2);
    await expect(page.locator('[data-drawer="T"] .kv3-qc')).toHaveCount(0);
    await expect(page.locator('[data-drawer="?"] .kv3-qchip')).toHaveCount(19);
    await page.locator('.kv3-all').click();
    await expect(page.locator('[data-drawer="P"] .kv3-qc')).toHaveCount(3);
  });

  test('strzałka „dalej” w szczegółach przechodzi do następnego pytania w kolejności diagramu', async ({ page }) => {
    await render(page, PIS, RESULT, { selected: 'QX-13' });
    await expect(page.locator('.kv3-det')).toHaveAttribute('data-detail', 'QX-13');
    await page.locator('.kv3-nav .pri').click();
    await expect(page.locator('.kv3-det')).toHaveAttribute('data-detail', 'SD-11');
  });

  test('negatywny: bez odpowiedzi wszystko w „nieznane”, szczegóły z podpowiedzią', async ({ page }) => {
    await render(page, {}, null);
    await expect(page.locator('[data-drawer="?"] .kv3-qchip')).toHaveCount(131);
    await expect(page.locator('.kv3-det')).toHaveAttribute('data-detail', 'none');
    await expect(page.locator('.kv3-node[data-visited="true"]')).toHaveCount(0);
  });

  test('negatywny (XSS): cytat z modelu nie wykonuje skryptów', async ({ page }) => {
    await render(page, { 'TP-01': { odp: 'T', cytat: '<img src=x onerror="window.__xss=1">', strona: '<b>1</b>' } });
    await page.locator('.kv3-bead[data-id="TP-01"]').click();
    await expect(page.locator('.kv3-det[data-detail="TP-01"]')).toContainText('<img src=x');
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });
});
