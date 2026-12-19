/**
 * E2E (szczyt piramidy) — Stop analizy i wynik zachowany do odświeżenia strony, w prawdziwej wtyczce
 * (tryb bezpośredni: service worker → Gemini). Gemini mockowany jak w v3-engine.spec.ts, ale z „zaworem”:
 * zapytania mogą wisieć, dopóki test ich nie puści, więc da się kliknąć Stop w trakcie.
 * Dowód z sieci: po Stop zapytania do Gemini kończą się błędem net::ERR_ABORTED (zerwane w SW),
 * a ponowne otwarcie panelu nie wysyła żadnego nowego zapytania.
 */
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
import { test, expect } from '../fixtures/extension.fixture';
import { PAGE_URL, pageHtml, geminiBody } from '../fixtures/v3-setup';

const GEMINI = 'https://generativelanguage.googleapis.com/**';
const SHOTS = process.env.STOP_SHOTS_DIR || '';

type Net = { log: any[]; sent: string[]; failed: { url: string; error: string }[]; hold: boolean; status: number; release: () => void };

async function prepare(context: any, page: any, opts: { hold?: boolean; status?: number } = {}): Promise<Net> {
  let sw = context.serviceWorkers()[0];
  if (!sw) sw = await context.waitForEvent('serviceworker');
  await sw.evaluate(() => new Promise<void>((r) => (globalThis as any).chrome.storage.local.set(
    { apiKey: 'test-key' }, () => r())));
  const waiting: Array<() => void> = [];
  const net: Net = {
    log: [], sent: [], failed: [], hold: Boolean(opts.hold), status: opts.status || 200,
    release() { net.hold = false; while (waiting.length) waiting.shift()!(); },
  };
  const t0 = Date.now();
  const short = (u: string) => u.replace(/\?key=.*/, '').replace('https://generativelanguage.googleapis.com/v1beta/models/', '');
  context.on('request', (r: any) => {
    if (!r.url().startsWith('https://generativelanguage.googleapis.com/')) return;
    net.sent.push(r.url());
    net.log.push({ ms: Date.now() - t0, event: 'request', fromServiceWorker: Boolean(r.serviceWorker()), url: short(r.url()) });
  });
  context.on('requestfailed', (r: any) => {
    if (!r.url().startsWith('https://generativelanguage.googleapis.com/')) return;
    net.failed.push({ url: r.url(), error: r.failure()?.errorText || '' });
    net.log.push({ ms: Date.now() - t0, event: 'requestfailed', error: r.failure()?.errorText || '', url: short(r.url()) });
  });
  context.on('requestfinished', (r: any) => {
    if (!r.url().startsWith('https://generativelanguage.googleapis.com/')) return;
    net.log.push({ ms: Date.now() - t0, event: 'requestfinished', url: short(r.url()) });
  });
  await context.route(GEMINI, async (route: any) => {
    if (net.hold) await new Promise<void>((r) => waiting.push(r));
    const body = JSON.parse(route.request().postData() || '{}');
    const res = net.status === 200
      ? { status: 200, contentType: 'application/json', body: JSON.stringify(geminiBody(body)) }
      : { status: net.status, contentType: 'application/json', body: JSON.stringify({ error: { message: 'API key not valid' } }) };
    await route.fulfill(res).catch(() => { /* zapytanie zerwane przez Stop */ });
  });
  await page.route(PAGE_URL, (route: any) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: pageHtml() }));
  await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded' });
  return net;
}

const head = (page: any) => page.locator('#koneczny-trigger');
const pill = (page: any) => page.locator('#koneczny-fab-action');
const dashboard = (page: any) => page.locator('.koneczny-dashboard');

