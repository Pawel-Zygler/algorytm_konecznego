/**
 * Wspólne przygotowanie e2e: strona z cytatami PiS, Gemini zastąpiony odpowiedziami z fikstury,
 * wtyczka w trybie bezpośrednim. Używane przez v3-engine.spec.ts, v3-visual.spec.ts, analysis-stop.spec.ts i smoke.spec.ts.
 * Wymaga process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1' ustawionego w pliku testu przed importami
 * (tylko przy mocku sieci Gemini; v3Result() tego nie potrzebuje).
 */
import { expect } from './extension.fixture';
import path from 'path';
import fs from 'fs';

const ROOT = path.resolve(__dirname, '../..');
const PARTIE = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/v3/partie.json'), 'utf8')).przypadki;
export const PIS = PARTIE.find((p: any) => p.id === 'pis').odpowiedzi;
export const PAGE_URL = 'https://example.org/program-testowy';

/** Klucze schematu zapytania v3 to identyfikatory stwierdzeń macierzy (TP_01, SD_11…). */
export const V3_KEY = /^[A-Z]{2}_\d{2}$/;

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

/** Klucze schematu odpowiedzi w zapytaniu do Gemini. */
export function schemaKeys(reqBody: any): string[] {
  return Object.keys(reqBody?.generationConfig?.responseSchema?.properties || {});
}

/** Odpowiedź Gemini: dla pytań v3 (klucze TP_01…) odpowiedzi PiS z danej porcji. */
export function geminiBody(reqBody: any) {
  const out: Record<string, any> = {};
  for (const k of schemaKeys(reqBody)) {
    if (V3_KEY.test(k)) out[k] = PIS[k.replace('_', '-')] || { odp: '?' };
  }
  // usageMetadata jak w prawdziwej odpowiedzi Gemini (konsola zapytań w panelu sumuje tokeny)
  return {
    candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }],
    usageMetadata: { promptTokenCount: 1000, cachedContentTokenCount: 600, candidatesTokenCount: 40, thoughtsTokenCount: 10 },
  };
}

/**
 * Gotowy wynik analizy (to, co service worker zwraca do content scriptu) dla programu partii z fikstury.
 * Liczy go prawdziwy klasyfikator v3, więc test nie ma własnej kopii werdyktu.
 */
export function v3Result(partyId = 'pis') {
  const V3 = require(path.join(ROOT, 'extension/services/konecznyModelV3.js'));
  const answers = PARTIE.find((p: any) => p.id === partyId).odpowiedzi;
  const plain: Record<string, string> = {};
  for (const [id, a] of Object.entries<any>(answers)) plain[id] = a.odp;
  return {
    v3: { result: V3.classify(plain), answers, downgraded: [] },
    source_url: PAGE_URL,
    title: 'Program testowy',
    analyzed_via: 'chrome-direct',
  };
}

/**
 * Głowa otwiera widok działów i źródeł (nic nie wysyła), „Analizuj wszystkie” puszcza 7 działów do kolejki
 * (Paweł 2026-12-19, makieta G).
 */
export async function startAll(page: any) {
  await page.locator('#koneczny-trigger').click();
  await page.locator('#koneczny-run-all').click();
}

export type GeminiLog = { keys: string[]; v3: boolean }[];

/**
 * Wtyczka z kluczem API (i opcjonalnie dawnymi ustawieniami w storage), Gemini z nagranymi odpowiedziami,
 * klik w głowę na stronie z cytatami. Zwraca dziennik zapytań do Gemini (klucze schematu każdego zapytania).
 */
export async function setup(context: any, page: any, storage: Record<string, any> = {}): Promise<GeminiLog> {
  let sw = context.serviceWorkers()[0];
  if (!sw) sw = await context.waitForEvent('serviceworker');
  await sw.evaluate((st: any) => new Promise<void>((r) => (globalThis as any).chrome.storage.local.set(
    { apiKey: 'test-key', ...st }, () => r())), storage);
  const log: GeminiLog = [];
  await context.route('https://generativelanguage.googleapis.com/**', async (route: any) => {
    const body = JSON.parse(route.request().postData() || '{}');
    const keys = schemaKeys(body);
    log.push({ keys, v3: keys.length > 0 && keys.every((k) => V3_KEY.test(k)) });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(geminiBody(body)) });
  });
  await page.route(PAGE_URL, (route: any) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: pageHtml() }));
  await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded' });
  await startAll(page);
  const dashboard = page.locator('.koneczny-dashboard');
  await expect(dashboard).toBeVisible({ timeout: 30000 });
  return log;
}
