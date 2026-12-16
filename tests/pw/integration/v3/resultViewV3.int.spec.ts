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
    // węzły działów są zwinięte; po rozwinięciu wszystkich widać 131 koralików
    const closed = page.locator('.kv3-exp[aria-expanded="false"]');
    for (let i = 0; i < 10 && (await closed.count()) > 0; i++) await closed.first().click();
    await expect(closed).toHaveCount(0);
    await expect(page.locator('.kv3-bead:visible')).toHaveCount(131);
    await expect(page.locator('[data-drawer="T"] .kv3-qc')).toHaveCount(3);
    await expect(page.locator('[data-drawer="P"] .kv3-qc')).toHaveCount(3);
    await expect(page.locator('[data-drawer="?"] .kv3-qchip')).toHaveCount(24);
    await expect(page.locator('[data-drawer="?"] h4 b')).toHaveText('125');
    await expect(page.locator('[data-count="veto"]')).toContainText('6 z 48');
    await expect(page.locator('.kv3-node[data-node="Q1"]')).toHaveAttribute('data-visited', 'true');
    await expect(page.locator('.kv3-node[data-node="K1"]')).toHaveAttribute('data-visited', 'true');
    await expect(page.locator('.kv3-node[data-node="Q3"]')).toHaveAttribute('data-visited', 'false');
  });

  test('na start otwarte pierwsze pytanie z odpowiedzią; klik w koralik pokazuje cytat za i przeciw', async ({ page }) => {
    await render(page, PIS);
    await expect(page.locator('.kv3-det')).toHaveAttribute('data-detail', /.+/);
    await page.locator('.kv3-node[data-node="W0"] .kv3-exp[data-exp="W0-7"]').click();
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
    await expect(page.locator('[data-drawer="?"] .kv3-qchip')).toHaveCount(24);
    await expect(page.locator('[data-more="?"]')).toHaveText('Rozwiń, jeszcze 107');
    await expect(page.locator('.kv3-det')).toHaveAttribute('data-detail', 'none');
    await expect(page.locator('[data-section-map] tr.few')).toHaveCount(8);
    await expect(page.locator('.kv3-node[data-visited="true"]')).toHaveCount(0);
  });

  test('negatywny (XSS): cytat z modelu nie wykonuje skryptów', async ({ page }) => {
    await render(page, { 'TP-01': { odp: 'T', cytat: '<img src=x onerror="window.__xss=1">', strona: '<b>1</b>' } });
    await page.locator('.kv3-bead[data-id="TP-01"]').click();
    await expect(page.locator('.kv3-det[data-detail="TP-01"]')).toContainText('<img src=x');
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });
});

