/**
 * TEST INTEGRACYJNY — prawdziwy fetch Chromium przerywany przez Stop (geminiClient.js jako moduł ES, bez wtyczki).
 * Endpoint Gemini „wisi” (route bez odpowiedzi): po abort przeglądarka zrywa połączenie (requestfailed),
 * a kolejne zadania nie wychodzą.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const ROOT = path.resolve(__dirname, '../../..');
const ORIGIN = 'https://kz-test.local';
const GEMINI = 'https://generativelanguage.googleapis.com/**';

async function boot(page: any, hold: boolean) {
  const sent: string[] = [];
  const failed: string[] = [];
  page.on('request', (r: any) => { if (r.url().includes('generativelanguage')) sent.push(r.url()); });
  page.on('requestfailed', (r: any) => { if (r.url().includes('generativelanguage')) failed.push(r.failure()?.errorText || ''); });
  await page.route(`${ORIGIN}/**`, (route: any) => {
    const u = new URL(route.request().url());
    if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body>kz</body></html>' });
    return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'extension', u.pathname)) });
  });
  await page.route(GEMINI, async (route: any) => {
    if (hold) return; // nigdy nie odpowiada: tylko Stop albo limit czasu to kończy
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":1}' }] } }] }) });
  });
  await page.goto(`${ORIGIN}/`);
  await page.evaluate(async () => {
    const G = await import('/services/geminiClient.js');
    const w = window as any;
    w.G = G;
    w.ctrl = new AbortController();
    const tasks = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ indexId: id, systemInstruction: 's', prompt: 'p', responseSchema: { type: 'OBJECT' } }));
    w.run = G.runTasksWithConcurrency(tasks, 'k', 2, null, null, w.ctrl.signal)
      .then((r: any) => ({ ok: true, r }), (e: any) => ({ ok: false, aborted: G.isUserAbort(e), msg: e.message }));
  });
  return { sent, failed };
}

test.describe('Integracja: Stop zrywa prawdziwe połączenie fetch z Gemini', () => {
  test('abort w trakcie: oba wiszące zapytania zerwane, kolejne 4 zadania nie wychodzą', async ({ page }) => {
    const net = await boot(page, true);
    await expect.poll(() => net.sent.length).toBe(2);
    await page.evaluate(() => (window as any).ctrl.abort());
    const res = await page.evaluate(() => (window as any).run);
    expect(res).toMatchObject({ ok: false, aborted: true });
    await expect.poll(() => net.failed.length).toBe(2);
    expect(net.failed.every((e) => /ABORTED/i.test(e))).toBe(true);
    await page.waitForTimeout(300);
    expect(net.sent.length).toBe(2);
  });

  test('negatywny: bez Stop wszystkie 6 zadań przechodzi i nic nie jest zrywane', async ({ page }) => {
    const net = await boot(page, false);
    const res = await page.evaluate(() => (window as any).run);
    expect(res).toMatchObject({ ok: true, r: { ok: 1 } });
    expect(net.sent.length).toBe(6);
    expect(net.failed.length).toBe(0);
  });
});
