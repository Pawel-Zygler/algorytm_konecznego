/**
 * E2E (szczyt piramidy) — przełącznik v2/v3 w popupie wtyczki. OCZEKIWANA PORAŻKA (test.fail),
 * dopóki popup nie ma pola #modelVersion (docs/v3/KONTRAKT.md, część 5; PLAN-MIGRACJI.md, PR03).
 */
import { test, expect } from '../fixtures/extension.fixture';

test.describe('[v3] E2E: przełącznik wersji modelu', () => {
  test('popup ma wybór v2 / v3 / porównanie, domyślnie v2', async ({ context, extensionId }) => {
    test.fail();
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    const select = popup.locator('#modelVersion');
    await expect(select).toHaveValue('v2', { timeout: 3000 });
    await expect(select.locator('option')).toHaveText([/v2/, /v3/, /both|porówn/i]);
  });
});