async function shot(page: any, name: string) {
  if (!SHOTS) return;
  await page.waitForTimeout(450); // animacja otwierania/zamykania panelu
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

/** Dziennik sieci dla PR: kolejność zapytań do Gemini i zerwań (tylko z STOP_SHOTS_DIR). */
function saveNetLog(name: string, net: Net) {
  if (!SHOTS) return;
  require('fs').writeFileSync(`${SHOTS}/${name}.json`, JSON.stringify(net.log, null, 2));
}

async function runToDone(page: any) {
  await head(page).click();
  await expect(dashboard(page)).toBeVisible({ timeout: 30000 });
  await expect(head(page)).toHaveAttribute('data-state', 'done');
}

test.describe('E2E: Stop analizy i wynik zachowany do odświeżenia', () => {
  test('Stop zrywa trwające zapytania do Gemini w service workerze, nie wysyła kolejnych, a „Uruchom ponownie” działa jednym kliknięciem', async ({ context, page }) => {
    const net = await prepare(context, page, { hold: true });
    await shot(page, '1-brak-wyniku');
    await expect(head(page)).toHaveAttribute('data-state', 'idle');
    await expect(head(page)).toHaveAttribute('data-costs-tokens', 'true');
    await head(page).click();
    await expect(head(page)).toHaveAttribute('data-state', 'running');
    await expect(pill(page)).toBeVisible();
    await expect(pill(page)).toHaveAttribute('data-action', 'stop');
    await expect(page.locator('#koneczny-stop-btn')).toBeVisible();
    await expect.poll(() => net.sent.length).toBeGreaterThan(0);
    // panel pokazuje 7 zapytań (po jednym na wyznacznik); wysłane są „w toku”, żadne nie jest gotowe
    const tasks = page.locator('.kz-task');
    await expect(tasks).toHaveCount(7);
    await expect.poll(() => page.locator('.kz-task[data-state="run"]').count()).toBe(net.sent.length);
    await expect(page.locator('.kz-task[data-state="done"]')).toHaveCount(0);
    await expect(page.locator('#kz-prog-q')).toHaveText('0 / 131 pytań');
    // zmiana zdania profesora (krótkie / długie) nie przesuwa paska postępu ani przycisku Stop (Paweł 2026-12-19)
    const stopY = async () => (await page.locator('#koneczny-stop-btn').boundingBox())!.y;
    const label = page.locator('#loader-label-text');
    await page.waitForTimeout(400); // panel kończy animację otwarcia (transform)
    await label.evaluate((el: Element) => { el.textContent = 'Diagnozuję historyzm...'; });
    const yShort = await stopY();
    await label.evaluate((el: Element) => { el.textContent = 'Sprawdzam, czy prawo traktowane jest jako odkrywane czy wymyślane, a do tego jeszcze bardzo długie zdanie...'; });
    expect(await stopY()).toBe(yShort);
    await page.waitForTimeout(300);
    await shot(page, '2-analiza-w-toku');
    await expect(page.locator('[data-run-bar]')).toHaveScreenshot('pasek-analiza-w-toku.png',
      { maxDiffPixelRatio: 0.01, animations: 'disabled', caret: 'hide' });
    const inFlight = net.sent.length;
    // konsola zapytań (runda 5C): wiersz „w toku” na każde wysłane zapytanie
    await expect(page.locator('#kz-console')).toBeVisible();
    await expect(page.locator('.kz-con-rows .kz-con-row[data-req-status="…"]')).toHaveCount(inFlight);
    await expect(page.locator('#kz-con-stats')).toContainText(new RegExp(`^${inFlight} zapyta(nie|nia|ń)`));

    net.log.push({ event: 'KLIK STOP' });
    await pill(page).click();
    await expect(page.locator('[data-state-view="stopped"]')).toBeVisible();
    await expect(head(page)).toHaveAttribute('data-state', 'stopped');
    // każde wiszące zapytanie zostało zerwane przez AbortController w SW
    await expect.poll(() => net.failed.length, { timeout: 5000 }).toBe(inFlight);
    // negatywny: po Stop w konsoli nie zostaje nic „w toku”
    await expect(page.locator('.kz-con-rows .kz-con-row[data-req-status="stop"]')).toHaveCount(inFlight);
    await expect(page.locator('.kz-con-rows .kz-con-row[data-req-status="…"]')).toHaveCount(0);
    expect(net.failed.every((f) => /ABORTED|aborted|cancel/i.test(f.error))).toBe(true);
    // puszczamy zawór: nic nowego nie wychodzi (SW nie wysyła kolejnych zadań)
    net.release();
    await page.waitForTimeout(1500);
    expect(net.sent.length).toBe(inFlight);
    await shot(page, '3-zatrzymano');
    // visual regression karty „Analiza zatrzymana” w zwykłej (nie pełnoekranowej) szerokości panelu
    await page.waitForTimeout(450);
    await expect(page.locator('[data-state-view="stopped"]')).toHaveScreenshot('stan-zatrzymano.png',
      { maxDiffPixelRatio: 0.01, animations: 'disabled', caret: 'hide', mask: [page.locator('[data-state-view="stopped"] > div').first()] });
    // negatywny: zmiana języka po Stop nie pokazuje starego wyniku ani nie wysyła zapytań
    await page.locator('#koneczny-lang-header').click();
    await expect(page.locator('[data-state-view="stopped"] h3')).toContainText('Analysis stopped');
    await page.locator('#koneczny-lang-header').click();
    await expect(page.locator('[data-state-view="stopped"] h3')).toContainText('Analiza zatrzymana');
    expect(net.sent.length).toBe(inFlight);
    // przy otwartym panelu „Uruchom ponownie” jest tylko w panelu; po zamknięciu panelu pojawia się obok głowy
    await expect(pill(page)).toBeHidden();
    await page.locator('#koneczny-close').click();
    await expect(pill(page)).toHaveAttribute('data-action', 'restart');
    await expect(pill(page)).toBeVisible();
    await shot(page, '3b-zatrzymano-panel-zamkniety');
    await head(page).click();
    await page.waitForTimeout(500);
    expect(net.sent.length).toBe(inFlight); // samo otwarcie po Stop nic nie wysyła
    net.log.push({ event: 'KLIK URUCHOM PONOWNIE' });

    // ponowne uruchomienie jednym kliknięciem
    await page.locator('#koneczny-restart-btn').click();
    await expect(dashboard(page)).toBeVisible({ timeout: 30000 });
    await expect(head(page)).toHaveAttribute('data-state', 'done');
    expect(net.sent.length).toBeGreaterThan(inFlight);
    saveNetLog('siec-stop', net);
  });

  test('zamknięcie panelu krzyżykiem i głową, popup wtyczki: ponowne otwarcie pokazuje zapisany wynik bez żadnego zapytania', async ({ context, page, extensionId }) => {
    const net = await prepare(context, page);
    await runToDone(page);
    await expect(page.locator('[data-result-bar]')).toContainText('Wynik z');
    await shot(page, '4-wynik-gotowy');
    const after = net.sent.length;
    expect(after).toBeGreaterThan(0);

    net.log.push({ event: 'ZAMKNIĘCIE KRZYŻYKIEM' });
    await page.locator('#koneczny-close').click();
    await expect(page.locator('#koneczny-panel')).not.toHaveClass(/open/);
    await expect(head(page)).toHaveAttribute('data-costs-tokens', 'false');
    await shot(page, '5-wynik-po-zamknieciu');
    net.log.push({ event: 'PONOWNE OTWARCIE GŁOWĄ' });
    await head(page).click();
    await expect(dashboard(page)).toBeVisible();
    // zamknięcie głową i otwarcie popupu wtyczki
    await head(page).click();
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await popup.close();
    await page.bringToFront();
    await head(page).click();
    await expect(dashboard(page)).toBeVisible();
    await page.waitForTimeout(1000);
    expect(net.sent.length).toBe(after);

    // świadoma nowa analiza
    net.log.push({ event: 'KLIK ANALIZUJ PONOWNIE' });
    await page.locator('#koneczny-reanalyze-btn').click();
    await expect(head(page)).toHaveAttribute('data-state', 'running');
    await expect(head(page)).toHaveAttribute('data-state', 'done', { timeout: 30000 });
    expect(net.sent.length).toBeGreaterThan(after);
    saveNetLog('siec-ponowne-otwarcie', net);
  });

  test('konsola zapytań: wiersz na każde wysłanie, suma tokenów i przeczytanych stron, po wyniku zwinięta do jednej linii (Paweł 2026-12-19)', async ({ context, page }) => {
    const net = await prepare(context, page);
    await runToDone(page);
    const n = net.sent.length;
    await expect(page.locator('.kz-con-rows .kz-con-row')).toHaveCount(n);
    await expect(page.locator('.kz-con-rows .kz-con-row[data-req-status="200"]')).toHaveCount(n);
    const txt = (await page.locator('#kz-con-stats').textContent()) || '';
    const pages = Number((txt.match(/≈ (\d+) str/) || [])[1]);
    const pl = (k: number, one: string, few: string, many: string) => (k === 1 ? one : [2, 3, 4].includes(k % 10) && ![12, 13, 14].includes(k % 100) ? few : many);
    expect(pages).toBeGreaterThan(0);
    const fmt = (x: number) => x.toLocaleString('pl-PL');
    expect(txt).toContain(`${n} ${pl(n, 'zapytanie', 'zapytania', 'zapytań')}`);
    expect(txt).toContain(`przeczytane ${n}× = ${fmt(n * pages)} ${pl(n * pages, 'strona', 'strony', 'stron')}`);
    expect(txt).toContain(`↑ ${fmt(n * 1000)} (z cache ${fmt(n * 600)}) ↓ ${fmt(n * 50)} tok.`);
    // po wyniku: tylko linia z sumą; klik rozwija tabelę
    await expect(page.locator('#kz-con-body')).toBeHidden();
    await page.locator('#kz-con-toggle').click();
    await expect(page.locator('#kz-con-body')).toBeVisible();
    await expect(page.locator('#kz-con-toggle')).toHaveAttribute('aria-expanded', 'true');
    // negatywny: rozwinięta konsola nie poszerza panelu (brak przewijania w bok)
    const over = await page.evaluate(() => {
      const p = document.getElementById('koneczny-extension-root')!.shadowRoot!.getElementById('koneczny-panel')!;
      return p.scrollWidth - p.clientWidth;
    });
    expect(over).toBe(0);
    await shot(page, '8-konsola-po-wyniku');
  });

  test('Stop w trakcie „Analizuj ponownie”: poprzedni wynik da się pokazać jednym kliknięciem bez zapytań', async ({ context, page }) => {
    const net = await prepare(context, page);
    await runToDone(page);
    const firstInfo = await page.locator('#koneczny-result-info').textContent();
    net.hold = true;
    const before = net.sent.length;
    await page.locator('#koneczny-reanalyze-btn').click();
    await expect.poll(() => net.sent.length).toBeGreaterThan(before);
    await page.locator('#koneczny-stop-btn').click();
    await expect(page.locator('[data-state-view="stopped"]')).toBeVisible();
    await expect(page.locator('#koneczny-show-prev-btn')).toBeVisible();
    await shot(page, '7-zatrzymano-z-poprzednim-wynikiem');
    net.release();
    await page.waitForTimeout(800);
    const afterStop = net.sent.length;
    await page.locator('#koneczny-show-prev-btn').click();
    await expect(dashboard(page)).toBeVisible();
    await expect(head(page)).toHaveAttribute('data-state', 'done');
    await expect(page.locator('#koneczny-result-info')).toHaveText(firstInfo!);
    await page.waitForTimeout(500);
    expect(net.sent.length).toBe(afterStop);
  });

  test('odświeżenie strony kasuje zapisany wynik: następne kliknięcie głowy to nowa analiza', async ({ context, page }) => {
    const net = await prepare(context, page);
    await runToDone(page);
    const after = net.sent.length;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(head(page)).toHaveAttribute('data-state', 'idle');
    await expect(head(page)).toHaveAttribute('data-costs-tokens', 'true');
    await runToDone(page);
    expect(net.sent.length).toBeGreaterThan(after);
  });

  test('negatywny: kliknięcia głowy w trakcie analizy (zamknij/otwórz) nie odpalają drugiej analizy', async ({ context, page }) => {
    const starts: string[] = [];
    page.on('console', (m: any) => { if (m.text().includes('[Koneczny SW] Start analizy')) starts.push(m.text()); });
    const net = await prepare(context, page, { hold: true });
    await head(page).click();
    await expect.poll(() => net.sent.length).toBeGreaterThan(0);
    await head(page).click(); // chowa panel
    await expect(page.locator('#koneczny-panel')).not.toHaveClass(/open/);
    await expect(pill(page)).toHaveAttribute('data-action', 'stop');
    await head(page).click(); // pokazuje panel, bez nowej analizy
    await expect(page.locator('#koneczny-stop-btn')).toBeVisible();
    expect(starts.length).toBe(1);
    net.release();
    await expect(dashboard(page)).toBeVisible({ timeout: 30000 });
    expect(starts.length).toBe(1);
  });

  test('negatywny: odświeżenie strony w trakcie analizy zrywa zapytania do Gemini (port rozłączony)', async ({ context, page }) => {
    const net = await prepare(context, page, { hold: true });
    await head(page).click();
    await expect.poll(() => net.sent.length).toBeGreaterThan(0);
    await page.waitForTimeout(300);
    const inFlight = net.sent.length;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect.poll(() => net.failed.length, { timeout: 5000 }).toBe(inFlight);
    net.release();
    await page.waitForTimeout(1500);
    expect(net.sent.length).toBe(inFlight);
  });

  test('negatywny: błąd Gemini → stan błędu, ponowne otwarcie panelu nie wysyła zapytań, „Spróbuj ponownie” wysyła', async ({ context, page }) => {
    const net = await prepare(context, page, { status: 403 });
    await head(page).click();
    await expect(page.locator('#retry-analysis-btn')).toBeVisible({ timeout: 30000 });
    await expect(head(page)).toHaveAttribute('data-state', 'error');
    await expect(page.locator('#koneczny-fab-badge')).toHaveAttribute('data-badge', 'error');
    await shot(page, '6-blad');
    const after = net.sent.length;
    await page.locator('#koneczny-close').click();
    await head(page).click();
    await expect(page.locator('#retry-analysis-btn')).toBeVisible();
    await page.waitForTimeout(800);
    expect(net.sent.length).toBe(after);
    net.status = 200;
    await page.locator('#retry-analysis-btn').click();
    await expect(dashboard(page)).toBeVisible({ timeout: 30000 });
    expect(net.sent.length).toBeGreaterThan(after);
  });
});
