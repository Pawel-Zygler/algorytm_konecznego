/**
 * E2E — źródła per dział i kolejka działów (Paweł 2026-12-19, makieta G), w prawdziwej wtyczce:
 * głowa otwiera widok działów bez zapytań, dział dostaje własne źródła (link do PDF / strony), przycisk działu
 * zmienia się w miejscu (Zapisz → Start / Do kolejki → W kolejce → Analizuje… → „N z M z cytatem”),
 * najwyżej 2 działy naraz, gotowy dział da się przeczytać w trakcie, po 7 działach panel sam pokazuje wynik
 * z kolumną źródeł. Gemini i źródła mockowane w service workerze (context.route).
 * Dowód cache: każde zapytanie zaczyna się tą samą częścią (ta strona), źródło użyte w dwóch działach jest pobierane raz.
 */
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
import { test, expect } from '../fixtures/extension.fixture';
import { pageHtml, geminiBody, schemaKeys } from '../fixtures/v3-setup';

const PAGE = 'https://example.org/polska';
const KRO = 'https://api.sejm.gov.pl/eli/acts/DU/2026/236/text.pdf';
const KONST = 'https://api.sejm.gov.pl/eli/acts/DU/1997/483/text.pdf';
const HTML_SRC = 'https://example.org/zrodlo-rodzina';
const SRC_QUOTE = 'Rodzina testowa trwa przez pokolenia i dziedziczy ziemię po przodkach';
const FAKE_PDF = '%PDF-1.4\n1 0 obj << /Type /Pages /Kids [] /Count 3 >> endobj\n%%EOF';

type Net = { bodies: any[]; src: Record<string, number>; hold: boolean; pass?: (b: any) => boolean; release: () => void };

async function prepare(context: any, page: any, opts: { hold?: boolean } = {}): Promise<Net> {
  let sw = context.serviceWorkers()[0];
  if (!sw) sw = await context.waitForEvent('serviceworker');
  await sw.evaluate(() => new Promise<void>((r) => (globalThis as any).chrome.storage.local.set({ apiKey: 'test-key' }, () => r())));
  const waiting: Array<() => void> = [];
  const net: Net = { bodies: [], src: {}, hold: Boolean(opts.hold), release() { net.hold = false; while (waiting.length) waiting.shift()!(); } };
  await context.route('https://generativelanguage.googleapis.com/**', async (route: any) => {
    const body = JSON.parse(route.request().postData() || '{}');
    net.bodies.push(body);
    if (net.hold && !(net.pass && net.pass(body))) await new Promise<void>((r) => waiting.push(r));
    const res = geminiBody(body);
    // Trójprawo ze źródłem HTML: TP-13 cytuje tylko źródło (nie stronę)
    if (schemaKeys(body).includes('TP_13') && JSON.stringify(body).includes(SRC_QUOTE)) {
      const out = JSON.parse(res.candidates[0].content.parts[0].text);
      out.TP_13 = { odp: 'T', cytat: SRC_QUOTE, strona: '—', zrodlo: 1 };
      res.candidates[0].content.parts[0].text = JSON.stringify(out);
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(res) }).catch(() => {});
  });
  const count = (u: string) => { net.src[u] = (net.src[u] || 0) + 1; };
  await context.route('https://api.sejm.gov.pl/**', async (route: any) => {
    count(route.request().url());
    await route.fulfill({ status: 200, contentType: 'application/pdf', body: FAKE_PDF });
  });
  await context.route(HTML_SRC, async (route: any) => {
    count(HTML_SRC);
    await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: `<html><body><nav>menu</nav><article><p>${SRC_QUOTE}.</p><p>Dalszy opis obyczajów rodzinnych w kraju.</p></article></body></html>` });
  });
  await page.route(PAGE, (route: any) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8',
    body: pageHtml().replace('<title>Program testowy</title>', '<title>Polska – Wikipedia, wolna encyklopedia</title>') }));
  await page.goto(PAGE, { waitUntil: 'domcontentloaded' });
  return net;
}

