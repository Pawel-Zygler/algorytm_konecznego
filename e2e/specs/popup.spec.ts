/**
 * E2E — popup wtyczki: tylko klucz API i ustawienia głowy, bez przełącznika wersji algorytmu
 * i bez dawnych trybów analizy; dawne ustawienia w storage go nie psują.
 */
import { test, expect } from '../fixtures/extension.fixture';

test.describe('E2E: popup wtyczki', () => {
  test('popup: klucz API, głowa Konecznego i wersja; zapis klucza działa', async ({ context, extensionId }) => {
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(popup.locator('#apiKey')).toBeVisible();
    await expect(popup.locator('#showFab')).toBeChecked();
    await expect(popup.locator('#versionTag')).toHaveText(/^v3\./);
    await popup.locator('#apiKey').fill('AIza-test');
    await popup.locator('#saveBtn').click();
    await expect(popup.locator('#statusText')).toHaveText('Tryb Chrome (gotowy)');
    const saved = await popup.evaluate(() => new Promise((r) => (globalThis as any).chrome.storage.local.get(null, r)));
    expect(Object.keys(saved as object).sort()).toEqual(['apiKey']);
  });

  test('negatywny: brak przełącznika wersji, zakładek trybów i listy indeksów', async ({ context, extensionId }) => {
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(popup.locator('#apiKey')).toBeVisible();
    for (const sel of ['#modelVersion', '#btnTabMantis', '#btnTabLite', '#btnTabFull', 'input[name="selectedIndices"]', '#selectAllBtn', '.tab-nav']) {
      await expect(popup.locator(sel), sel).toHaveCount(0);
    }
    await expect(popup.locator('body')).not.toContainText(/Mantis|Pareto|28 Indeksów|Wersja algorytmu/);
  });

  test('negatywny: dawne ustawienia w storage nie psują popupu (klucz API widoczny, zapis działa)', async ({ context, extensionId }) => {
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await popup.evaluate(() => new Promise<void>((r) => (globalThis as any).chrome.storage.local.set(
      { apiKey: 'AIza-stary', modelVersion: 'v2', analysisMode: 'full', selectedIndices: 'śmieci' }, () => r())));
    await popup.reload();
    await expect(popup.locator('#apiKey')).toHaveValue('AIza-stary');
    await expect(popup.locator('#statusText')).toHaveText('Tryb Chrome (gotowy)');
    await popup.locator('#saveBtn').click();
    await expect(popup.locator('#saveBtn')).toHaveText('Zapisano!');
  });
});
