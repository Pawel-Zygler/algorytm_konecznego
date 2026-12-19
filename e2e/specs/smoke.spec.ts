/**
 * Smoke: wtyczka się ładuje, analiza otwiera panel z werdyktem v3 i widokiem odpowiedzi,
 * działają kontrolki nagłówka (eksport JSON, licznik czasu, pełny ekran, język).
 * Wynik analizy podstawiony w service workerze (mockAnalyzeResult), liczony prawdziwym klasyfikatorem v3.
 */
import { test, expect, mockHtmlFixture, mockAnalyzeResult } from '../fixtures/extension.fixture';
import { v3Result } from '../fixtures/v3-setup';

const WIKI = 'https://pl.wikipedia.org/wiki/Polska';

async function openWithResult(page: any, partyId = 'kkp', delayMs = 0) {
  await mockHtmlFixture(page, WIKI, 'mock_polska.html');
  await mockAnalyzeResult(page, v3Result(partyId), delayMs);
  await page.goto(WIKI, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const trigger = page.locator('#koneczny-trigger');
  await expect(trigger).toBeVisible({ timeout: 15000 });
  await trigger.click();
}

test.describe('Smoke: wtyczka i dashboard v3', () => {
  test('Krok 1: wtyczka się ładuje, portret Konecznego jest na stronie', async ({ page }) => {
    await mockHtmlFixture(page, WIKI, 'mock_polska.html');
    await page.goto(WIKI, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await expect(page.locator('#koneczny-extension-root')).toBeAttached({ timeout: 15000 });
    await expect(page.locator('#koneczny-trigger')).toBeVisible({ timeout: 10000 });
  });

  test('Krok 2: analiza otwiera panel z werdyktem v3 i widokiem odpowiedzi', async ({ page }) => {
    await openWithResult(page, 'kkp');
    await expect(page.locator('#koneczny-panel')).toHaveClass(/open/, { timeout: 10000 });
    const verdict = page.locator('.koneczny-dashboard .koneczny-verdict');
    await expect(verdict).toBeVisible({ timeout: 15000 });
    await expect(verdict).toHaveAttribute('data-key', 'latin');
    await expect(verdict).toHaveAttribute('data-status', 'partial');
    await expect(verdict).toContainText('łacińska');
    await expect(verdict).toContainText('częściowa');
    await expect(verdict).toContainText(/Odpowiedzi z cytatem: \d+ z 131/);
    await expect(verdict.locator('.koneczny-verdict-veto')).toHaveCount(0);
    await expect(page.locator('[data-v3-view]')).toBeVisible();
    await expect(page.locator('[data-v3-view] .kv3-bead')).toHaveCount(131);
  });

  test('Krok 3: nagłówek — eksport JSON z werdyktem v3, licznik czasu, pełny ekran', async ({ page }) => {
    await openWithResult(page, 'pis');
    await expect(page.locator('.koneczny-verdict')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#koneczny-header-timer')).toHaveText(/^\d+,\d s$/);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#koneczny-download-header').click(),
    ]);
    const json = JSON.parse(require('fs').readFileSync(await download.path(), 'utf8'));
    expect(download.suggestedFilename()).toMatch(/^koneczny_.*\.json$/);
    expect(json.werdykt.cywilizacja).toBe('mixed');
    expect(json.werdykt.przewaga).toBe('latin');
    expect(json.werdykt.złamane_weta.map((v: any) => v.id).sort()).toEqual(['ET-01', 'ET-19', 'QX-07']);
    expect(json.odpowiedzi_tekstu['QX-07'].odp).toBe('P');
    // negatywny: eksport bez pól dawnego dashboardu
    for (const k of ['klasyfikacja_dashboard', 'surowe_oceny_indeksów', 'kategorie_pięciomianu_quincunx']) expect(json[k]).toBeUndefined();
    expect(json.pełne_dane_wynikowe.raw_ratings).toBeUndefined();

    const fullscreenBtn = page.locator('#koneczny-fullscreen-header');
    const panel = page.locator('#koneczny-panel');
    await expect(fullscreenBtn).toContainText('Pełny ekran');
    await fullscreenBtn.click();
    await expect(panel).toHaveClass(/fullscreen/);
    await expect(fullscreenBtn).toContainText('Zwiń ekran');
    await page.keyboard.press('Escape');
    await expect(panel).not.toHaveClass(/fullscreen/);
  });

  test('Krok 4: przełącznik języka zmienia nagłówek i etykiety werdyktu', async ({ page }) => {
    await openWithResult(page, 'pis');
    const langBtn = page.locator('#koneczny-lang-header');
    const verdict = page.locator('.koneczny-verdict');
    await expect(verdict).toContainText('Cywilizacja');
    await expect(verdict).toContainText('Złamane weta');
    await langBtn.click();
    await expect(langBtn.locator('#lang-btn-text')).toContainText('PL');
    await expect(page.locator('.header-title')).toContainText('Koneczny Algorithm Analysis');
    await expect(page.locator('#koneczny-download-header')).toContainText('Export JSON');
    await expect(verdict).toContainText('Civilization');
    await expect(verdict).toContainText('Broken vetoes');
    await expect(page.locator('[data-v3-view]')).toBeVisible();
    await langBtn.click();
    await expect(page.locator('.header-title')).toContainText('Analiza Algorytmem Konecznego');
    await expect(verdict).toContainText('Cywilizacja');
  });

  test('Krok 5: zmiana języka w trakcie analizy nie przerywa ładowania i nie wstawia pustego dashboardu', async ({ page }) => {
    await openWithResult(page, 'pis', 1200);
    const loader = page.locator('.loader');
    await expect(loader).toBeVisible({ timeout: 5000 });
    await page.locator('#koneczny-lang-header').click();
    await expect(loader).toBeVisible();
    await expect(page.locator('.koneczny-dashboard')).not.toBeVisible();
    await expect(page.locator('.koneczny-verdict')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.koneczny-verdict')).toContainText('Civilization');
  });

  test('negatywny: wynik bez części v3 (np. z dawnej wersji) pokazuje komunikat zamiast pustego dashboardu', async ({ page }) => {
    await mockHtmlFixture(page, WIKI, 'mock_polska.html');
    await mockAnalyzeResult(page, { primary_civilization: 'Łacińska', raw_ratings: { sacrality_scores: {} } });
    await page.goto(WIKI, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('#koneczny-trigger').click();
    await expect(page.locator('[data-state-view="error"]')).toContainText('Brak wyniku analizy');
    await expect(page.locator('.koneczny-dashboard')).toHaveCount(0);
  });
});
