const { defineConfig, devices } = require('@playwright/test');

// Piramida testów (od dołu): unit (dużo, bez przeglądarki) → integration (średnio, przeglądarka bez wtyczki)
// → e2e (mało, prawdziwa wtyczka w Chromium). Uruchamianie: npm run test:unit | test:integration | test:e2e | test:pyramid
const chromiumLaunch = process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};

module.exports = defineConfig({
  testDir: './e2e/specs',
  timeout: 45000,
  expect: {
    timeout: 10000,
  },
  // Visual regression (e2e/specs/v3-visual.spec.ts): brakujący wzorzec zapisuje się bez błędu,
  // istniejący porównuje się z zrzutem. Wzorce są per system (sufiks platformy w nazwie pliku).
  updateSnapshots: 'missing',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1, // Single worker avoids extension profile lock

  // Reporter strategy: List for terminal, HTML for visual inspection, JSON for data dumps
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/summary.json' }]
  ],

  outputDir: 'test-results',

  use: {
    // Feature 3: Full Diagnostic Data Collection on Failure
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: process.env.PW_NO_VIDEO ? 'off' : 'retain-on-failure', // PW_NO_VIDEO=1 gdy brak ffmpeg (sandbox)
    viewport: { width: 1440, height: 900 },
  },

  projects: [
    {
      // Podstawa piramidy: czyste funkcje i reguły kodu, bez przeglądarki (milisekundy)
      name: 'unit',
      testDir: './tests/pw/unit',
      testMatch: /.*\.unit\.spec\.ts/,
    },
    {
      // Środek piramidy: moduły + DOM + CSS w prawdziwym Chromium, bez wtyczki
      name: 'integration',
      testDir: './tests/pw/integration',
      testMatch: /.*\.int\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
        launchOptions: chromiumLaunch,
      },
    },
    {
      // Szczyt piramidy: wtyczka załadowana w Chromium (fixture e2e/fixtures/extension.fixture.ts)
      name: 'chromium-extension',
      testDir: './e2e/specs',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
});
