import { test, expect, mockHtmlFixture, mockAnalyzeFixture } from '../fixtures/extension.fixture';

test.describe('Regression Suite: Zaawansowane Scenariusze Cywilizacyjne i Interfejsowe', () => {

  test('Scenariusz 1: German Confederation - weryfikacja profilu bizantyńskiego, radaru Quincunx i tooltipów „dlaczego taki wynik”', async ({ page }) => {
    // 1. Mockowanie strony Wikipedii i wyniku analizy (service worker wtyczki)
    await mockHtmlFixture(page, 'https://en.wikipedia.org/wiki/German_Confederation', 'mock_german_confederation.html');
    await mockAnalyzeFixture(page, 'mock_german_confederation_result.json');

    // 2. Wejście na stronę Wikipedii German Confederation
    await page.goto('https://en.wikipedia.org/wiki/German_Confederation', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    // 4. Uruchomienie analizy i otwarcie panelu
    const konecznyTrigger = page.locator('#koneczny-trigger');
    await expect(konecznyTrigger).toBeVisible({ timeout: 15000 });
    await konecznyTrigger.click();

    const panel = page.locator('#koneczny-panel');
    await expect(panel).toHaveClass(/open/, { timeout: 10000 });

    const dashboard = page.locator('.koneczny-dashboard');
    await expect(dashboard).toBeVisible({ timeout: 15000 });

    // 5. Asercja UI: dominująco bizantyńska
    await expect(dashboard).toContainText('Bizantyńska');
    await expect(dashboard.locator('.rc-row[data-row="civ"] .chip-active')).toContainText('Bizantyńska');
    // Karta wyniku: nieaktywne opcje schowane, kafelka „Dominacja” już nie ma (dublował wiersz Cywilizacja)
    await expect(dashboard.locator('.rc-row[data-row="civ"] .rc-alts')).toBeHidden();
    await expect(dashboard.locator('.quincunx-radar-box')).not.toContainText('DOMINACJA');

    // 6. Stare przyciski „ℹ Info” / „Dlaczego ten wynik?” usunięte; w każdej z 5 sekcji jest ikona ⓘ z tooltipem
    await expect(dashboard.locator('.section-info-trigger')).toHaveCount(0);
    await expect(dashboard).not.toContainText('Dlaczego ten wynik?');
    for (const sec of ['civ', 'legal', 'rel', 'goal', 'fam']) {
      await expect(dashboard.locator(`.why-tip-trigger[data-why="${sec}"]`)).toHaveCount(1);
    }

    // 7. Hover na ⓘ w sekcji Prawo → reguła z wartością i odnośniki do pytań indeksu
    const tooltip = page.locator('#koneczny-why-tooltip');
    await dashboard.locator('.why-tip-trigger[data-why="legal"]').hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('Monizm Prawa Publicznego');
    // 2.0: wiersz prawa mierzony pytaniami o fakty; dualizm prawny tylko pomocniczo
    await expect(tooltip).toContainText('Wiersz mierzony pytaniami o fakty');
    await expect(tooltip).toContainText('Pomocniczo: dualizm prawny 33%');
    await expect(tooltip).toContainText('LEGAL_DUALISM_INDEX · pyt. 6');
    await expect(tooltip).toContainText('Czy istnieje nieskrępowane prawo sprzeciwu (opozycji) wobec władzy?');
    await expect(tooltip.locator('.why-evidence-counter')).toHaveCount(1);

    // 8. Zjechanie kursorem chowa tooltip
    await page.mouse.move(5, 5);
    await expect(tooltip).toBeHidden();
  });

  test('Scenariusz 2: Weryfikacja zaawansowanej nawigacji po 5 zakładkach systematyki i relacji do czasu', async ({ page }) => {
    await mockHtmlFixture(page, 'https://pl.wikipedia.org/wiki/Polska', 'mock_polska.html');
    await mockAnalyzeFixture(page, 'mock_polska_result.json');

    await page.goto('https://pl.wikipedia.org/wiki/Polska', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    const konecznyTrigger = page.locator('#koneczny-trigger');
    await expect(konecznyTrigger).toBeVisible({ timeout: 15000 });
    await konecznyTrigger.click();

    const decisionTree = page.locator('#decision-tree-container');
    await expect(decisionTree).toBeVisible();

    // Weryfikacja obecności wszystkich 5 zakładek
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="mantis"]')).toBeVisible();
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="koneczny"]')).toBeVisible();
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="koneczny_reverse"]')).toBeVisible();
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="koneczny_time"]')).toBeVisible();
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="koneczny_pillar"]')).toBeVisible();

    // Przełączenie na zakładkę 4 (Stosunek do czasu)
    const timeTabBtn = page.locator('.tree-subtab-btn[data-tree-tab="koneczny_time"]');
    await timeTabBtn.click();
    await expect(page.locator('text=Dla przykładu dorysujmy sobie jeszcze tabelkę według stosunku do czasu').first()).toBeVisible();

    // Przełączenie na zakładkę 5 (Systematyka - Pion Łaciński)
    const pillarTabBtn = page.locator('.tree-subtab-btn[data-tree-tab="koneczny_pillar"]');
    await pillarTabBtn.click();
    await expect(page.locator('text=PION WZORCOWY (ODNIESIENIE)').first()).toBeVisible();
    await expect(page.locator('text=Matryca Syntetyczna: Zestawienie 7 Cywilizacji').first()).toBeVisible();
  });

});
