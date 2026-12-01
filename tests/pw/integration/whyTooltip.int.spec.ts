/**
 * TESTY INTEGRACYJNE (środek piramidy) — whyTooltip.js + DOM + CSS w prawdziwym Chromium, bez wtyczki.
 * Sprawdzają zachowanie tooltipa na hover/focus, pozycjonowanie, gradient i przewijanie aktywnej karty.
 */
import { test, expect, type Page } from '@playwright/test';
import path from 'path';

const MODULE = path.resolve(__dirname, '../../../extension/services/whyTooltip.js');

const HARNESS = `
<!doctype html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; font-family: sans-serif; background: #0f172a; color: #e2e8f0; }
  #panel { position: fixed; top: 20px; left: 20px; width: 700px; height: 500px; overflow: hidden; border: 1px solid #334155; }
  #content { position: absolute; inset: 0; overflow-y: auto; padding: 12px; }
  .chip-row { display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 6px; width: 400px; }
  .chip { flex-shrink: 0; white-space: nowrap; padding: 4px 10px; border: 1px solid #475569; border-radius: 16px; }
  .why-tip-trigger { display: inline-flex; width: 16px; height: 16px; border-radius: 50%; border: 1px solid #94a3b8; align-items: center; justify-content: center; font-size: 10px; cursor: help; }
  #tip { position: absolute; width: 300px; background: #020617; border: 1px solid #64748b; padding: 8px; }
  #tip[hidden] { display: none; }
  .spacer { height: 900px; }
</style></head>
<body>
  <div id="panel">
    <div id="content">
      <div class="chip-row" id="row-civ">
        <span class="chip">Łacińska</span><span class="chip">Bizantyńska</span><span class="chip">Turańska</span>
        <span class="chip">Chińska</span><span class="chip">Arabska</span><span class="chip">Sakralna (wariant nierozstrzygnięty)</span><span class="chip">Nierozstrzygnięta (za mało danych)</span>
        <span class="chip chip-active" id="active-civ">Żydowska <span class="why-tip-trigger" data-why="civ" tabindex="0" role="button">i</span></span>
      </div>
      <div style="margin-top: 380px; text-align: right;">
        <span class="chip chip-active">Monizm <span class="why-tip-trigger" data-why="legal" tabindex="0" role="button">i</span></span>
        <span class="chip">Pusta <span class="why-tip-trigger" data-why="empty" tabindex="0" role="button">i</span></span>
      </div>
      <div class="spacer"></div>
    </div>
    <div id="tip" role="tooltip" hidden></div>
  </div>
</body></html>`;

async function setup(page: Page) {
  await page.setContent(HARNESS);
  await page.addScriptTag({ path: MODULE });
  await page.evaluate(() => {
    const W = (window as any).KonecznyWhy;
    const html: Record<string, string> = {
      civ: '<div class="why-sub">Dlaczego taki wynik</div><ul><li>Sakralność 60% ≥ 45% → ścieżka sakralna</li></ul><div class="why-ev-ref">SACRALITY_INDEX · pyt. 1</div>',
      legal: '<div class="why-sub">Dlaczego taki wynik</div><div>LEGAL_DUALISM_INDEX · pyt. 6</div>',
      empty: ''
    };
    (window as any).__unbind = W.bindWhyTooltips(
      document.getElementById('content'),
      document.getElementById('tip'),
      document.getElementById('panel'),
      (k: string) => html[k]
    );
  });
}

