/**
 * E2E (szczyt piramidy) — silnik v3 w prawdziwej wtyczce, tryb bezpośredni (service worker → Gemini).
 * Gemini jest zastąpiony nagranymi odpowiedziami: pytania v3 dostają odpowiedzi z fikstury PiS (z cytatami),
 * zadania v2 pusty obiekt. Strona zawiera cytaty, więc przechodzą weryfikację S-01.
 * Sprawdza całą drogę: popup modelVersion → content.js → background.js → llmV3 → konecznyModelV3 → karta v3.
 */
// Mock Gemini wewnątrz service workera wtyczki wymaga tej flagi Playwright (ustawionej przed startem przeglądarki).
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
import { test, expect } from '../fixtures/extension.fixture';
import path from 'path';
import fs from 'fs';

const ROOT = path.resolve(__dirname, '../..');
const PIS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/v3/partie.json'), 'utf8'))
  .przypadki.find((p: any) => p.id === 'pis').odpowiedzi;
const PAGE_URL = 'https://example.org/program-testowy';

function pageHtml() {
  const quotes: string[] = [];
  for (const v of Object.values<any>(PIS)) {
    if (v.cytat) quotes.push(String(v.cytat).replace(/\s*…\s*/g, ' (…) '));
    if (v.cytat_przeciw) quotes.push(v.cytat_przeciw);
  }
  const paras = quotes.map((q) => `<p>${q}. Dalsza część akapitu programu, która opisuje szczegóły polityki państwa.</p>`).join('\n');
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Program testowy</title></head>
<body><main><article><h1>Program testowy</h1>${paras}</article></main></body></html>`;
}

/** Odpowiedź Gemini: dla pytań v3 (klucze TP_01…) odpowiedzi PiS z danej porcji, dla v2 pusty obiekt. */
function geminiBody(reqBody: any) {
  const props = reqBody?.generationConfig?.responseSchema?.properties || {};
  const out: Record<string, any> = {};
  for (const k of Object.keys(props)) {
    const id = k.replace('_', '-');
    if (/^[A-Z]{2}_\d{2}$/.test(k)) out[k] = PIS[id] || { odp: '?' };
  }
  return { candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] };
}

async function setup(context: any, page: any, modelVersion: string) {
  let sw = context.serviceWorkers()[0];
  if (!sw) sw = await context.waitForEvent('serviceworker');
  await sw.evaluate((mv: string) => new Promise<void>((r) => (globalThis as any).chrome.storage.local.set(
    { apiKey: 'test-key', executionMode: 'direct', modelVersion: mv }, () => r())), modelVersion);
  await context.route('https://generativelanguage.googleapis.com/**', async (route: any) => {
    const body = JSON.parse(route.request().postData() || '{}');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(geminiBody(body)) });
  });
  await page.route(PAGE_URL, (route: any) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: pageHtml() }));
  await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded' });
  await page.locator('#koneczny-trigger').click();
  const dashboard = page.locator('.koneczny-dashboard');
  await expect(dashboard).toBeVisible({ timeout: 30000 });
}

test.describe('[v3] E2E: silnik v3 na analizie w trybie bezpośrednim', () => {
  test('v3 (wersja 3.0, wariant A): sekcja „Cywilizacja”, pod nią ścieżka diagramu i cztery szuflady odpowiedzi PiS', async ({ context, page }) => {
    await setup(context, page, 'v3');
    const view = page.locator('[data-v3-view]');
    await expect(view).toBeVisible();
    // 131 koralików na ścieżce, odpowiedzi PiS w szufladach
    await expect(view.locator('.kv3-bead')).toHaveCount(131);
    await expect(view.locator('.kv3-bead[data-id="QX-07"]')).toHaveAttribute('data-answer', 'P');
    for (const id of ['QX-07', 'ET-19', 'ET-01']) {
      await expect(view.locator(`[data-drawer="P"] [data-id="${id}"]`)).toHaveCount(1);
    }
    // klasyfikator przeszedł przez węzeł Q1 (rys. 1)
    await expect(view.locator('.kv3-node[data-node="Q1"]')).toHaveAttribute('data-visited', 'true');
    // klik w koralik otwiera szczegóły z cytatem z tekstu (węzeł quincunxa W0 trzeba najpierw rozwinąć)
    await view.locator('.kv3-exp[data-exp="W0-7"]').click();
    await view.locator('.kv3-bead[data-id="QX-07"]').click();
    await expect(view.locator('.kv3-det[data-detail="QX-07"]')).toContainText('Uznajemy za niedopuszczalne zabijanie dzieci nienarodzonych');
    await expect(view.locator('.kv3-det .v3-rule-origin')).toHaveText('etyka katolicka');
    // kolejność: najpierw sekcja „Cywilizacja”, pod nią widok v3; stara karta v3 i zakładki v2 schowane
    const order = await page.locator('.koneczny-dashboard').evaluate((dash: Element) => {
      const v3 = dash.parentElement!.querySelector('.koneczny-v3-view')!;
      return dash.compareDocumentPosition(v3) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    expect(order).toBeTruthy();
    await expect(page.locator('.koneczny-dashboard .rc-civ')).toBeVisible();
    await expect(page.locator('.koneczny-v3-card')).toHaveCount(0);
    await expect(page.locator('#tab-sacrality')).toBeHidden();
    if (process.env.V3_SHOT) {
      await page.locator('.koneczny-dashboard').evaluate((el: Element) => el.scrollIntoView({ block: 'start' }));
      await page.screenshot({ path: process.env.V3_SHOT, fullPage: false });
      await page.locator('#koneczny-fullscreen-btn, .fullscreen-btn, [id*="fullscreen"]').first().click().catch(() => {});
      await page.waitForTimeout(400);
      await page.locator('.koneczny-dashboard').evaluate((el: Element) => el.scrollIntoView({ block: 'start' }));
      await page.screenshot({ path: process.env.V3_SHOT.replace('.png', '-full.png'), fullPage: false });
    }
  });

  test('negatywny: tryb „both” liczy v3 w tle, ale karty v3 nie pokazuje', async ({ context, page }) => {
    const logs: string[] = [];
    page.on('console', (m: any) => logs.push(m.text()));
    await setup(context, page, 'both');
    expect(logs.some((l) => l.includes('[v3] Wynik: mixed (mixed)'))).toBe(true);
    await expect(page.locator('[data-v3-result]')).toHaveCount(0);
    await expect(page.locator('[data-v3-view]')).toHaveCount(0);
    await expect(page.locator('#tab-sacrality')).toBeVisible();
  });
});
