/**
 * Visual regression wtyczki (v3): zrzuty panelu w zwykłym oknie i na pełnym ekranie (prośba Pawła 2026-12-16).
 * Wcześniej testy oglądały tylko pełny ekran, a w zwykłym panelu ścieżka diagramu była ściśnięta.
 *
 * Wzorce są per system (nazwa pliku z sufiksem platformy, np. -linux, -darwin): czcionki różnią się między systemami.
 * Brakujący wzorzec zapisuje się przy pierwszym uruchomieniu (updateSnapshots: 'missing' w playwright.config.js).
 * Świadoma zmiana wyglądu: npm run test:visual:update i commit nowych plików z e2e/specs/v3-visual.spec.ts-snapshots/.
 */
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
import { test, expect } from '../fixtures/extension.fixture';
import { setup } from '../fixtures/v3-setup';

const SHOT = { maxDiffPixelRatio: 0.01, animations: 'disabled' as const, caret: 'hide' as const };

/**
 * Zrzut tego, co użytkownik widzi w panelu po przewinięciu do elementu (panel przewija się w środku,
 * więc zrzut samego elementu ucinałby część poza widokiem panelu).
 */
async function shotAt(page: any, selector: string, name: string) {
  await page.locator(selector).first().evaluate((el: Element) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(150);
  const box = await page.locator('#koneczny-panel').boundingBox();
  // licznik czasu analizy w nagłówku zmienia się między uruchomieniami: zasłonięty
  await expect(page).toHaveScreenshot(name, { ...SHOT, clip: box, mask: [page.locator('#koneczny-header-timer')] });
}

async function openV3(context: any, page: any) {
  await setup(context, page, 'v3');
  await expect(page.locator('[data-v3-view]')).toBeVisible();
  // panel otwiera się animacją transform; czekamy, aż skończy
  await page.waitForTimeout(400);
}

test.describe('[v3] Visual regression: panel wtyczki', () => {
  test('zwykły panel: szerszy w trybie v3, ścieżka diagramu ma co najmniej 560 px', async ({ context, page }) => {
    await openV3(context, page);
    const panel = page.locator('#koneczny-panel');
    const box = await panel.boundingBox();
    // viewport 1440: panel v3 ma 1280 px (+ ramka); wcześniej 897 px
    expect(box!.width).toBeGreaterThanOrEqual(1280);
    expect(box!.width).toBeLessThanOrEqual(1284);
    const path = page.locator('[data-section="sciezka"]');
    const pbox = await path.boundingBox();
    expect(pbox!.width).toBeGreaterThanOrEqual(560);
    // ścieżka i szuflady obok siebie, nie jedna pod drugą
    const dbox = await page.locator('[data-section="szuflady"]').boundingBox();
    expect(dbox!.x).toBeGreaterThan(pbox!.x + pbox!.width - 1);
    await shotAt(page, '[data-section-map]', 'panel-mapa-dzialow.png');
    await shotAt(page, '[data-section="sciezka"]', 'panel-rysunek-1.png');
    await shotAt(page, '.kv3-node[data-node="K1"]', 'panel-rysunek-2.png');
  });

  test('negatywny: wąskie okno (900 px) mieści panel w ekranie, ścieżka i szuflady jedna pod drugą', async ({ context, page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await openV3(context, page);
    const box = await page.locator('#koneczny-panel').boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(900);
    const pbox = await page.locator('[data-section="sciezka"]').boundingBox();
    const dbox = await page.locator('[data-section="szuflady"]').boundingBox();
    expect(dbox!.y).toBeGreaterThan(pbox!.y + pbox!.height - 1);
  });

  test('pełny ekran: rysunek 1 i rysunek 2 ścieżki diagramu', async ({ context, page }) => {
    await openV3(context, page);
    await page.locator('#koneczny-fullscreen-header').click();
    await page.waitForTimeout(400);
    await expect(page.locator('#koneczny-panel')).toHaveClass(/fullscreen/);
    await shotAt(page, '[data-section="sciezka"]', 'pelny-ekran-rysunek-1.png');
    await shotAt(page, '.kv3-node[data-node="K1"]', 'pelny-ekran-rysunek-2.png');
  });
});