const SHOTS = process.env.ZRODLA_SHOTS_DIR || '';
async function shot(page: any, name: string) {
  if (!SHOTS) return;
  await page.waitForTimeout(450); // animacja panelu
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

const head = (page: any) => page.locator('#koneczny-trigger');
const sec = (page: any, p: string) => page.locator(`.kz-sec[data-sec="${p}"]`);
const btn = (page: any, p: string) => sec(page, p).locator('.kz-sec-btn');

test.describe('E2E: źródła per dział i kolejka działów (makieta G)', () => {
  test('głowa otwiera działy bez zapytań: fraza z tytułu, strona źródłowa, 7 działów z 3 sugestiami, „Pięciomian”', async ({ context, page }) => {
    const net = await prepare(context, page);
    await expect(head(page)).toHaveAttribute('data-costs-tokens', 'false');
    await head(page).click();
    await expect(page.locator('[data-list-view]')).toBeVisible();
    await expect(page.locator('.kz-sec')).toHaveCount(7);
    await expect(page.locator('.kz-sec-name')).toHaveText(['Trójprawo', 'Prawo publiczne i prywatne', 'Pięciomian', 'Etyka w życiu publicznym',
      'Supremacja sił duchowych / religia i Kościół', 'Ustrój zbiorowości', 'Stosunek do czasu']);
    await expect(page.locator('#kz-phrase')).toHaveValue('Polska');
    await expect(page.locator('.kz-page-card')).toContainText('example.org');
    for (const p of ['TP', 'PP', 'QX', 'ET', 'SD', 'US', 'CZ']) await expect(sec(page, p).locator('.kz-sug')).toHaveCount(3);
    await expect(sec(page, 'ET').locator('.kz-sug').first()).toHaveAttribute('title', /ET-19/);
    await expect(page.locator('.kz-sec-status').first()).toHaveText('czeka na źródło');
    await expect(btn(page, 'TP')).toHaveText('Zapisz');
    await expect(page.locator('#koneczny-run-all')).toHaveText('Analizuj wszystkie (7)');
    await expect(page.locator('#koneczny-stop-btn')).toHaveCount(0);
    await shot(page, '1-przed-startem');
    await page.waitForTimeout(500);
    expect(net.bodies.length).toBe(0);
    // negatywny: inna fraza = bez zmyślonych sugestii, prośba o własny link
    await page.locator('#kz-phrase').fill('Japonia');
    await page.locator('#kz-phrase').press('Tab');
    await expect(page.locator('.kz-sug')).toHaveCount(0);
    await expect(sec(page, 'TP').locator('.kz-sec-hint')).toContainText('Brak gotowych sugestii dla frazy „Japonia”');
  });

  test('dział ze źródłami: Zapisz blokuje źródła, Start wysyła jedno zapytanie [ta strona][źródła][pytania], cytat ze źródła ma jego nazwę', async ({ context, page }) => {
    const net = await prepare(context, page);
    await head(page).click();
    const tp = sec(page, 'TP');
    // negatywny: sama nazwa źródła nie wystarczy
    await tp.locator('.kz-src-input').fill('Kodeks rodzinny');
    await btn(page, 'TP').click();
    await expect(tp.locator('.kz-sec-err')).toContainText('Sama nazwa nie wystarczy');
    await expect(tp).toHaveAttribute('data-mode', 'edit');
    await tp.locator('.kz-src-input').fill(HTML_SRC);
    await tp.locator('.kz-src-input').press('Enter');
    await tp.locator('.kz-sug', { hasText: 'Kodeks rodzinny i opiekuńczy' }).click();
    await expect(tp.locator('.kz-chip-src')).toHaveCount(2);
    await expect(tp.locator('.kz-sug')).toHaveCount(2);
    await btn(page, 'TP').click(); // Zapisz
    await expect(tp).toHaveAttribute('data-mode', 'saved');
    await expect(tp.locator('.kz-sec-status')).toHaveText('gotowy do startu');
    await expect(tp.locator('.kz-lock')).toBeVisible();
    await expect(tp.locator('.kz-src-input')).toHaveCount(0);
    await expect(tp.locator('.kz-link')).toHaveText('Edytuj');
    await shot(page, '2-zapisane-zrodla');
    await expect(btn(page, 'TP')).toHaveText('Start');
    await btn(page, 'TP').click();
    await expect(tp).toHaveAttribute('data-mode', 'done', { timeout: 15000 });
    expect(net.bodies.length).toBe(1);
    const parts = net.bodies[0].contents[0].parts;
    expect(parts[0].text.startsWith('=== ŹRÓDŁO 0: TA STRONA ===')).toBe(true);
    expect(parts[1].text).toContain('=== ŹRÓDŁO 1:');
    expect(parts[1].text).toContain(SRC_QUOTE);
    expect(parts[1].text).not.toContain('menu');
    expect(parts[2].text).toContain('ŹRÓDŁO 2: Kodeks rodzinny i opiekuńczy (dokument PDF poniżej)');
    expect(parts[3].inlineData.mimeType).toBe('application/pdf');
    expect(parts[4].text).toContain('TP_01:');
    expect(parts[4].text).toContain('W polu „zrodlo”');
    expect(net.bodies[0].generationConfig.responseSchema.properties.TP_01.properties.zrodlo).toBeTruthy();
    // gotowy dział: przycisk = liczba odpowiedzi, rozwija cytaty z nazwą źródła
    await expect(btn(page, 'TP')).toHaveText(/^\d+ z 19 z cytatem ▸$/);
    await btn(page, 'TP').click();
    await expect(btn(page, 'TP')).toHaveAttribute('aria-expanded', 'true');
    const item = tp.locator('.kz-ans-item', { hasText: 'TP-13' });
    await expect(item).toContainText(SRC_QUOTE);
    await expect(item.locator('.kz-ans-src').first()).toContainText('example.org');
    await shot(page, '3-odpowiedzi-dzialu');
    // pozostałe działy czekają, nic więcej nie poszło
    await expect(sec(page, 'PP')).toHaveAttribute('data-mode', 'edit');
    expect(net.bodies.length).toBe(1);
    await expect(page.locator('#koneczny-run-all')).toHaveText('Analizuj wszystkie (6)');
  });

  test('kolejka: najwyżej 2 działy naraz, reszta „W kolejce N.”, inne działy da się edytować, Stop zostawia gotowe; ta sama strona na początku każdego zapytania, wspólne źródło pobrane raz', async ({ context, page }) => {
    const net = await prepare(context, page, { hold: true });
    net.pass = (b: any) => schemaKeys(b).includes('TP_01');
    await head(page).click();
    for (const p of ['PP', 'SD']) {
      await sec(page, p).locator('.kz-sug', { hasText: 'Konstytucja RP' }).click();
      await btn(page, p).click(); // Zapisz
    }
    await btn(page, 'TP').click(); // Zapisz bez własnych źródeł
    await btn(page, 'TP').click(); // Start
    await expect(sec(page, 'TP')).toHaveAttribute('data-mode', 'done', { timeout: 15000 });
    await expect(btn(page, 'PP')).toHaveText('Start');
    await btn(page, 'PP').click();
    await expect(sec(page, 'PP')).toHaveAttribute('data-mode', 'run');
    await expect(btn(page, 'PP')).toHaveText('Analizuje…');
    await expect(btn(page, 'PP')).toBeDisabled();
    await expect(btn(page, 'SD')).toHaveText('Do kolejki');
    await btn(page, 'SD').click();
    await expect(sec(page, 'SD')).toHaveAttribute('data-mode', 'run');
    await btn(page, 'CZ').click(); // Zapisz
    await expect(btn(page, 'CZ')).toHaveText('Do kolejki');
    await btn(page, 'CZ').click();
    await expect(sec(page, 'CZ')).toHaveAttribute('data-mode', 'queued');
    await expect(sec(page, 'CZ').locator('.kz-sec-status')).toHaveText('w kolejce · 1.');
    await expect(btn(page, 'CZ')).toHaveText('W kolejce');
    await expect(page.locator('.kz-sec[data-mode="run"]')).toHaveCount(2);
    // w trakcie: inny dział dalej edytowalny, gotowy dział da się przeczytać
    await expect(sec(page, 'QX').locator('.kz-src-input')).toBeVisible();
    await sec(page, 'QX').locator('.kz-src-input').fill('https://example.org/zdrowie');
    await btn(page, 'TP').click();
    await expect(sec(page, 'TP').locator('.kz-ans')).toBeVisible();
    await expect(sec(page, 'QX').locator('.kz-src-input')).toHaveValue('https://example.org/zdrowie');
    await expect(page.locator('#koneczny-run-all')).toHaveText('Dodaj pozostałe do kolejki (3)');
    await shot(page, '4-kolejka-w-toku');
    await expect(head(page)).toHaveAttribute('data-state', 'running');
    await expect.poll(() => net.bodies.length).toBe(3);
    // cache: ta sama pierwsza część (ta strona) w każdym zapytaniu; Konstytucja dla PP i SD pobrana raz
    const first = net.bodies.map((b) => JSON.stringify(b.contents[0].parts[0]));
    expect(new Set(first).size).toBe(1);
    expect(net.bodies.every((b) => b.systemInstruction.parts[0].text === net.bodies[0].systemInstruction.parts[0].text)).toBe(true);
    expect(net.src[KONST]).toBe(1);
    // Stop: działy w toku i kolejka wracają do „gotowy do startu”, Trójprawo zostaje
    await page.locator('#koneczny-stop-btn').click();
    await expect(head(page)).toHaveAttribute('data-state', 'stopped');
    for (const p of ['PP', 'SD', 'CZ']) await expect(sec(page, p)).toHaveAttribute('data-mode', 'saved');
    await expect(sec(page, 'TP')).toHaveAttribute('data-mode', 'done');
    await expect(page.locator('#kz-left-label')).toHaveText('Zatrzymano');
    await shot(page, '5-zatrzymano');
    const sent = net.bodies.length;
    net.release();
    await page.waitForTimeout(800);
    expect(net.bodies.length).toBe(sent);
  });

  test('7 gotowych działów → panel sam pokazuje wynik z kolumną źródeł; „Odpowiedzi ▸” wraca do działu; źródła zostają po odświeżeniu, wynik nie', async ({ context, page }) => {
    const net = await prepare(context, page);
    await head(page).click();
    await sec(page, 'TP').locator('.kz-sug', { hasText: 'Kodeks rodzinny' }).click();
    await page.locator('#koneczny-run-all').click();
    await expect(page.locator('.koneczny-dashboard')).toBeVisible({ timeout: 30000 });
    await expect(head(page)).toHaveAttribute('data-state', 'done');
    expect(net.bodies.length).toBeGreaterThanOrEqual(7);
    const tab = page.locator('[data-sources-table]');
    await expect(tab.locator('.kz-srctab-row[data-sec]')).toHaveCount(7);
    await expect(tab.locator('.kz-srctab-row[data-sec="TP"]')).toContainText('ta strona · Kodeks rodzinny i opiekuńczy');
    await expect(tab.locator('.kz-srctab-row[data-sec="QX"]')).toContainText('Pięciomian');
    await expect(tab.locator('.kz-srctab-row[data-sec="CZ"] .kz-srctab-src')).toHaveText('ta strona');
    await tab.scrollIntoViewIfNeeded();
    await shot(page, '6-wynik-ze-zrodlami');
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#koneczny-download-header').click()]);
    const json = JSON.parse(require('fs').readFileSync(await download.path(), 'utf8'));
    expect(json.pełne_dane_wynikowe.zrodla_dzialow.find((d: any) => d.dzial === 'TP').zrodla).toEqual(['ta strona', KRO]);
    await tab.locator('[data-open-sec="ET"]').click();
    await expect(page.locator('[data-list-view]')).toBeVisible();
    await expect(sec(page, 'ET').locator('.kz-ans')).toBeVisible();
    await page.locator('#koneczny-show-result').click();
    await expect(page.locator('.koneczny-dashboard')).toBeVisible();
    await page.locator('#koneczny-back-to-list').click();
    await expect(page.locator('.kz-sec[data-mode="done"]')).toHaveCount(7);
    const sent = net.bodies.length;
    // odświeżenie: wynik znika, źródła działu zostają (gotowy do startu), nic się nie wysyła
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(head(page)).toHaveAttribute('data-state', 'idle');
    await head(page).click();
    await expect(sec(page, 'TP')).toHaveAttribute('data-mode', 'saved');
    await expect(sec(page, 'TP').locator('.kz-chip-src')).toHaveText('Kodeks rodzinny i opiekuńczy');
    await expect(sec(page, 'PP')).toHaveAttribute('data-mode', 'edit');
    await page.waitForTimeout(500);
    expect(net.bodies.length).toBe(sent);
  });
});