test.describe('Tooltip „Dlaczego taki wynik?” — hover i klawiatura', () => {
  test('hover na ⓘ pokazuje tooltip z odnośnikiem do pytania', async ({ page }) => {
    await setup(page);
    const trigger = page.locator('.why-tip-trigger[data-why="civ"]');
    await trigger.scrollIntoViewIfNeeded();
    await trigger.hover();
    const tip = page.locator('#tip');
    await expect(tip).toBeVisible();
    await expect(tip).toContainText('SACRALITY_INDEX · pyt. 1');
    await expect(tip).toHaveAttribute('data-why', 'civ');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('zjechanie kursorem chowa tooltip', async ({ page }) => {
    await setup(page);
    await page.locator('.why-tip-trigger[data-why="legal"]').hover();
    await expect(page.locator('#tip')).toBeVisible();
    await page.mouse.move(5, 5);
    await expect(page.locator('#tip')).toBeHidden();
    await expect(page.locator('.why-tip-trigger[data-why="legal"]')).toHaveAttribute('aria-expanded', 'false');
  });

  test('najechanie na sam tooltip utrzymuje go otwartym (można przeczytać)', async ({ page }) => {
    await setup(page);
    await page.locator('.why-tip-trigger[data-why="legal"]').hover();
    const box = await page.locator('#tip').boundingBox();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2, { steps: 4 });
    await page.waitForTimeout(300);
    await expect(page.locator('#tip')).toBeVisible();
  });

  test('klawiatura: Tab/focus pokazuje, Escape chowa', async ({ page }) => {
    await setup(page);
    await page.locator('.why-tip-trigger[data-why="legal"]').focus();
    await expect(page.locator('#tip')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#tip')).toBeHidden();
  });

  test('bug: klik po najechaniu nie zamyka od razu tooltipa; drugi klik zamyka', async ({ page }) => {
    await setup(page);
    const trigger = page.locator('.why-tip-trigger[data-why="legal"]');
    await trigger.click();
    await expect(page.locator('#tip')).toBeVisible();
    await trigger.click();
    await expect(page.locator('#tip')).toBeHidden();
  });

  test('negatywny: brak treści dla sekcji → tooltip się nie pojawia', async ({ page }) => {
    await setup(page);
    await page.locator('.why-tip-trigger[data-why="empty"]').hover();
    await page.waitForTimeout(200);
    await expect(page.locator('#tip')).toBeHidden();
  });

  test('negatywny: brak elementów → bindWhyTooltips nie rzuca wyjątku', async ({ page }) => {
    await page.setContent('<div></div>');
    await page.addScriptTag({ path: MODULE });
    const ok = await page.evaluate(() => {
      const unbind = (window as any).KonecznyWhy.bindWhyTooltips(null, null, null, () => 'x');
      unbind();
      return typeof unbind === 'function';
    });
    expect(ok).toBe(true);
  });
});

test.describe('Tooltip — pozycjonowanie w granicach panelu', () => {
  test('ikona przy prawej i dolnej krawędzi → tooltip mieści się w panelu (nad ikoną)', async ({ page }) => {
    await setup(page);
    await page.locator('.why-tip-trigger[data-why="legal"]').hover();
    const panel = (await page.locator('#panel').boundingBox())!;
    const tip = (await page.locator('#tip').boundingBox())!;
    expect(tip.x).toBeGreaterThanOrEqual(panel.x);
    expect(tip.x + tip.width).toBeLessThanOrEqual(panel.x + panel.width);
    expect(tip.y).toBeGreaterThanOrEqual(panel.y);
    expect(tip.y + tip.height).toBeLessThanOrEqual(panel.y + panel.height);
  });

  test('bug: przewinięcie panelu nie chowa tooltipa, tylko go przesuwa za ikoną', async ({ page }) => {
    await setup(page);
    const trigger = page.locator('.why-tip-trigger[data-why="legal"]');
    await trigger.focus();
    const gap = async () => {
      const t = (await page.locator('#tip').boundingBox())!;
      const g = (await trigger.boundingBox())!;
      // odległość tooltipa od ikony (nad lub pod nią)
      return Math.min(Math.abs(g.y - (t.y + t.height)), Math.abs(t.y - (g.y + g.height)));
    };
    expect(await gap()).toBeLessThanOrEqual(10);
    await page.evaluate(() => { document.getElementById('content')!.scrollTop += 40; document.getElementById('content')!.dispatchEvent(new Event('scroll')); });
    await expect(page.locator('#tip')).toBeVisible();
    expect(await gap()).toBeLessThanOrEqual(10);
  });
});

test.describe('Gradient natężenia i aktywna karta', () => {
  test('bug: aktywna karta poza przewijanym rzędem → przewinięta do widoku', async ({ page }) => {
    await setup(page);
    const row = page.locator('#row-civ');
    const active = page.locator('#active-civ');
    const isInside = async () => page.evaluate(() => {
      const r = document.getElementById('row-civ')!.getBoundingClientRect();
      const a = document.getElementById('active-civ')!.getBoundingClientRect();
      return a.left >= r.left && a.left < r.right;
    });
    expect(await isInside()).toBe(false);
    const moved = await page.evaluate(() => (window as any).KonecznyWhy.scrollActiveChipsIntoView(document.getElementById('content')));
    expect(moved).toBe(1);
    expect(await isInside()).toBe(true);
    await expect(row).toBeVisible();
    await expect(active).toBeVisible();
  });

  test('negatywny: aktywna karta już widoczna → brak przewijania', async ({ page }) => {
    await page.setContent('<div id="c"><div class="chip-row" style="display:flex;width:600px;overflow-x:auto"><span class="chip-active">A</span><span>B</span></div></div>');
    await page.addScriptTag({ path: MODULE });
    const moved = await page.evaluate(() => (window as any).KonecznyWhy.scrollActiveChipsIntoView(document.getElementById('c')));
    expect(moved).toBe(0);
  });

  test('przeglądarka renderuje płynny gradient karty (linear-gradient z przystankami)', async ({ page }) => {
    await page.setContent('<div id="chip" style="width:300px;height:24px"></div><div id="flat" style="width:300px;height:24px"></div>');
    await page.addScriptTag({ path: MODULE });
    const bg = await page.evaluate(() => {
      const W = (window as any).KonecznyWhy;
      const chip = document.getElementById('chip')!;
      const flat = document.getElementById('flat')!;
      chip.style.background = W.intensityBackground('#a855f7', W.computeCivIntensity('jewish', { sacral: 0.3 }, [], 'pl'));
      flat.style.background = W.intensityBackground('#a855f7', null);
      return { chip: getComputedStyle(chip).backgroundImage, flat: getComputedStyle(flat).backgroundImage, flatColor: getComputedStyle(flat).backgroundColor };
    });
    expect(bg.chip).toContain('linear-gradient');
    expect(bg.chip).toContain('rgba(168, 85, 247, 0.38)');
    expect(bg.flat).toBe('none');
    expect(bg.flatColor).toBe('rgba(168, 85, 247, 0.16)');
  });

  test('negatywny (XSS): wyrenderowany tooltip nie wykonuje skryptów z danych modelu', async ({ page }) => {
    await page.setContent('<div id="t"></div>');
    await page.addScriptTag({ path: MODULE });
    const executed = await page.evaluate(async () => {
      const W = (window as any).KonecznyWhy;
      const model = W.buildWhy({
        sectionKey: 'civ', activeKey: 'latin', activeLabel: '<img src=x onerror="window.__xss=1">', lang: 'pl',
        rawRatings: { legal_dualism_scores: { Q: { score: 0.9, explanation: '<img src=x onerror="window.__xss=2">' } } }, metaByScoreKey: {}, ctx: {}
      });
      document.getElementById('t')!.innerHTML = W.renderWhyHtml(model);
      await new Promise(r => setTimeout(r, 100));
      return (window as any).__xss ?? null;
    });
    expect(executed).toBeNull();
  });
});