test.describe('[v3] Widok: przewagi cywilizacji w działach (DOM)', () => {
  // przykład Pawła: trójprawo z kolumny bizantyńskiej, reszta z łacińskiej
  const PROFILE = Object.fromEntries(STATEMENTS.map((s: any) => [s.id, s.wartosci[s.id.startsWith('TP-') ? 'byzantine' : 'latin']]).filter(([, v]: any) => v && v !== '?'));

  test('tabela u góry: cały tekst + 7 działów, przewaga trójprawa inna niż całości', async ({ page }) => {
    await render(page, PROFILE);
    await expect(page.locator('[data-section-map] tbody tr')).toHaveCount(8);
    await expect(page.locator('[data-section-row="ALL"] td.ld')).toHaveAttribute('data-lead', 'latin');
    await expect(page.locator('[data-section-row="TP"] td.ld')).toHaveAttribute('data-lead', 'byzantine');
    await expect(page.locator('[data-section-row="TP"] td.ld')).toContainText('rozstrzyga przewagę');
    await expect(page.locator('[data-section-row="TP"] td.lead')).toHaveAttribute('data-civ', 'byzantine');
  });

  test('węzły rys. 2 mają mały wykres przewagi działu', async ({ page }) => {
    await render(page, PROFILE);
    await expect(page.locator('.kv3-node [data-mini]')).toHaveCount(8);
    await expect(page.locator('.kv3-node[data-node="K1"] [data-mini="TP"]')).toContainText('bizantyńska');
    await expect(page.locator('.kv3-node[data-node="Q1"] [data-mini]')).toHaveCount(0);
    // pod każdym słupkiem skrót cywilizacji i procent
    const tp = page.locator('[data-mini="TP"] .kv3-col');
    await expect(tp).toHaveCount(7);
    await expect(tp.nth(0)).toHaveText(/^Ł\s*\d+%$/);
    await expect(page.locator('[data-mini="TP"] .kv3-col.lead')).toHaveAttribute('data-civ', 'byzantine');
    await expect(page.locator('[data-mini="TP"] .kv3-col.lead')).toContainText('Bi');
    await expect(page.locator('[data-mini="TP"] .kv3-col.lead')).toContainText('100%');
  });

  test('węzły działów zwinięte: Rozwiń pokazuje koraliki, Zwiń chowa; klik w krok też rozwija', async ({ page }) => {
    await render(page, PIS, RESULT, { selected: 'QX-13' });
    const k3 = page.locator('.kv3-node[data-node="K3"]');
    await expect(k3).toHaveAttribute('data-open', 'false');
    await expect(k3.locator('.kv3-bead:visible')).toHaveCount(0);
    await k3.locator('.kv3-exp').click();
    await expect(k3.locator('.kv3-bead:visible')).toHaveCount(21);
    await expect(k3.locator('.kv3-exp')).toHaveText('Zwiń pytania');
    await k3.locator('.kv3-exp').click();
    await expect(k3.locator('.kv3-bead:visible')).toHaveCount(0);
    // klik w krok rozwija go i nie zmienia filtra przy przycisku
    await page.locator('.kv3-node[data-node="K1"] .kv3-nt').click();
    await expect(page.locator('.kv3-node[data-node="K1"]')).toHaveAttribute('data-open', 'true');
    await expect(page.locator('.kv3-node[data-node="K1"]')).toHaveAttribute('aria-pressed', 'true');
    // węzły rys. 1 zawsze pokazują koraliki
    await expect(page.locator('.kv3-node[data-node="Q1"] .kv3-bead')).toHaveCount(1);
  });

  test('klik w wiersz działu zawęża szuflady i ustawia kartę; „pokaż wszystkie” wraca', async ({ page }) => {
    await render(page, PIS);
    await page.locator('[data-section-row="TP"] .kv3-row').click();
    await expect(page.locator('[data-section-row="TP"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-drawer="T"] .kv3-qc')).toHaveCount(1);
    await expect(page.locator('[data-drawer="T"] .kv3-qc')).toHaveAttribute('data-id', 'TP-01');
    await expect(page.locator('[data-section-card]')).toHaveAttribute('data-section-card', 'TP');
    await expect(page.locator('[data-section-card="TP"]')).toContainText('Za mało odpowiedzi');
    await page.locator('.kv3-all').click();
    await expect(page.locator('[data-drawer="T"] .kv3-qc')).toHaveCount(3);
  });

  test('karta idzie za ostatnim kliknięciem: krok K3 → etyka, koralik QX-07 → quincunx', async ({ page }) => {
    await render(page, PIS);
    await page.locator('.kv3-node[data-node="K3"] .kv3-nt').click();
    await expect(page.locator('[data-section-card]')).toHaveAttribute('data-section-card', 'ET');
    await page.locator('.kv3-exp[data-exp="W0-7"]').click();
    await page.locator('.kv3-bead[data-id="QX-07"]').click();
    await expect(page.locator('[data-section-card]')).toHaveAttribute('data-section-card', 'QX');
  });

  test('szuflada „nieznane”: Rozwiń pokazuje wszystkie, Zwiń wraca do 24', async ({ page }) => {
    await render(page, PIS);
    await expect(page.locator('[data-more="?"]')).toHaveText('Rozwiń, jeszcze 101');
    await page.locator('[data-more="?"]').click();
    await expect(page.locator('[data-drawer="?"] .kv3-qchip')).toHaveCount(125);
    await expect(page.locator('[data-more="?"]')).toHaveText('Zwiń');
    await page.locator('[data-more="?"]').click();
    await expect(page.locator('[data-drawer="?"] .kv3-qchip')).toHaveCount(24);
  });

  test('link do opisu diagramu na GitHubie otwiera się w nowej karcie', async ({ page }) => {
    await render(page, PIS);
    const a = page.locator('a.kv3-readme');
    await expect(a).toHaveAttribute('href', /docs\/v3\/diagram\/przeplyw\.md$/);
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', /noopener/);
  });

  test('etykieta węzła ma najwyżej 2 linie', async ({ page }) => {
    await render(page, PIS);
    const ok = await page.locator('.kv3-nt').evaluateAll((els: any[]) => els.every(e => e.getBoundingClientRect().height <= parseFloat(getComputedStyle(e).lineHeight) * 2 + 1));
    expect(ok).toBe(true);
  });
});
