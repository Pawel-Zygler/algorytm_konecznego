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
  test('v3: karta v3 pokazuje mieszankę z przewagą łacińskiej i trzy złamane weta PiS', async ({ context, page }) => {
    await setup(context, page, 'v3');
    const card = page.locator('[data-v3-result]');
    await expect(card).toHaveAttribute('data-key', 'mixed');
    await expect(card).toHaveAttribute('data-status', 'mixed');
    await expect(page.locator('[data-v3-dominant]')).toContainText('łacińskiej');
    for (const id of ['QX-07', 'ET-19', 'ET-01']) {
      await expect(page.locator(`.v3-veto[data-id="${id}"][data-civ="latin"]`)).toHaveCount(1);
    }
    await expect(page.locator('.v3-cell[data-id="QX-07"]')).toHaveAttribute('data-answer', 'P');
    // Kolejność (Paweł 2026-12-09): najpierw dashboard v2, pod nim karta v3
    const order = await page.locator('.koneczny-dashboard').evaluate((dash: Element) => {
      const v3 = dash.parentElement!.querySelector('.koneczny-v3-card')!;
      return dash.compareDocumentPosition(v3) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    expect(order).toBeTruthy();
    if (process.env.V3_SHOT) {
      await page.locator('.koneczny-v3-card').scrollIntoViewIfNeeded();
      await page.locator('.koneczny-v3-card').evaluate((el: Element) => el.scrollIntoView({ block: 'center' }));
      await page.screenshot({ path: process.env.V3_SHOT });
    }
  });

  test('negatywny: tryb „both” liczy v3 w tle, ale karty v3 nie pokazuje', async ({ context, page }) => {
    const logs: string[] = [];
    page.on('console', (m: any) => logs.push(m.text()));
    await setup(context, page, 'both');
    expect(logs.some((l) => l.includes('[v3] Wynik: mixed (mixed)'))).toBe(true);
    await expect(page.locator('[data-v3-result]')).toHaveCount(0);
  });
});
