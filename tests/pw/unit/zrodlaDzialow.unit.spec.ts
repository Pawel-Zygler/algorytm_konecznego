/**
 * TESTY JEDNOSTKOWE — źródła per dział (Paweł 2026-12-19, makieta G):
 * kolejka działów (sectionQueue.js), sugestie i pole źródła (zrodlaSugestie.js),
 * zapytanie działu i S-01 dla kilku źródeł (llmV3.js), tekst ze strony HTML (sourceFetch.js).
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { pathToFileURL } from 'url';

const ROOT = path.resolve(__dirname, '../../..');
const Q = require(path.join(ROOT, 'extension/services/sectionQueue.js'));
const Z = require(path.join(ROOT, 'extension/services/zrodlaSugestie.js'));
const L = require(path.join(ROOT, 'extension/services/llmV3.js'));
const DATA = require(path.join(ROOT, 'extension/services/stwierdzeniaV3.js'));
const SF = pathToFileURL(path.join(ROOT, 'extension/services/sourceFetch.js')).href;

const rowsNew = () => Q.createRows(DATA.stwierdzenia);
const by = (rows: any[], p: string) => rows.find((r) => r.prefix === p);

test.describe('Unit: kolejka działów (sectionQueue.js)', () => {
  test('7 działów w kolejności macierzy, liczby pytań, Quincunx wyświetlany jako „Pięciomian”', () => {
    const rows = rowsNew();
    expect(rows.map((r: any) => r.prefix)).toEqual(['TP', 'PP', 'QX', 'ET', 'SD', 'US', 'CZ']);
    expect(rows.map((r: any) => r.count)).toEqual([19, 23, 16, 21, 18, 21, 13]);
    expect(Q.displayName(by(rows, 'QX'))).toBe('Pięciomian');
    expect(Q.displayName(by(rows, 'TP'))).toBe('Trójprawo');
    expect(rows.every((r: any) => r.mode === 'edit')).toBe(true);
  });

  test('przycisk zmienia się w miejscu: Zapisz → Start → (inny trwa) Do kolejki → W kolejce → Analizuje… → „N z M z cytatem”', () => {
    const rows = rowsNew();
    const tp = by(rows, 'TP');
    const pp = by(rows, 'PP');
    expect(Q.buttonFor(rows, tp).label).toBe('Zapisz');
    expect(Q.statusFor(rows, tp)).toBe('czeka na źródło');
    Q.save(tp);
    expect(Q.buttonFor(rows, tp)).toMatchObject({ label: 'Start', kind: 'primary', action: 'enqueue' });
    expect(Q.statusFor(rows, tp)).toBe('gotowy do startu');
    Q.enqueue(rows, tp);
    expect(Q.toLaunch(rows).map((r: any) => r.prefix)).toEqual(['TP']);
    Q.markRun(tp);
    expect(Q.buttonFor(rows, tp)).toMatchObject({ label: 'Analizuje…', disabled: true });
    expect(Q.statusFor(rows, tp)).toBe('ładowanie');
    Q.save(pp);
    expect(Q.buttonFor(rows, pp).label).toBe('Do kolejki');
    Q.markDone(tp, { answers: { 'TP-01': { odp: 'T' }, 'TP-02': { odp: '?' }, 'TP-03': { odp: 'P' } } });
    expect(Q.buttonFor(rows, tp)).toMatchObject({ label: '2 z 19 z cytatem', kind: 'link', action: 'toggle' });
    expect(Q.buttonFor(rows, pp).label).toBe('Start'); // nic już nie trwa
  });

  test('najwyżej 2 działy naraz, reszta czeka w kolejności dodania z numerem miejsca', () => {
    const rows = rowsNew();
    expect(Q.enqueueAll(rows)).toBe(7);
    const first = Q.toLaunch(rows);
    expect(first.map((r: any) => r.prefix)).toEqual(['TP', 'PP']);
    first.forEach(Q.markRun);
    expect(Q.toLaunch(rows)).toEqual([]);
    expect(Q.statusFor(rows, by(rows, 'QX'))).toBe('w kolejce · 1.');
    expect(Q.statusFor(rows, by(rows, 'CZ'))).toBe('w kolejce · 5.');
    Q.markDone(by(rows, 'PP'), { answers: {} });
    expect(Q.toLaunch(rows).map((r: any) => r.prefix)).toEqual(['QX']);
    expect(Q.sessionState(rows)).toBe('running');
  });

  test('Stop: w toku i w kolejce wracają do „gotowy do startu”, gotowe zostają; potem stan „zatrzymano”', () => {
    const rows = rowsNew();
    Q.enqueueAll(rows);
    Q.toLaunch(rows).forEach(Q.markRun);
    Q.markDone(by(rows, 'TP'), { answers: {} });
    const cut = Q.stopAll(rows);
    expect(cut.map((r: any) => r.prefix)).toEqual(['PP']);
    expect(by(rows, 'TP').mode).toBe('done');
    expect(rows.filter((r: any) => r.mode === 'saved').length).toBe(6);
    expect(Q.sessionState(rows, { stopped: true })).toBe('stopped');
    expect(Q.pendingRows(rows).length).toBe(6);
  });

  test('Edytuj zdejmuje dział z kolejki; błąd daje „Ponów”; 7 gotowych = stan „gotowe”', () => {
    const rows = rowsNew();
    const tp = by(rows, 'TP');
    Q.save(tp);
    Q.enqueue(rows, tp);
    expect(Q.edit(tp)).toBe(true);
    expect(tp.mode).toBe('edit');
    expect(Q.toLaunch(rows)).toEqual([]);
    Q.markError(tp, 'HTTP 403');
    expect(Q.buttonFor(rows, tp).label).toBe('Ponów');
    expect(Q.sessionState(rows)).toBe('error');
    rows.forEach((r: any) => Q.markDone(r, { answers: {} }));
    expect(Q.allDone(rows)).toBe(true);
    expect(Q.sessionState(rows)).toBe('done');
  });

  test('negatywny: niedozwolone przejścia nic nie zmieniają (gotowy dział nie wraca do kolejki, w toku nie edytujesz)', () => {
    const rows = rowsNew();
    const tp = by(rows, 'TP');
    Q.markDone(tp, { answers: {} });
    expect(Q.enqueue(rows, tp)).toBe(false);
    expect(Q.save(tp)).toBe(false);
    const pp = by(rows, 'PP');
    Q.enqueue(rows, pp);
    Q.markRun(pp);
    expect(Q.edit(pp)).toBe(false);
    expect(Q.removeSource(pp, 0)).toBe(false);
    expect(Q.enqueueAll(rows)).toBe(5); // bez gotowego i bez tego w toku
  });

  test('źródła: bez duplikatów, migawka do zapamiętania, odtworzenie przy kolejnym otwarciu', () => {
    const rows = rowsNew();
    const tp = by(rows, 'TP');
    expect(Q.addSource(tp, { label: 'KRO', url: 'https://a.pl/kro.pdf' })).toBe(true);
    expect(Q.addSource(tp, { label: 'KRO 2', url: 'https://a.pl/kro.pdf' })).toBe(false);
    expect(Q.addSource(tp, { label: 'Tekst', text: 'x'.repeat(250) })).toBe(true);
    const snap = Q.sourcesSnapshot(rows);
    expect(Object.keys(snap)).toEqual(['TP']);
    expect(snap.TP[0]).toEqual({ label: 'KRO', url: 'https://a.pl/kro.pdf' });
    const again = Q.createRows(DATA.stwierdzenia, snap);
    expect(by(again, 'TP').srcs.length).toBe(2);
    expect(by(again, 'PP').srcs.length).toBe(0);
  });
});

test.describe('Unit: sugestie źródeł i pole źródła (zrodlaSugestie.js)', () => {
  test('fraza z tytułu strony; dla „Polska” po 3 sugestie na każdy dział, z adresem ISAP i pytaniami', () => {
    expect(Z.phraseFromTitle('Polska – Wikipedia, wolna encyklopedia')).toBe('Polska');
    for (const p of ['TP', 'PP', 'QX', 'ET', 'SD', 'US', 'CZ']) {
      const s = Z.suggestionsFor('Polska', p);
      expect(s.length, p).toBe(3);
      for (const g of s) {
        expect(g.url).toMatch(/^https:\/\/api\.sejm\.gov\.pl\/eli\/acts\/DU\/\d{4}\/\d+\/text\.pdf$/);
        expect(g.q).toMatch(new RegExp(`^${p}-\\d{2}`));
      }
    }
    expect(Z.suggestionsFor('Rzeczpospolita Polska', 'SD')[0].label).toContain('Konkordat');
  });

  test('negatywny: inna fraza nie dostaje zmyślonych sugestii; Kodeks karny wykonawczy (DU 2026/1307) nie jest Kodeksem karnym', () => {
    expect(Z.suggestionsFor('Japonia', 'TP')).toEqual([]);
    expect(Z.hasSuggestions('Japonia')).toBe(false);
    const kk = Z.suggestionsFor('Polska', 'ET').find((g: any) => g.label.startsWith('Kodeks karny'));
    expect(kk.url).toContain('/2026/1342/');
  });

  test('pole źródła: link = do pobrania, długi tekst = tekst źródła, sama nazwa = błąd', () => {
    const a = Z.parseSourceInput('https://pl.wikipedia.org/wiki/Si%C5%82y_Zbrojne_RP');
    expect(a.source).toEqual({ label: 'pl.wikipedia.org · Siły Zbrojne RP', url: 'https://pl.wikipedia.org/wiki/Si%C5%82y_Zbrojne_RP' });
    const b = Z.parseSourceInput(`Art. 1. ${'Rzeczpospolita Polska jest dobrem wspólnym. '.repeat(10)}`);
    expect(b.source.text.length).toBeGreaterThan(200);
    expect(b.source.label.startsWith('Wklejony tekst:')).toBe(true);
    expect(Z.parseSourceInput('Kodeks rodzinny').error).toBe('name-only');
    expect(Z.parseSourceInput('   ').error).toBe('empty');
  });
});

test.describe('Unit: zapytanie działu z kilkoma źródłami (llmV3.js)', () => {
  test('pytania działu: legenda źródeł i pole „zrodlo” tylko przy własnych źródłach', () => {
    const one = L.sectionHead('TP', ['ta strona']);
    expect(one).not.toContain('zrodlo');
    expect(one).toContain('TP_01:');
    const two = L.sectionHead('TP', ['ta strona', 'KRO']);
    expect(two).toContain('0 = ta strona; 1 = KRO');
    expect(L.sectionSchema('TP', ['ta strona', 'KRO']).properties.TP_19.properties.zrodlo).toEqual({ type: 'INTEGER' });
    expect(L.sectionSchema('TP', ['ta strona']).properties.TP_19.properties.zrodlo).toBeUndefined();
    expect(Object.keys(L.sectionSchema('SD', ['a'], 'SD-02').properties)).toEqual(['SD_02']);
    expect(L.sourceTextBlock(0, 'ta strona', 'TEKST')).toBe('=== ŹRÓDŁO 0: TA STRONA ===\nTEKST\n=== KONIEC ŹRÓDŁA 0 ===');
  });

  test('S-01 dla kilku źródeł: cytat ze źródła tekstowego = sprawdzony i podpisany tym źródłem', () => {
    const v = L.verifySection({
      TP_01: { odp: 'T', cytat: 'małżeństwo jest związkiem kobiety i mężczyzny', strona: '3', zrodlo: 0 },
      TP_02: { odp: 'T', cytat: 'tego nie ma nigdzie w tekstach' },
    }, [{ label: 'ta strona', text: 'Wstęp. Małżeństwo jest związkiem kobiety i mężczyzny.' }, { label: 'KRO', text: 'Art. 1. Coś innego.' }]);
    expect(v.answers['TP-01']).toMatchObject({ odp: 'T', zweryfikowany: true, zrodlo: 'ta strona' });
    expect(v.answers['TP-02'].odp).toBe('?');
    expect(v.downgraded.map((d: any) => d.id)).toEqual(['TP-02']);
    const w = L.verifySection({ TP_03: { odp: 'F', cytat: 'Art. 1. Coś innego', zrodlo: 0 } },
      [{ label: 'ta strona', text: 'Wstęp.' }, { label: 'KRO', text: 'Art. 1. Coś innego.' }]);
    expect(w.answers['TP-03'].zrodlo).toBe('KRO'); // źródło z tekstu, nie z pola modelu
  });

  test('S-01 z PDF: cytat spoza tekstów zostaje jako niesprawdzony z PDF (źródło wg modelu); bez PDF byłby „?”', () => {
    const src = [{ label: 'ta strona', text: 'Wstęp.' }, { label: 'Konkordat', text: null }];
    const v = L.verifySection({ SD_03: { odp: 'T', cytat: 'Kościół katolicki jest niezależny', zrodlo: 1 } }, src);
    expect(v.answers['SD-03']).toMatchObject({ odp: 'T', zweryfikowany: false, zrodlo: 'Konkordat' });
    const p = L.verifySection({ SD_04: { odp: 'P', cytat: 'tylko za' } }, src);
    expect(p.answers['SD-04'].odp).toBe('?'); // P bez cytatu przeciw
  });
});

test.describe('Unit: tekst ze strony źródła (sourceFetch.js)', () => {
  test('HTML → tekst: bez skryptów, menu i przypisów, encje zamienione', async () => {
    const SFm = await import(SF);
    const t = SFm.htmlToText('<html><head><title>x</title></head><body><nav>Menu</nav><h1>Siły&nbsp;Zbrojne</h1><p>Armia &bdquo;ludowa&rdquo; &amp; zawodowa<sup class="reference">[1]</sup>.</p><script>alert(1)</script></body></html>');
    expect(t).toBe('Siły Zbrojne\nArmia „ludowa” & zawodowa.');
    expect(SFm.isHttpUrl('https://a.pl/x')).toBe(true);
    expect(SFm.isHttpUrl('javascript:alert(1)')).toBe(false);
  });

  test('pamięć źródeł: ten sam link w dwóch działach pobierany raz; nieudane pobranie nie zostaje w pamięci', async () => {
    const SFm = await import(SF);
    SFm.clearSourceCache();
    const real = globalThis.fetch;
    let n = 0;
    let fail = true;
    globalThis.fetch = (async () => {
      n += 1;
      if (fail) return { ok: false, status: 503, headers: new Map(), text: async () => '' };
      return { ok: true, status: 200, headers: new Map([['content-type', 'text/html']]), text: async () => `<p>${'Tekst źródła o wojsku. '.repeat(5)}</p>` };
    }) as any;
    try {
      await expect(SFm.resolveSource({ label: 'A', url: 'https://a.pl/w' }, 'k')).rejects.toThrow('HTTP 503');
      fail = false;
      const a = await SFm.resolveSource({ label: 'A', url: 'https://a.pl/w' }, 'k');
      const b = await SFm.resolveSource({ label: 'B', url: 'https://a.pl/w' }, 'k');
      expect(a.kind).toBe('html');
      expect(b.text).toBe(a.text);
      expect(b.label).toBe('B');
      expect(n).toBe(2); // 1 nieudane + 1 udane, drugie użycie z pamięci
      const pasted = await SFm.resolveSource({ label: 'Wklejony', text: '  Tekst wklejony  ' }, 'k');
      expect(pasted).toMatchObject({ kind: 'text', text: 'Tekst wklejony' });
      expect(n).toBe(2);
    } finally {
      globalThis.fetch = real;
      SFm.clearSourceCache();
    }
  });
});
