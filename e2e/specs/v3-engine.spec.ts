/**
 * E2E (szczyt piramidy) — silnik v3 w prawdziwej wtyczce, tryb bezpośredni (service worker → Gemini).
 * Gemini jest zastąpiony nagranymi odpowiedziami: pytania v3 dostają odpowiedzi z fikstury PiS (z cytatami).
 * Strona zawiera cytaty, więc przechodzą weryfikację S-01.
 * Sprawdza całą drogę: content.js → background.js → llmV3 → konecznyModelV3 → werdykt + widok v3,
 * oraz to, że do Gemini idą wyłącznie zapytania v3, także przy dawnych ustawieniach w storage.
 */
// Mock Gemini wewnątrz service workera wtyczki wymaga tej flagi Playwright (ustawionej przed startem przeglądarki).
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
import { test, expect } from '../fixtures/extension.fixture';
import { setup } from '../fixtures/v3-setup';

/** 7 porcji po wyznaczniku (131 stwierdzeń) + ewentualne dopytanie o SD-02 (S-08). */
const V3_TASKS = 7;

test.describe('[v3] E2E: silnik v3 na analizie w trybie bezpośrednim', () => {
  test('werdykt v3 („Cywilizacja”), pod nim ścieżka diagramu i cztery szuflady odpowiedzi PiS', async ({ context, page }) => {
    const gemini = await setup(context, page);
    const view = page.locator('[data-v3-view]');
    await expect(view).toBeVisible();
    // werdykt z klasyfikatora v3: mieszanka z przewagą łacińskiej, trzy złamane weta (decyzja Pawła 2026-12-09)
    const verdict = page.locator('.koneczny-dashboard .koneczny-verdict');
    await expect(verdict).toHaveAttribute('data-key', 'mixed');
    await expect(verdict).toHaveAttribute('data-status', 'mixed');
    await expect(verdict).toContainText('Mieszanka');
    await expect(verdict.locator('[data-v3-dominant="latin"]')).toHaveCount(1);
    await expect(verdict.locator('.koneczny-verdict-veto')).toHaveCount(3);
    for (const id of ['QX-07', 'ET-19', 'ET-01']) {
      await expect(verdict.locator(`.koneczny-verdict-veto[data-id="${id}"]`)).toHaveCount(1);
    }
    // 131 koralików na ścieżce, odpowiedzi PiS w szufladach
    await expect(view.locator('.kv3-bead')).toHaveCount(131);
    await expect(view.locator('.kv3-bead[data-id="QX-07"]')).toHaveAttribute('data-answer', 'P');
    for (const id of ['QX-07', 'ET-19', 'ET-01']) {
      await expect(view.locator(`[data-drawer="P"] [data-id="${id}"]`)).toHaveCount(1);
    }
    // klasyfikator przeszedł przez węzeł Q1 (rys. 1)
    await expect(view.locator('.kv3-node[data-node="Q1"]')).toHaveAttribute('data-visited', 'true');
    // klik w koralik otwiera szczegóły z cytatem z tekstu (węzeł quincunxa W0 trzeba najpierw rozwinąć)
    await view.locator('.kv3-exp[data-exp="W0-7"]').click();
    await view.locator('.kv3-bead[data-id="QX-07"]').click();
    await expect(view.locator('.kv3-det[data-detail="QX-07"]')).toContainText('Uznajemy za niedopuszczalne zabijanie dzieci nienarodzonych');
    await expect(view.locator('.kv3-det .v3-rule-origin')).toHaveText('etyka katolicka');
    // kolejność: najpierw werdykt, pod nim widok v3
    const order = await page.locator('.koneczny-dashboard').evaluate((dash: Element) => {
      const v3 = dash.parentElement!.querySelector('.koneczny-v3-view')!;
      return dash.compareDocumentPosition(v3) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    expect(order).toBeTruthy();
    // sieć: tylko zapytania v3 (klucze schematu = identyfikatory stwierdzeń macierzy)
    expect(gemini.length).toBeGreaterThanOrEqual(V3_TASKS);
    expect(gemini.filter((r) => !r.v3)).toEqual([]);
    expect(new Set(gemini.flatMap((r) => r.keys)).size).toBeGreaterThanOrEqual(131);
    if (process.env.V3_SHOT) {
      await page.locator('.koneczny-dashboard').evaluate((el: Element) => el.scrollIntoView({ block: 'start' }));
      await page.screenshot({ path: process.env.V3_SHOT, fullPage: false });
    }
  });

  test('negatywny: panel nie ma śladu dawnego dashboardu (zakładki, drzewa, tooltip „dlaczego”, przełącznik)', async ({ context, page }) => {
    await setup(context, page);
    const root = page.locator('#koneczny-extension-root');
    for (const sel of ['#tab-sacrality', '#tab-spirit', '#tab-generalia', '#tab-chyznosc', '#tab-quincunx', '#decision-tree-container',
      '.tree-subtab-btn', '.rc-row', '.rc-civ', '.civ-mixed', '.civ-intensity-legend', '.quincunx-radar-box', '.civ-similarity-box',
      '#koneczny-why-tooltip', '.why-tip-trigger', '.koneczny-v2-hidden', '.koneczny-v3-card', '.zapytaj-btn', '#modelVersion']) {
      await expect(root.locator(sel), sel).toHaveCount(0);
    }
    await expect(page.locator('.koneczny-dashboard')).not.toContainText('Diagnoza');
  });

  for (const old of ['v2', 'both', 'v4', 42]) {
    test(`negatywny: dawne ustawienie modelVersion=${JSON.stringify(old)} z trybem „full” i indeksami → analiza v3, tylko zapytania v3`, async ({ context, page }) => {
      const gemini = await setup(context, page, { modelVersion: old, analysisMode: 'full', selectedIndices: ['sacrality', 'quincunx'], koneczny_history: { x: 1 } });
      await expect(page.locator('[data-v3-view]')).toBeVisible();
      await expect(page.locator('.koneczny-verdict')).toHaveAttribute('data-key', 'mixed');
      expect(gemini.length).toBeGreaterThanOrEqual(V3_TASKS);
      expect(gemini.filter((r) => !r.v3)).toEqual([]);
    });
  }

  test('dawne klucze ustawień znikają ze storage po starcie service workera, nowe zostają', async ({ context }) => {
    let sw = context.serviceWorkers()[0];
    if (!sw) sw = await context.waitForEvent('serviceworker');
    const left = await sw.evaluate(async () => {
      const area = (globalThis as any).chrome.storage.local;
      await new Promise<void>((r) => area.set({ apiKey: 'k', konecznyFabHidden: true, modelVersion: 'both', analysisMode: 'lite', selectedIndices: [], koneczny_history: {} }, () => r()));
      // to samo, co robi background.js przy starcie (przeładowanie wtyczki zamknęłoby kontekst testu)
      await (globalThis as any).KonecznySettings.cleanup(area);
      return new Promise((r) => area.get(null, r));
    });
    expect(Object.keys(left as object).sort()).toEqual(['apiKey', 'konecznyFabHidden']);
  });
});
