/**
 * E2E (szczyt piramidy) — tooltip „Dlaczego taki wynik?” i gradient natężenia w prawdziwej wtyczce.
 * Celowo mało testów: szczegóły pokrywają testy unit (tests/pw/unit) i integration (tests/pw/integration).
 */
import { test, expect, mockHtmlFixture, mockAnalyzeFixture, mockAnalyzeFixturePatched } from '../fixtures/extension.fixture';

const POLSKA = 'https://pl.wikipedia.org/wiki/Polska';

async function openDashboard(page: any) {
  await page.goto(POLSKA, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('#koneczny-trigger').click();
  const dashboard = page.locator('.koneczny-dashboard');
  await expect(dashboard).toBeVisible({ timeout: 15000 });
  return dashboard;
}

test.describe('E2E: info przy wynikach i gradient natężenia', () => {
  test('Polska: hover na ⓘ cywilizacji → bramki z wartościami i pytania z indeksów', async ({ page }) => {
    await mockHtmlFixture(page, POLSKA, 'mock_polska.html');
    await mockAnalyzeFixture(page, 'mock_polska_result.json');
    const dashboard = await openDashboard(page);

    const tooltip = page.locator('#koneczny-why-tooltip');
    await expect(tooltip).toBeHidden();
    await dashboard.locator('.why-tip-trigger[data-why="civ"]').hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('Dlaczego taki wynik');
    // 2.0: kroki klucza Konecznego (s. 234) z odpowiedzią, pochodzeniem i źródłem
    await expect(tooltip).toContainText('Krok 1: Czy religia');
    await expect(tooltip).toContainText('= nie [z tekstu; O wielości cywilizacji, s. 208, 234');
    await expect(tooltip).toContainText('Krok 2: ');
    await expect(tooltip).toContainText('silne · 100 pkt');
    // Pierwszy dowód z indeksu przewodniego (dualizm prawny), z numerem i treścią pytania
    const first = tooltip.locator('.why-evidence-support').first();
    await expect(first).toHaveAttribute('data-index', 'LEGAL_DUALISM_INDEX');
    await expect(first).toContainText('LEGAL_DUALISM_INDEX · pyt. 1');
    await expect(first).toContainText('Czy państwo uznaje niezależną od siebie sferę praw prywatnych jednostki?');

    // Tooltip mieści się w panelu
    const panel = (await page.locator('#koneczny-panel').boundingBox())!;
    const tip = (await tooltip.boundingBox())!;
    expect(tip.x + tip.width).toBeLessThanOrEqual(panel.x + panel.width + 1);
    expect(tip.y + tip.height).toBeLessThanOrEqual(panel.y + panel.height + 1);

    // Gradient: płynny (nie twarda krawędź) + skala z markerem na 70
    const chip = dashboard.locator('.chip-active[data-section="civ"]');
    const bg = await chip.evaluate((el: HTMLElement) => getComputedStyle(el).backgroundImage);
    expect(bg).toContain('linear-gradient');
    await expect(dashboard.locator('.civ-intensity-marker')).toHaveAttribute('data-score', '100');
  });

  test('bug: wariant sakralny (słabe natężenie) — aktywna karta widoczna, gradient i tooltip działają', async ({ page }) => {
    await mockHtmlFixture(page, POLSKA, 'mock_polska.html');
    await mockAnalyzeFixturePatched(page, 'mock_polska_result.json', d => ({
      ...d,
      // 2.0: wynik to klucz klasyfikatora (civ_key), nie etykieta tekstowa
      civ_key: 'jewish',
      primary_civilization: 'Żydowska',
      raw_ratings: { ...d.raw_ratings, koneczny_facts: undefined },
      sacrality_score: 0.3,
      // wtyczka bierze wynik z klasyfikacja_dashboard, gdy jest obecna
      klasyfikacja_dashboard: { ...d.klasyfikacja_dashboard, cywilizacja_główna: 'Sakralna wspólnotowo-rodowa (wg Konecznego: żydowska)', sakralność: 0.3 }
    }));
    const dashboard = await openDashboard(page);

    const chip = dashboard.locator('.chip-active[data-section="civ"]');
    await expect(chip).toHaveAttribute('data-intensity', 'low');
    await expect(chip).toHaveAttribute('data-intensity-score', '30');
    // Aktywna karta nie może być ucięta (wcześniej była poza ekranem w przewijanym rzędzie).
    // Karta wyniku: aktywna karta mieści się w całości w swoim wierszu.
    await expect(chip).toBeInViewport();
    await expect.poll(async () => chip.evaluate((el: HTMLElement) => {
      const row = el.closest('.rc-row')!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return r.left >= row.left - 1 && r.right <= row.right + 1;
    })).toBe(true);

    await dashboard.locator('.why-tip-trigger[data-why="civ"]').hover();
    const tooltip = page.locator('#koneczny-why-tooltip');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('słabe · 30 pkt');
    await expect(tooltip).toContainText('SACRALITY_INDEX');
  });

  test('bug: mieszanka nie pokazuje „silne · N pkt”: wariant 1 i 2 obok siebie oraz sprzeczność w kluczu', async ({ page }) => {
    await mockHtmlFixture(page, POLSKA, 'mock_polska.html');
    await mockAnalyzeFixturePatched(page, 'mock_polska_result.json', d => {
      const facts = { ...(d.surowe_oceny_indeksów?.koneczny_facts || d.raw_ratings.koneczny_facts), family_emancipation: { answer: 'no', evidence_quotes: [], explanation: '' } };
      // wtyczka bierze oceny z surowe_oceny_indeksów, gdy są obecne
      return {
        ...d,
        raw_ratings: { ...d.raw_ratings, koneczny_facts: facts },
        surowe_oceny_indeksów: { ...d.surowe_oceny_indeksów, koneczny_facts: facts }
      };
    });
    const dashboard = await openDashboard(page);

    const chip = dashboard.locator('.chip-active[data-section="civ"]');
    await expect(chip).toContainText('Cechy kilku modeli');
    await expect(chip).not.toHaveAttribute('data-intensity', /.*/);
    await expect(dashboard.locator('.civ-intensity-badge')).toHaveCount(0);
    await expect(dashboard.locator('.civ-intensity-legend')).toHaveCount(0);

    const rows = dashboard.locator('.civ-mixed-row');
    await expect(rows.first()).toHaveAttribute('data-civ', 'latin');
    expect(await rows.count()).toBeGreaterThanOrEqual(2);
    expect(await rows.count()).toBeLessThanOrEqual(3);
    // Wariant 2: pola odpowiedzi względem najbliższego modelu, sprzeczne = emancypacja rodziny
    await expect(dashboard.locator('.civ-mixed-v2')).toHaveAttribute('data-model', 'latin');
    await expect(dashboard.locator('.civ-mixed-cell[data-state="no"]')).toHaveAttribute('data-fact', 'family_emancipation');
    // Bez podpisów nad wariantami i bez odniesień do Quincunxa (komentarze Pawła do makiety)
    await expect(dashboard.locator('.civ-mixed-v2-count')).toHaveCount(0);
    await expect(dashboard.locator('.civ-mixed')).not.toContainText(/Quincunx|Pięciomian|Najbliższe modele|Odpowiedzi a model/);
    // Wariant 1 po lewej, wariant 2 po prawej (panel jest szeroki)
    const v1 = (await dashboard.locator('.civ-mixed-v1').boundingBox())!;
    const v2 = (await dashboard.locator('.civ-mixed-v2').boundingBox())!;
    expect(v1.x + v1.width).toBeLessThanOrEqual(v2.x + 1);
    expect(Math.abs(v1.y - v2.y)).toBeLessThan(4);
    await expect(dashboard.locator('.civ-mixed-conflict')).toHaveAttribute('data-conflict', 'spiritual_without_conditions');
    await expect(dashboard.locator('.civ-mixed-conflict')).toContainText('rodzina nie jest wyemancypowana spod rodu');
  });

  test('podgląd: wynik łaciński też pokazuje oba warianty (wariant 2 względem łacińskiej), bez zdania o sprzeczności', async ({ page }) => {
    await mockHtmlFixture(page, POLSKA, 'mock_polska.html');
    await mockAnalyzeFixture(page, 'mock_polska_result.json');
    const dashboard = await openDashboard(page);

    await expect(dashboard.locator('.chip-active[data-section="civ"]')).toContainText('Łacińska');
    await expect(dashboard.locator('.civ-mixed')).toHaveAttribute('data-preview', '1');
    await expect(dashboard.locator('.civ-mixed-row').first()).toHaveAttribute('data-civ', 'latin');
    await expect(dashboard.locator('.civ-mixed-v2')).toHaveAttribute('data-model', 'latin');
    await expect(dashboard.locator('.civ-mixed-conflict')).toHaveCount(0);
    const v1 = (await dashboard.locator('.civ-mixed-v1').boundingBox())!;
    const v2 = (await dashboard.locator('.civ-mixed-v2').boundingBox())!;
    expect(v1.x + v1.width).toBeLessThanOrEqual(v2.x + 1);
  });

  test('negatywny: analiza bez ocen pytań — tooltip mówi o braku danych, nie pokazuje pustej listy', async ({ page }) => {
    await mockHtmlFixture(page, POLSKA, 'mock_polska.html');
    await mockAnalyzeFixturePatched(page, 'mock_polska_result.json', d => ({ ...d, raw_ratings: {}, surowe_oceny_indeksów: {} }));
    const dashboard = await openDashboard(page);
    await dashboard.locator('.why-tip-trigger[data-why="fam"]').hover();
    const tooltip = page.locator('#koneczny-why-tooltip');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('Brak ocen pytań dla tej sekcji');
    await expect(tooltip.locator('.why-evidence')).toHaveCount(0);
  });
});
