import { test, expect, mockHtmlFixture, mockAnalyzeFixture } from '../fixtures/extension.fixture';

test.describe('Smoke Suite: Inicjalizacja Wtyczki i Dashboardu na Wikipedii', () => {

  test('Krok 1: Weryfikacja załadowania wtyczki i obecności pływającego portretu Konecznego', async ({ page }) => {
    await mockHtmlFixture(page, 'https://pl.wikipedia.org/wiki/Polska', 'mock_polska.html');

    await page.goto('https://pl.wikipedia.org/wiki/Polska', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    // Weryfikacja obecności wstrzykniętego roota wtyczki
    const extensionRoot = page.locator('#koneczny-extension-root');
    await expect(extensionRoot).toBeAttached({ timeout: 15000 });

    // Weryfikacja widoczności pływającego portretu Konecznego (FAB trigger)
    const konecznyTrigger = page.locator('#koneczny-trigger');
    await expect(konecznyTrigger).toBeVisible({ timeout: 10000 });
  });

  test('Krok 2: Uruchomienie analizy, otwarcie panelu bocznego i weryfikacja 5 zakładek metodologicznych', async ({ page }) => {
    // 1. Mockowanie strony Wikipedii i odpowiedzi backendu (/api/analyze) dla 100% stabilności offline
    await mockHtmlFixture(page, 'https://pl.wikipedia.org/wiki/Polska', 'mock_polska.html');
    await mockAnalyzeFixture(page, 'mock_polska_result.json');

    // 2. Wejście na stronę Wikipedii Polski
    await page.goto('https://pl.wikipedia.org/wiki/Polska', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    // 4. Kliknięcie portretu Konecznego w celu wywołania analizy i otwarcia panelu
    const konecznyTrigger = page.locator('#koneczny-trigger');
    await expect(konecznyTrigger).toBeVisible({ timeout: 15000 });
    await konecznyTrigger.click();

    // 5. Weryfikacja czy panel otrzymał klasę .open
    const panel = page.locator('#koneczny-panel');
    await expect(panel).toHaveClass(/open/, { timeout: 10000 });

    // 6. Weryfikacja wyrenderowania Dashboardu Algorytmu Konecznego i diagnozy dla Polski
    const dashboard = page.locator('.koneczny-dashboard');
    await expect(dashboard).toBeVisible({ timeout: 15000 });
    await expect(dashboard).toContainText('Łacińska');
    await expect(dashboard).toContainText('Dominacja norm personalistycznych');

    // 2.0: ścieżka tekstu przez klucz Konecznego (s. 234) — określona łacińska, z odpowiedzi z tekstu
    const textPath = dashboard.locator('.k-text-path');
    await expect(textPath).toContainText('Łacińska');
    await expect(textPath).toContainText('określona');
    await expect(textPath).toContainText('z tekstu');
    await expect(dashboard).not.toContainText('Sakralizm (Religia stanowi całość prawa)');

    // Gradient natężenia karty cywilizacji (sekcja 1): 2.0 → podobieństwo do modelu łacińskiego (100 pkt)
    const civIntensityChip = dashboard.locator('[data-intensity]').first();
    await expect(civIntensityChip).toHaveAttribute('data-intensity', 'strong');
    await expect(civIntensityChip).toHaveAttribute('data-intensity-score', '100');
    await expect(dashboard.locator('.civ-intensity-badge')).toContainText('silne · 100 pkt');
    await expect(dashboard.locator('.civ-intensity-legend')).toContainText('umiarkowane 45–69');
    await expect(dashboard.locator('.civ-intensity-legend')).toContainText('wskaźnik: podobieństwo do modelu');

    // Asercja 1: KROKI ROZWOJU (O ład w historii, s. 14–16) z faktów, bez słów kluczowych — jeden pasek (karta wyniku)
    const timelineBox = dashboard.locator('.civ-timeline-box');
    await expect(timelineBox).toBeVisible();
    await expect(timelineBox).toContainText('Kroki rozwoju zrzeszenia (wg Konecznego)');
    await expect(timelineBox).toContainText('nie ranking cywilizacji');
    await expect(timelineBox.locator('#civ-stage-badge')).toContainText('Osiągnięty krok: #05');
    const step5 = timelineBox.locator('button.civ-stage-btn[data-stage="4"]');
    await expect(step5).toContainText('05');
    await expect(step5).toContainText('Emancypacja sił duchowych');
    await expect(step5).toHaveClass(/rc-step--reached/);
    // Karta kroku schowana do kliknięcia
    const stageDetail = timelineBox.locator('#civ-stage-details-container');
    await expect(stageDetail).toBeHidden();
    await step5.click();
    await expect(stageDetail).toBeVisible();
    await expect(stageDetail).toContainText('05. Emancypacja sił duchowych');
    await expect(stageDetail).toContainText('istotną rolę odgrywają normy etyczne');
    await expect(stageDetail).toContainText('O wielości cywilizacji, s. 224–228, 235');
    await step5.click();
    await expect(stageDetail).toBeHidden();

    // Asercja 1b: KARTA WYNIKU — tylko aktywny wynik w wierszu, reszta pod „+N”
    const civRow = dashboard.locator('.rc-row[data-row="civ"]');
    await expect(civRow.locator('.chip-active')).toContainText('Łacińska');
    await expect(civRow.locator('.rc-alts')).toBeHidden();
    await civRow.locator('.rc-more').click();
    await expect(civRow.locator('.rc-alts')).toBeVisible();
    await expect(civRow.locator('.rc-alts')).toContainText('Bizantyńska');
    const table = dashboard.locator('.rc-table');
    await expect(table.locator('.rc-row[data-row="ethics"]')).toContainText('Hegemonia Etyki (Etyka ponad prawem)');
    await expect(table.locator('.rc-row[data-row="time"]')).toContainText('Historyzm');
    await expect(dashboard.locator('.rc-purity')).toContainText('89%');

    // Asercja 2: PAJĘCZYNA QUINCUNXA (5 SFER BYTU) dla Polski — bez zdublowanych kafelków statusu
    const quincunxBox = dashboard.locator('.quincunx-radar-box');
    await expect(quincunxBox).toBeVisible();
    await expect(quincunxBox).toContainText('PAJĘCZYNA QUINCUNXA (5 SFER BYTU)');
    await expect(quincunxBox).toContainText('Dobro');
    await expect(quincunxBox).toContainText('Prawda');
    await expect(quincunxBox).toContainText('Zdrowie');
    await expect(quincunxBox).toContainText('Dobrobyt');
    await expect(quincunxBox).toContainText('Piękno');
    for (const dup of ['DOMINACJA', 'TRÓJPRAWO', 'OSOBA / KLAN', 'CZYSTOŚĆ METODY']) {
      await expect(quincunxBox).not.toContainText(dup);
    }

    // 7. Moduł drzewa decyzyjnego
    const decisionTree = page.locator('#decision-tree-container');
    await expect(decisionTree).toBeVisible();

    // 8. Obecność wszystkich 5 zakładek metodologicznych
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="mantis"]')).toBeVisible();
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="koneczny"]')).toBeVisible();
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="koneczny_reverse"]')).toBeVisible();
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="koneczny_time"]')).toBeVisible();
    await expect(page.locator('.tree-subtab-btn[data-tree-tab="koneczny_pillar"]')).toBeVisible();

    // 9. Sprawdzenie interaktywnego przełączenia na zakładkę 4 (Stosunek do czasu)
    const timeTabBtn = page.locator('.tree-subtab-btn[data-tree-tab="koneczny_time"]');
    await timeTabBtn.click();
    await expect(page.locator('text=Dla przykładu dorysujmy sobie jeszcze tabelkę według stosunku do czasu').first()).toBeVisible();

    // 10. Sprawdzenie przełączenia na zakładkę 5 (Systematyka - Pion Łaciński)
    const pillarTabBtn = page.locator('.tree-subtab-btn[data-tree-tab="koneczny_pillar"]');
    await pillarTabBtn.click();
    await expect(page.locator('text=PION WZORCOWY (ODNIESIENIE)').first()).toBeVisible();
    await expect(page.locator('text=Matryca Syntetyczna: Zestawienie 7 Cywilizacji').first()).toBeVisible();
  });

  test('Krok 3: Weryfikacja kontrolek nagłówka i przycisku eksportu raportu JSON', async ({ page }) => {
    await mockHtmlFixture(page, 'https://pl.wikipedia.org/wiki/Polska', 'mock_polska.html');
    await mockAnalyzeFixture(page, 'mock_polska_result.json');

    await page.goto('https://pl.wikipedia.org/wiki/Polska', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    const konecznyTrigger = page.locator('#koneczny-trigger');
    await expect(konecznyTrigger).toBeVisible({ timeout: 15000 });
    await konecznyTrigger.click();

    // Weryfikacja przycisku pobierania JSON w nagłówku
    const downloadBtn = page.locator('#koneczny-download-header');
    await expect(downloadBtn).toBeVisible({ timeout: 15000 });

    // Weryfikacja sekundnika w nagłówku (licznik czasu ładowania i analizy)
    const timerHeader = page.locator('#koneczny-header-timer');
    await expect(timerHeader).toBeVisible({ timeout: 15000 });
    await expect(timerHeader).toContainText('⏱️');

    // Weryfikacja przycisku trybu pełnoekranowego (Fullscreen) obok 'Zapisz wyniki'
    const fullscreenBtn = page.locator('#koneczny-fullscreen-header');
    await expect(fullscreenBtn).toBeVisible({ timeout: 15000 });
    await expect(fullscreenBtn).toContainText('Pełny ekran');

    // Test wejścia i wyjścia z trybu fullscreen
    const panel = page.locator('#koneczny-panel');
    await fullscreenBtn.click();
    await expect(panel).toHaveClass(/fullscreen/);
    await expect(fullscreenBtn).toContainText('Zwiń ekran');

    await fullscreenBtn.click();
    await expect(panel).not.toHaveClass(/fullscreen/);
    await expect(fullscreenBtn).toContainText('Pełny ekran');
  });

  test('Krok 4: Weryfikacja przełącznika językowego UK (wersja angielska dashboardu i nagłówka)', async ({ page }) => {
    await mockHtmlFixture(page, 'https://pl.wikipedia.org/wiki/Polska', 'mock_polska.html');
    await mockAnalyzeFixture(page, 'mock_polska_result.json');

    await page.goto('https://pl.wikipedia.org/wiki/Polska', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    const konecznyTrigger = page.locator('#koneczny-trigger');
    await expect(konecznyTrigger).toBeVisible({ timeout: 15000 });
    await konecznyTrigger.click();

    // 1. Sprawdzenie obecności przycisku językowego z flagą UK w nagłówku
    const langBtn = page.locator('#koneczny-lang-header');
    await expect(langBtn).toBeVisible({ timeout: 15000 });
    await expect(langBtn.locator('#lang-btn-flag')).toContainText('🇬🇧');
    await expect(langBtn.locator('#lang-btn-text')).toContainText('EN');

    // Weryfikacja domyślnych polskich napisów w nagłówku i dashboardzie
    const headerTitle = page.locator('.header-title');
    await expect(headerTitle).toContainText('Analiza Algorytmem Konecznego');
    const dashboard = page.locator('.koneczny-dashboard');
    await expect(dashboard).toContainText('Cywilizacja');
    await expect(dashboard).toContainText('Prawo');

    // 2. Kliknięcie w celu przełączenia na język angielski
    await langBtn.click();

    // Weryfikacja flagi i tekstu na przycisku po przełączeniu (ikona PL)
    await expect(langBtn.locator('#lang-btn-flag')).toContainText('🇵🇱');
    await expect(langBtn.locator('#lang-btn-text')).toContainText('PL');

    // Weryfikacja nagłówka po angielsku
    await expect(headerTitle).toContainText('Koneczny Algorithm Analysis');
    const dlHeaderBtn = page.locator('#koneczny-download-header');
    await expect(dlHeaderBtn).toContainText('Export JSON');

    // Weryfikacja przetłumaczonego dashboardu
    await expect(dashboard).toContainText('Civilization');
    await expect(dashboard).toContainText('Law');
    await expect(dashboard).toContainText('Religion');
    await expect(dashboard).toContainText('Societal Goals');
    await expect(dashboard).toContainText('Family Emancipation');

    // Weryfikacja pajęczyny Quincunxa po angielsku
    const quincunxBox = dashboard.locator('.quincunx-radar-box');
    await expect(quincunxBox).toContainText('QUINCUNX RADAR (5 SPHERES OF BEING)');
    await expect(quincunxBox).toContainText('Goodness');
    await expect(quincunxBox).toContainText('Truth');

    // Weryfikacja schodów zaawansowania cywilizacyjnego po angielsku
    const timelineBox = dashboard.locator('.civ-timeline-box');
    await expect(timelineBox).toContainText('Development steps of the association (Koneczny)');
    await expect(timelineBox).toContainText('Step reached:');

    // 3. Ponowne kliknięcie - powrót do języka polskiego
    await langBtn.click();
    await expect(langBtn.locator('#lang-btn-flag')).toContainText('🇬🇧');
    await expect(langBtn.locator('#lang-btn-text')).toContainText('EN');
    await expect(headerTitle).toContainText('Analiza Algorytmem Konecznego');
    await expect(dashboard).toContainText('Cywilizacja');
    await expect(dashboard).toContainText('Prawo');
  });

  test('Krok 5: Przełączenie języka w trakcie ładowania analizy nie przerywa loader\'a i nie wstawia pustego dashboardu', async ({ page }) => {
    await mockHtmlFixture(page, 'https://pl.wikipedia.org/wiki/Polska', 'mock_polska.html');

    // Opóźniona odpowiedź backendu (1.5 sekundy), aby sprawdzić zachowanie przycisku EN w trakcie ładowania
    await page.route('**/api/analyze', async (route) => {
      await new Promise(r => setTimeout(r, 1200));
      const mockResultPath = require('path').resolve(__dirname, '../fixtures/mock_polska_result.json');
      const mockResult = JSON.parse(require('fs').readFileSync(mockResultPath, 'utf-8'));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockResult),
      });
    });

    await page.goto('https://pl.wikipedia.org/wiki/Polska', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    const konecznyTrigger = page.locator('#koneczny-trigger');
    await expect(konecznyTrigger).toBeVisible({ timeout: 15000 });
    await konecznyTrigger.click();

    // Weryfikacja że loader jest aktywny
    const loader = page.locator('.loader');
    await expect(loader).toBeVisible({ timeout: 5000 });

    // W trakcie trwania analizy przełączamy język na EN
    const langBtn = page.locator('#koneczny-lang-header');
    await langBtn.click();

    // Loader wciąż musi być widoczny (nie został przerwany przez przedwczesny fałszywy render dashboardu)
    await expect(loader).toBeVisible();
    await expect(page.locator('.koneczny-dashboard')).not.toBeVisible();

    // Po zakończeniu analizy dashboard pojawia się automatycznie w języku angielskim
    const dashboard = page.locator('.koneczny-dashboard');
    await expect(dashboard).toBeVisible({ timeout: 15000 });
    await expect(dashboard).toContainText('Civilization');
    await expect(dashboard).toContainText('Law');
  });


  test('Pełny ekran: trzy sekcje dashboardu obok siebie, w panelu jedna pod drugą', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await mockHtmlFixture(page, 'https://pl.wikipedia.org/wiki/Polska', 'mock_polska.html');
    await mockAnalyzeFixture(page, 'mock_polska_result.json');
    await page.goto('https://pl.wikipedia.org/wiki/Polska', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('#koneczny-trigger').click();
    const dashboard = page.locator('.koneczny-dashboard');
    await expect(dashboard).toBeVisible({ timeout: 15000 });

    const cols = ['result', 'tree', 'profile'].map(k => dashboard.locator(`.dash-col--${k}`));
    for (const c of cols) await expect(c).toHaveCount(1);
    await expect(cols[0].locator('.rc-row[data-row="civ"]')).toHaveCount(1);
    await expect(cols[1].locator('#decision-tree-container')).toHaveCount(1);
    await expect(cols[2].locator('.quincunx-radar-box')).toHaveCount(1);

    // negatywny: w zwykłym panelu sekcje są jedna pod drugą
    const boxes = async () => Promise.all(cols.map(async c => (await c.boundingBox())!));
    let [a, b, c] = await boxes();
    expect(b.y).toBeGreaterThan(a.y + a.height - 1);
    expect(c.y).toBeGreaterThan(b.y + b.height - 1);

    // Pełny ekran (1920 px): trzy kolumny w jednym rzędzie, dashboard szerszy niż dawne 1240 px
    await page.locator('#koneczny-fullscreen-header').click();
    await expect(page.locator('#koneczny-panel')).toHaveClass(/fullscreen/);
    await expect.poll(async () => { const [x, y, z] = await boxes(); return x.x < y.x && y.x < z.x && Math.abs(x.y - y.y) < 2 && Math.abs(y.y - z.y) < 2; }).toBe(true);
    expect((await dashboard.boundingBox())!.width).toBeGreaterThan(1500);

    // Węższy ekran (1280 px): wynik i profil po lewej, drzewo po prawej
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect.poll(async () => { const [x, y, z] = await boxes(); return x.x < y.x && Math.abs(z.x - x.x) < 2 && z.y > x.y; }).toBe(true);
  });
});
