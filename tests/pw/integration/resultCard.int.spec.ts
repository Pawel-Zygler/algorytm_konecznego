/**
 * TESTY INTEGRACYJNE (środek piramidy) — resultCard.js + DOM w prawdziwym Chromium, bez wtyczki.
 * Przyciski „+N” (nieaktywne opcje) i pasek kroków z kartą kroku otwieraną kliknięciem.
 */
import { test, expect, type Page } from '@playwright/test';
import path from 'path';

const MODULE = path.resolve(__dirname, '../../../extension/services/resultCard.js');

const HARNESS = `
<!doctype html>
<html><head><meta charset="utf-8"><style>[hidden]{display:none}</style></head>
<body><div id="content">
  <div class="rc-row" data-row="legal">
    <div class="rc-label">Prawo</div>
    <div class="rc-value"><span class="chip-active">Monizm</span></div>
    <button type="button" class="rc-more" data-target="rc-alts-legal" data-count="3" aria-expanded="false">+3</button>
    <div class="rc-alts" id="rc-alts-legal" hidden><span class="chip-inactive">Dualizm</span></div>
  </div>
  <div class="rc-row" data-row="orphan">
    <button type="button" class="rc-more" data-target="nie-istnieje" data-count="2" aria-expanded="false">+2</button>
  </div>
  <div class="rc-rail">
    <button class="civ-stage-btn" data-stage="0" aria-pressed="false">01</button>
    <button class="civ-stage-btn" data-stage="1" aria-pressed="false">02</button>
    <button class="civ-stage-btn" data-stage="2" aria-pressed="false">03</button>
  </div>
  <div id="detail" hidden></div>
  <div id="log"></div>
</div></body></html>`;

async function setup(page: Page) {
  await page.setContent(HARNESS);
  await page.addScriptTag({ path: MODULE });
  return page.evaluate(() => {
    const RC = (window as any).KonecznyResultCard;
    const content = document.getElementById('content')!;
    const bound = RC.bindToggles(content, 'pl');
    const rail = RC.bindStageRail(content.querySelector('.rc-rail'), document.getElementById('detail'),
      (i: number) => `<p>Karta kroku ${i + 1}</p>`,
      (i: number | null) => { document.getElementById('log')!.textContent = String(i); });
    return { bound, rail };
  });
}

test.describe('Karta wyniku: przycisk „+N”', () => {
  test('rozwija i zwija nieaktywne opcje, aktualizując aria-expanded i etykietę', async ({ page }) => {
    await setup(page);
    const btn = page.locator('.rc-row[data-row="legal"] .rc-more');
    const alts = page.locator('#rc-alts-legal');
    await expect(alts).toBeHidden();
    await btn.click();
    await expect(alts).toBeVisible();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(btn).toHaveText('zwiń');
    await btn.click();
    await expect(alts).toBeHidden();
    await expect(btn).toHaveText('+3');
  });
  test('działa z klawiatury (Enter na przycisku)', async ({ page }) => {
    await setup(page);
    await page.locator('.rc-row[data-row="legal"] .rc-more').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#rc-alts-legal')).toBeVisible();
  });
  test('negatywny: przycisk bez celu nie jest podpinany, a ponowne podpięcie nie dubluje obsługi', async ({ page }) => {
    const { bound } = await setup(page);
    expect(bound).toBe(1);
    const again = await page.evaluate(() => (window as any).KonecznyResultCard.bindToggles(document.getElementById('content'), 'pl'));
    expect(again).toBe(0);
    await page.locator('.rc-row[data-row="legal"] .rc-more').click();
    await expect(page.locator('#rc-alts-legal')).toBeVisible(); // jedno kliknięcie = jedno przełączenie
  });
});

test.describe('Karta wyniku: pasek kroków', () => {
  test('karta kroku schowana do kliknięcia, otwiera się i zwija ponownym kliknięciem', async ({ page }) => {
    const { rail } = await setup(page);
    expect(rail).toBe(3);
    const detail = page.locator('#detail');
    await expect(detail).toBeHidden();
    await page.locator('.civ-stage-btn[data-stage="2"]').click();
    await expect(detail).toBeVisible();
    await expect(detail).toHaveText('Karta kroku 3');
    await expect(page.locator('.civ-stage-btn[data-stage="2"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#log')).toHaveText('2');
    await page.locator('.civ-stage-btn[data-stage="2"]').click();
    await expect(detail).toBeHidden();
    await expect(page.locator('#log')).toHaveText('null');
  });
  test('przełączenie na inny krok podmienia kartę i zaznaczenie', async ({ page }) => {
    await setup(page);
    await page.locator('.civ-stage-btn[data-stage="0"]').click();
    await page.locator('.civ-stage-btn[data-stage="1"]').click();
    await expect(page.locator('#detail')).toHaveText('Karta kroku 2');
    await expect(page.locator('.civ-stage-btn[aria-pressed="true"]')).toHaveCount(1);
  });
  test('negatywny: brak kontenera karty → nic nie jest podpinane', async ({ page }) => {
    await setup(page);
    const n = await page.evaluate(() => (window as any).KonecznyResultCard.bindStageRail(document.querySelector('.rc-rail'), null, () => ''));
    expect(n).toBe(0);
  });
});
