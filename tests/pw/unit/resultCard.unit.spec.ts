/**
 * TESTY JEDNOSTKOWE (podstawa piramidy) — extension/services/resultCard.js
 * „Karta wyniku” (kompaktowy widok wyników, wariant A). Pozytywne i negatywne przypadki.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const RC = require(path.resolve(__dirname, '../../../extension/services/resultCard.js'));
const ROOT = path.resolve(__dirname, '../../..');
const contentJs = fs.readFileSync(path.join(ROOT, 'extension/content.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension/manifest.json'), 'utf8'));

const OPTS = [
  { key: 'dualism', label: 'Dualizm' },
  { key: 'monism_public', label: 'Monizm publiczny' },
  { key: 'monism_private', label: 'Monizm prywatny' },
  { key: 'no_data', label: 'Brak danych w tekście' }
];

test.describe('splitOptions', () => {
  test('wydziela aktywną opcję i zachowuje kolejność nieaktywnych', () => {
    const { active, inactive } = RC.splitOptions(OPTS, 'monism_public');
    expect(active.key).toBe('monism_public');
    expect(inactive.map((o: any) => o.key)).toEqual(['dualism', 'monism_private', 'no_data']);
  });
  test('negatywny: nieznany klucz → brak aktywnej, wszystkie nieaktywne', () => {
    const { active, inactive } = RC.splitOptions(OPTS, 'xyz');
    expect(active).toBeNull();
    expect(inactive).toHaveLength(4);
  });
  test('negatywny: brak opcji / null w liście nie psuje podziału', () => {
    expect(RC.splitOptions(undefined, 'a')).toEqual({ active: null, inactive: [] });
    expect(RC.splitOptions([null, OPTS[0]], 'dualism').inactive).toEqual([]);
  });
});

test.describe('toggleLabel / toggleAriaLabel', () => {
  test('zwinięte „+N”, rozwinięte „zwiń” / „less”', () => {
    expect(RC.toggleLabel(4, false, 'pl')).toBe('+4');
    expect(RC.toggleLabel(4, true, 'pl')).toBe('zwiń');
    expect(RC.toggleLabel(4, true, 'en')).toBe('less');
  });
  test('negatywny: ujemna lub nieliczbowa liczba → +0', () => {
    expect(RC.toggleLabel(-3, false, 'pl')).toBe('+0');
    expect(RC.toggleLabel('abc', false, 'pl')).toBe('+0');
  });
  test('opis dla czytnika ekranu zawiera nazwę wiersza i liczbę', () => {
    expect(RC.toggleAriaLabel(4, 'Prawo', 'pl')).toBe('Pokaż pozostałe opcje (4): Prawo');
    expect(RC.toggleAriaLabel(1, 'Law', 'en')).toBe('Show 1 other option: Law');
  });
});

test.describe('stepStatus (pasek kroków rozwoju)', () => {
  test('osiągnięty krok wygrywa z jego stanem', () => {
    expect(RC.stepStatus(2, 2, 'yes')).toBe('reached');
  });
  test('wcześniejsze kroki z „tak” lub punktem wyjścia są zaliczone', () => {
    expect(RC.stepStatus(0, 2, 'start')).toBe('done');
    expect(RC.stepStatus(1, 2, 'yes')).toBe('done');
  });
  test('krok w toku oznaczony osobno', () => {
    expect(RC.stepStatus(3, 2, 'partly')).toBe('partly');
  });
  test('negatywny: późniejszy krok z „tak” nie jest zaliczony (bez osiągnięcia wcześniejszych)', () => {
    expect(RC.stepStatus(4, 2, 'yes')).toBe('open');
    expect(RC.stepStatus(3, 2, 'not_reached')).toBe('open');
    expect(RC.stepStatus(1, 2, 'unknown')).toBe('open');
  });
});

test.describe('Reguła: karta wyniku w content.js (wariant A)', () => {
  test('manifest ładuje resultCard.js przed content.js', () => {
    const js: string[] = manifest.content_scripts[0].js;
    expect(js.indexOf('services/resultCard.js')).toBeGreaterThanOrEqual(0);
    expect(js.indexOf('services/resultCard.js')).toBeLessThan(js.indexOf('content.js'));
  });
  test('5 wierszy z opcjami renderowanych przez renderResultRow (ⓘ zostaje w renderChips)', () => {
    for (const sec of ['civ', 'legal', 'rel', 'goal', 'fam']) {
      expect(contentJs).toMatch(new RegExp(`renderResultRow\\([^\\n]*'${sec}'`));
    }
    expect(contentJs).toContain('RC.bindToggles(content');
    expect(contentJs).toContain('RC.bindStageRail(');
  });
  test('negatywny: zdublowane kafelki statusu i stare schody usunięte', () => {
    for (const gone of ["'DOMINACJA'", "'TRÓJPRAWO'", "'OSOBA / KLAN'", 'mountainOrder', 'stg-curr-pill', '6 Status Cards Grid']) {
      expect(contentJs).not.toContain(gone);
    }
  });
  test('negatywny: nieaktywne opcje nie są już renderowane jako pełny rząd chipów', () => {
    expect(contentJs).not.toMatch(/renderChips\((civ|legal|rel|goal|fam)Options, active\w+Key/);
  });
});

test.describe('Reguła: pełny ekran wykorzystuje szerokość (3 sekcje obok siebie)', () => {
  test('dashboard ma sekcje Wynik, Klucz Konecznego i Profil w tej kolejności', () => {
    const iR = contentJs.indexOf('dash-col dash-col--result');
    const iT = contentJs.indexOf('dash-col dash-col--tree');
    const iP = contentJs.indexOf('dash-col dash-col--profile');
    expect(iR).toBeGreaterThan(0);
    expect(iT).toBeGreaterThan(iR);
    expect(iP).toBeGreaterThan(iT);
  });
  test('na pełnym ekranie siatka 3 kolumn z obszarami result/tree/profile', () => {
    expect(contentJs).toContain('grid-template-areas: "result tree profile" !important;');
  });
  test('negatywny: dashboard na pełnym ekranie nie jest ograniczony do 1240 px', () => {
    expect(contentJs).not.toContain('max-width: 1240px !important;');
  });
});

// eslint-disable-next-line @typescript-eslint/no-var-requires
require(path.resolve(__dirname, '../../../extension/services/konecznyModel.js'));
const KM = (globalThis as any).KonecznyModel;
const factsOf = (a: Record<string, string>) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, { answer: v }]));
const MIXED_LATIN = {
  religion_governs_all_law: 'no', forces_supremacy: 'spiritual', family_emancipation: 'no', marriage_form: 'monogamy',
  public_law_separate: 'yes', public_law_under_ethics: 'partly', camp_order: 'social', society_strata: 'yes', nation: 'yes', time_stage: 'historicism'
};

test.describe('mixedNearest — najbliższe modele dla mieszanki', () => {
  test('zwraca 3 najbliższe od największego, z zaokrągleniem', () => {
    const r = RC.mixedNearest([{ key: 'chinese', pct: 45 }, { key: 'latin', pct: 85.4 }, { key: 'arab', pct: 42 }, { key: 'byzantine', pct: 57 }]);
    expect(r.map((x: any) => [x.key, x.pct])).toEqual([['latin', 85], ['byzantine', 57], ['chinese', 45]]);
  });
  test('z prawdziwego similarity(): łacińska 85, bizantyńska 57, chińska 45', () => {
    const r = RC.mixedNearest(KM.similarity(factsOf(MIXED_LATIN)), 3);
    expect(r.map((x: any) => [x.key, x.pct])).toEqual([['latin', 85], ['byzantine', 57], ['chinese', 45]]);
  });
  test('negatywny: pomija modele bez danych (pct null) i śmieci; pusta lista → []', () => {
    expect(RC.mixedNearest([{ key: 'jewish', pct: null }, null, { key: 'latin', pct: NaN }, { key: 'arab', pct: 30 }]).map((x: any) => x.key)).toEqual(['arab']);
    expect(RC.mixedNearest(undefined)).toEqual([]);
  });
  test('negatywny: nie zmienia wejścia i obcina do 0–100', () => {
    const input = [{ key: 'a', pct: 120 }, { key: 'b', pct: -5 }];
    const r = RC.mixedNearest(input, 2);
    expect(r.map((x: any) => x.pct)).toEqual([100, 0]);
    expect(input[0].pct).toBe(120);
  });
});

test.describe('mixedConflict — odpowiedź, która rozbija klucz', () => {
  test('siły duchowe bez emancypacji rodziny → warunek konieczny (s. 227–228)', () => {
    const r = RC.mixedConflict(factsOf(MIXED_LATIN), 'pl');
    expect(r.code).toBe('spiritual_without_conditions');
    expect(r.facts).toEqual(['forces_supremacy', 'family_emancipation']);
    expect(r.text).toBe('Siły duchowe mają pierwszeństwo (cecha modelu łacińskiego), ale rodzina nie jest wyemancypowana spod rodu (warunek konieczny, O wielości cywilizacji, s. 227–228).');
  });
  test('dwa niespełnione warunki → liczba mnoga', () => {
    const r = RC.mixedConflict(factsOf({ ...MIXED_LATIN, public_law_under_ethics: 'no' }), 'pl');
    expect(r.text).toContain('rodzina nie jest wyemancypowana spod rodu i władza publiczna nie podlega etyce (warunki konieczne');
  });
  test('odrębne prawo publiczne bez emancypacji rodziny', () => {
    const r = RC.mixedConflict(factsOf({ ...MIXED_LATIN, forces_supremacy: 'physical' }), 'pl');
    expect(r.code).toBe('public_law_without_family');
  });
  test('monogamia przy prawie prywatnym, EN', () => {
    const r = RC.mixedConflict(factsOf({ ...MIXED_LATIN, forces_supremacy: 'physical', public_law_separate: 'no' }), 'en');
    expect(r.code).toBe('monogamy_private_law');
    expect(r.text).toContain('does not fit any branch of the key');
  });
  test('negatywny: wynik łaciński i sakralny → null', () => {
    expect(RC.mixedConflict(factsOf({ ...MIXED_LATIN, family_emancipation: 'yes' }), 'pl')).toBeNull();
    expect(RC.mixedConflict(factsOf({ ...MIXED_LATIN, religion_governs_all_law: 'yes' }), 'pl')).toBeNull();
    expect(RC.mixedConflict({}, 'pl')).toBeNull();
    expect(RC.mixedConflict(undefined, 'pl')).toBeNull();
  });
  test('zgodność z classify(): mieszanka wtedy i tylko wtedy, gdy klucz zwraca „mixed” (wszystkie kombinacje)', () => {
    const ids = ['religion_governs_all_law', 'forces_supremacy', 'family_emancipation', 'public_law_separate', 'public_law_under_ethics', 'camp_order', 'marriage_form'];
    const answers = ids.map(id => KM.MODEL.facts.find((f: any) => f.id === id).answers as string[]);
    let checked = 0;
    let mixed = 0;
    const walk = (i: number, acc: Record<string, string>) => {
      if (i === ids.length) {
        const facts = factsOf(acc);
        const isMixed = KM.classify(facts).key === 'mixed';
        const c = RC.mixedConflict(facts, 'pl');
        if (isMixed !== (c !== null)) throw new Error('rozbieżność dla ' + JSON.stringify(acc));
        checked += 1;
        if (isMixed) mixed += 1;
        return;
      }
      for (const a of answers[i]) walk(i + 1, { ...acc, [ids[i]]: a });
    };
    walk(0, {});
    expect(checked).toBeGreaterThan(10000);
    expect(mixed).toBeGreaterThan(0);
  });
});

test.describe('mixedFactCells + profileAgreement — wariant 2 karty mieszanki', () => {
  test('przykład: względem łacińskiej 8 zgodnych, 1 częściowo, 1 sprzeczne (rodzina)', () => {
    const r = RC.mixedFactCells(KM.profileAgreement(factsOf(MIXED_LATIN), 'latin'));
    expect([r.agree, r.partly, r.conflict, r.known]).toEqual([8, 1, 1, 10]);
    expect(r.cells.find((c: any) => c.state === 'no').fact).toBe('family_emancipation');
    expect(r.cells.find((c: any) => c.state === 'partly').fact).toBe('public_law_under_ethics');
  });
  test('zgodność per pytanie daje to samo podobieństwo co similarity()', () => {
    const facts = factsOf(MIXED_LATIN);
    for (const s of KM.similarity(facts)) {
      const list = KM.profileAgreement(facts, s.key).filter((x: any) => x.agreement !== null);
      if (s.pct === null) continue;
      const mean = list.reduce((a: number, x: any) => a + x.agreement, 0) / list.length;
      expect(Math.round(mean * 100)).toBe(s.pct);
    }
  });
  test('negatywny: brak danych → pole „nodata”, nie liczy się do znanych', () => {
    const r = RC.mixedFactCells(KM.profileAgreement(factsOf({ ...MIXED_LATIN, nation: 'no_data' }), 'latin'));
    expect(r.cells.find((c: any) => c.fact === 'nation').state).toBe('nodata');
    expect(r.known).toBe(9);
  });
  test('negatywny: nieznany model i śmieci na wejściu → puste pola, bez błędu', () => {
    expect(KM.profileAgreement({}, 'atlantis')).toEqual([]);
    expect(RC.mixedFactCells(undefined)).toEqual({ cells: [], agree: 0, partly: 0, conflict: 0, known: 0 });
    expect(RC.mixedFactCells([null, { fact: 'x', agreement: NaN }]).cells[0].state).toBe('nodata');
  });
});

test.describe('variantModelKey — model dla wariantu 2', () => {
  const PROFILES = ['latin', 'byzantine', 'chinese', 'arab', 'brahmin', 'turanian', 'jewish'];
  test('przypisana cywilizacja z profilem ma pierwszeństwo przed najbliższym modelem', () => {
    expect(RC.variantModelKey('byzantine', [{ key: 'latin' }], PROFILES)).toBe('byzantine');
  });
  test('mieszanka, nierozstrzygnięta i sakralna bez wariantu → najbliższy model', () => {
    for (const k of ['syncretic', 'undetermined', 'sacral']) expect(RC.variantModelKey(k, [{ key: 'latin' }, { key: 'arab' }], PROFILES)).toBe('latin');
  });
  test('negatywny: brak najbliższych i brak profilu → null', () => {
    expect(RC.variantModelKey('syncretic', [], PROFILES)).toBeNull();
    expect(RC.variantModelKey('atlantis', [{ key: 'mu' }], PROFILES)).toBeNull();
  });
});

test.describe('content.js — karta mieszanki', () => {
  test('renderuje wariant 1 (lewa) i wariant 2 (prawa) oraz zdanie o sprzeczności pod wierszem cywilizacji', () => {
    expect(contentJs).toContain('RCm.mixedNearest(spectrumItems, 3)');
    expect(contentJs).toContain('RCm.mixedConflict(kFacts, currentLanguage)');
    expect(contentJs).toContain('RCm.mixedFactCells(KM.profileAgreement(kFacts, top.key))');
    // Tymczasowy podgląd przy każdym wyniku; sprzeczność w kluczu tylko dla mieszanki
    expect(contentJs).toContain('const CIV_VARIANTS_PREVIEW_ALL = true;');
    expect(contentJs).toContain("const conflict = isMixed ? RCm.mixedConflict(kFacts, currentLanguage) : null;");
    expect(contentJs).toContain('<div class="civ-mixed-variants">${v1Html}${v2Html}</div>');
    expect(contentJs).toMatch(/\$\{civIntensityLegendHtml\}\s*\$\{civMixedHtml\}/);
  });
});
