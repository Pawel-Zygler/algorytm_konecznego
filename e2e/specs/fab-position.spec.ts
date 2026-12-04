/**
 * E2E — przesuwanie głowy Konecznego w pionie i jej ukrywanie / przywracanie z popupu.
 */
import { test, expect } from '../fixtures/extension.fixture';

const PAGE_URL = 'https://example.org/koneczny-fab-test';

async function openTestPage(page: any) {
  await page.route(PAGE_URL, (route: any) =>
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><body><h1>Test</h1></body></html>' })
  );
  await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded' });
  const fab = page.locator('#koneczny-trigger');
  await expect(fab).toBeVisible();
  return fab;
}

test.describe('E2E: głowa Konecznego — przesuwanie i ukrywanie', () => {
  test('przeciągnięcie w górę przesuwa głowę, nie otwiera panelu i pozycja zostaje po przeładowaniu', async ({ page }) => {
    const fab = await openTestPage(page);
    const before = (await fab.boundingBox())!;

    await page.mouse.move(before.x + 26, before.y + 26);
    await page.mouse.down();
    await page.mouse.move(before.x + 26, before.y - 100, { steps: 8 });
    await page.mouse.move(before.x + 26, before.y - 274, { steps: 8 });
    await page.mouse.up();

    const after = (await fab.boundingBox())!;
    expect(before.y - after.y).toBeGreaterThan(290);
    expect(Math.abs(after.x - before.x)).toBeLessThan(2); // tylko w pionie
    await expect(page.locator('#koneczny-panel')).not.toHaveClass(/open/);

    // Porównujemy zapisaną pozycję kontenera (bez wpływu efektu hover/scale na boundingBox)
    const savedBottom = await page.evaluate(() => (document.getElementById('koneczny-extension-root') as HTMLElement).style.bottom);
    expect(parseInt(savedBottom, 10)).toBeGreaterThan(300);
    await page.mouse.move(5, 5);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(fab).toBeVisible();
    await expect.poll(() => page.evaluate(() => (document.getElementById('koneczny-extension-root') as HTMLElement).style.bottom)).toBe(savedBottom);
  });

  test('negatywny: zwykłe kliknięcie nadal otwiera panel (nie jest traktowane jak przeciąganie)', async ({ page }) => {
    const fab = await openTestPage(page);
    await fab.click();
    await expect(page.locator('#koneczny-panel')).toHaveClass(/open/);
  });

  test('ukrycie przyciskiem × i przywrócenie z popupu (również reset pozycji)', async ({ page, context, extensionId }) => {
    const fab = await openTestPage(page);
    await fab.hover();
    await page.locator('#koneczny-fab-hide').click();
    await expect(fab).toBeHidden();
    await expect(page.locator('#koneczny-fab-toast')).toContainText('ustawieniach rozszerzenia');

    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    const checkbox = popup.locator('#showFab');
    await expect(checkbox).not.toBeChecked();
    await checkbox.check();

    await page.bringToFront();
    await expect(fab).toBeVisible();

    // Reset pozycji z popupu wraca do prawego dolnego rogu
    await fab.focus();
    await page.keyboard.press('Shift+ArrowUp');
    const moved = (await fab.boundingBox())!;
    await popup.locator('#resetFabPosBtn').click();
    await expect.poll(async () => Math.round((await fab.boundingBox())!.y)).toBe(Math.round(moved.y + 80));
  });
});
