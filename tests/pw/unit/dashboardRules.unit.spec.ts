/**
 * TESTY JEDNOSTKOWE — reguły kodu (każdy naprawiony bug = test lub reguła).
 * Statyczna analiza extension/content.js, manifest.json i plików indices/.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const ROOT = path.resolve(__dirname, '../../..');
const contentJs = fs.readFileSync(path.join(ROOT, 'extension/content.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension/manifest.json'), 'utf8'));

function extractMeta(name: string): Record<string, { name: string; question: string }> {
  const m = contentJs.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n    \\});`));
  if (!m) throw new Error(`Brak słownika ${name} w content.js`);
  // eslint-disable-next-line no-new-func
  return new Function(`return (${m[1]});`)();
}

function indexQuestions(file: string): string[] {
  return fs.readFileSync(path.join(ROOT, 'indices', file), 'utf8')
    .split('\n').map(l => l.trim()).filter(l => /^\d+\.\s/.test(l));
}

test.describe('Reguła: stare przyciski info usunięte (zastąpione tooltipem na hover)', () => {
  test('brak .section-info-trigger / popovera / „Dlaczego ten wynik?”', () => {
    expect(contentJs).not.toContain('section-info-trigger');
    expect(contentJs).not.toContain('koneczny-section-info-popover');
    expect(contentJs).not.toContain('Dlaczego ten wynik?');
    expect(contentJs).not.toContain('chip-info-trigger');
  });
  test('tooltip „dlaczego” jest podpięty w dashboardzie', () => {
    expect(contentJs).toContain('id="koneczny-why-tooltip"');
    expect(contentJs).toContain('Why.bindWhyTooltips(');
    expect(contentJs).toContain('class="why-tip-trigger"');
  });
});

test.describe('Reguła: manifest ładuje moduł przed content.js', () => {
  test('services/whyTooltip.js jest przed content.js', () => {
    const js: string[] = manifest.content_scripts[0].js;
    expect(js.indexOf('services/whyTooltip.js')).toBeGreaterThanOrEqual(0);
    expect(js.indexOf('services/whyTooltip.js')).toBeLessThan(js.indexOf('content.js'));
  });
  test('negatywny: plik modułu istnieje', () => {
    expect(fs.existsSync(path.join(ROOT, 'extension/services/whyTooltip.js'))).toBeTruthy();
  });
  test('2.0: services/konecznyModel.js jest przed whyTooltip.js i content.js', () => {
    const js: string[] = manifest.content_scripts[0].js;
    expect(js.indexOf('services/konecznyModel.js')).toBeGreaterThanOrEqual(0);
    expect(js.indexOf('services/konecznyModel.js')).toBeLessThan(js.indexOf('services/whyTooltip.js'));
    expect(fs.existsSync(path.join(ROOT, 'extension/services/konecznyModel.js'))).toBeTruthy();
  });
});

test.describe('Reguła: gradient natężenia — bez ostrej krawędzi (bug „gradient niewidoczny”)', () => {
  test('content.js nie używa twardego przystanku koloru dla karty cywilizacji', () => {
    // Stara wersja: `${fill} ${score}%, ${0.06} ${score}%` → pasek postępu zamiast gradientu
    expect(contentJs).not.toMatch(/\$\{intensity\.score\}%, \$\{hexToRgba\(opt\.color, 0\.06\)\} \$\{intensity\.score\}%/);
    expect(contentJs).toContain('Why.intensityBackground(opt.color, intensity)');
  });
  test('aktywna karta zawsze widoczna (bug: wariant sakralny poza ekranem)', () => {
    // Karta wyniku: aktywna opcja jest jedyną kartą w .rc-value, nieaktywne są schowane pod „+N”,
    // więc nie ma już przewijanych rzędów chipów, w których aktywna mogłaby wypaść poza ekran.
    expect(contentJs).toContain('renderChips([active], active.key, sectionKey, intensity)');
    expect(contentJs).not.toContain('class="chip-row"');
  });
});

test.describe('Precyzja źródeł: pytania w dashboardzie vs pliki indices/', () => {
  const pairs: Array<[string, string]> = [
    ['LEGAL_DUALISM_META', 'LEGAL_DUALISM_INDEX'],
    ['PLURALISM_META', 'LAW_SOURCE_PLURALISM_INDEX'],
    ['PERSONALISM_META', 'PERSONALISM_INDEX'],
    ['CHURCH_META', 'CHURCH_INDEPENDENCE_INDEX'],
    ['CONSCIENCE_STATUS_META', 'CONSCIENCE_STATUS_INDEX'],
    ['ADMIN_RESP_META', 'ADMINISTRATIVE_RESPONSIBILITY_INDEX'],
    ['PUBLIC_MORALITY_META', 'PUBLIC_MORALITY_TOTALITY_INDEX'],
    ['ORGANISM_META', 'ORGANISM_MECHANISM_INDEX'],
    ['FAMILY_META', 'FAMILY_LAW_AUTONOMY_INDEX'],
    ['INHERITANCE_META', 'INHERITANCE_CONTINUITY_INDEX'],
    ['SACRALITY_META', 'SACRALITY_INDEX']
  ];
  for (const [meta, file] of pairs) {
    test(`${file}: liczba pytań w dashboardzie = liczba pytań w pliku (numer „pyt. N” ma sens)`, () => {
      expect(Object.keys(extractMeta(meta)).length).toBe(indexQuestions(file).length);
    });
  }
  test('LEGAL_DUALISM_INDEX pyt. 1 ma identyczną treść w dashboardzie i w pliku', () => {
    const meta = extractMeta('LEGAL_DUALISM_META');
    expect(`1. ${meta.PRIVATE_RIGHTS_SPHERE.question}`).toBe(indexQuestions('LEGAL_DUALISM_INDEX')[0]);
  });
  // Znany rozjazd (do poprawy w wersji 2.0): dashboard ma 13 pytań, plik indeksu 17.
  // test.fail → test „przechodzi”, dopóki bug istnieje; po naprawie zrobi się czerwony i trzeba zdjąć oznaczenie.
  test('ZNANY BUG: PROPERTY_RIGHTS_STABILITY_INDEX — 13 pytań w dashboardzie vs 17 w pliku', () => {
    test.fail();
    expect(Object.keys(extractMeta('PROPERTY_META')).length).toBe(indexQuestions('PROPERTY_RIGHTS_STABILITY_INDEX').length);
  });
});
