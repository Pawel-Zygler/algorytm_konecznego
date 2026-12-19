/**
 * Wspólne przygotowanie e2e v3: strona z cytatami PiS, Gemini zastąpiony odpowiedziami z fikstury,
 * wtyczka w trybie bezpośrednim. Używane przez v3-engine.spec.ts i v3-visual.spec.ts.
 * Wymaga process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1' ustawionego w pliku testu przed importami.
 */
import { expect } from './extension.fixture';
import path from 'path';
import fs from 'fs';

const ROOT = path.resolve(__dirname, '../..');
export const PIS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/v3/partie.json'), 'utf8'))
  .przypadki.find((p: any) => p.id === 'pis').odpowiedzi;
export const PAGE_URL = 'https://example.org/program-testowy';

export function pageHtml() {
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
export function geminiBody(reqBody: any) {
  const props = reqBody?.generationConfig?.responseSchema?.properties || {};
  const out: Record<string, any> = {};
  for (const k of Object.keys(props)) {
    const id = k.replace('_', '-');
    if (/^[A-Z]{2}_\d{2}$/.test(k)) out[k] = PIS[id] || { odp: '?' };
  }
  return { candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] };
}

export async function setup(context: any, page: any, modelVersion: string) {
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

