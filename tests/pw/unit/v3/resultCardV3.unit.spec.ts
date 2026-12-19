/**
 * Logika sekcji karty v3 (extension/services/resultCardV3.js), podstawa piramidy, bez przeglądarki.
 * Sekcje: 1B macierz wet, 2B trójprawo, 3B współmierność 5 działów, 4C pytania kluczowe, 5B mapa odpowiedzi.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { ROOT, CIVS, STATEMENTS, BY_ID, PARTIES } from './v3helpers';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const card = require(path.join(ROOT, 'extension/services/resultCardV3.js'));
const PIS = PARTIES.find(p => p.id === 'pis')!.odpowiedzi;
const MIXED_PIS = {
  version: '3.0.0', key: 'mixed', status: 'mixed', candidate: 'latin', dominant: 'latin', forces: null,
  broken_vetoes: [{ id: 'QX-07', civ: 'latin', kind: 'brak→wyklucza', answer: 'P' }],
  unchecked_vetoes: [], foreign: [], path: [], answered: 6,
  vetoes_by_civ: { latin: [{ id: 'QX-07', kind: 'brak→wyklucza', answer: 'P' }] },
};

test.describe('[v3] Karta: dane wejściowe', () => {
  test('answerOf przyjmuje napis i obiekt, nieznane wartości → „?”', () => {
    expect(card.answerOf({ 'TP-01': 'T' }, 'TP-01').odp).toBe('T');
    expect(card.answerOf(PIS, 'QX-07')).toMatchObject({ odp: 'P', strona: '15', strona_przeciw: '15' });
    expect(card.answerOf({}, 'TP-01').odp).toBe('?');
    expect(card.answerOf({ 'TP-01': 'X' }, 'TP-01').odp).toBe('?');
    expect(card.answerOf(null, 'TP-01').odp).toBe('?');
  });

  test('podział trójprawa i działów quincunxa obejmuje każde stwierdzenie TP i QX dokładnie raz', () => {
    for (const [prefix, groups, whole] of [
      ['TP', card.TP_PILLARS, ['TP-18', 'TP-19']],
      ['QX', card.QX_AREAS, ['QX-01', 'QX-03', 'QX-04', 'QX-13', 'QX-14']],
    ] as const) {
      const ids = [...(groups as any[]).flatMap(g => g.ids), ...whole];
      expect(new Set(ids).size, prefix).toBe(ids.length);
      expect(ids.sort(), prefix).toEqual(STATEMENTS.filter(s => s.id.startsWith(prefix + '-')).map(s => s.id).sort());
    }
  });

  test('countAnswered liczy tylko odpowiedzi inne niż „?”', () => {
    expect(card.countAnswered(STATEMENTS, PIS)).toBe(6);
    expect(card.countAnswered(STATEMENTS, { 'TP-01': '?' })).toBe(0);
  });
});

test.describe('[v3] 1B macierz wet', () => {
  test('PiS: dobro/quincunx łacińskiej złamane, łacina ma weta w każdym wyznaczniku z wetem', () => {
    const m = card.vetoMatrix(STATEMENTS, MIXED_PIS, PIS);
    expect(m.map((r: any) => r.prefix)).toEqual(['TP', 'PP', 'QX', 'ET', 'SD', 'US', 'CZ']);
    const qxLatin = m.find((r: any) => r.prefix === 'QX').cells.find((c: any) => c.civ === 'latin');
    expect(qxLatin.state).toBe('broken');
    expect(qxLatin.brokenIds).toEqual(['QX-07']);
  });

  test('stan komórki: none bez weta, unknown gdy weto bez odpowiedzi, ok gdy odpowiedź nie łamie', () => {
    const empty = { ...MIXED_PIS, broken_vetoes: [], vetoes_by_civ: {} };
    for (const r of card.vetoMatrix(STATEMENTS, empty, {})) {
      for (const c of r.cells) {
        const hasVeto = STATEMENTS.some(s => s.id.startsWith(r.prefix + '-') && s.veto[c.civ as (typeof CIVS)[number]]);
        expect(c.state, `${r.prefix}/${c.civ}`).toBe(hasVeto ? 'unknown' : 'none');
      }
    }
    // wszystkie weta łaciny w ET z odpowiedzią nie łamiącą → ok
    const etLatin = STATEMENTS.filter(s => s.id.startsWith('ET-') && s.veto.latin);
    const fine = Object.fromEntries(etLatin.map(s => [s.id, s.veto.latin === 'brak→wyklucza' ? 'T' : 'F']));
    const cell = card.vetoMatrix(STATEMENTS, empty, fine).find((r: any) => r.prefix === 'ET').cells.find((c: any) => c.civ === 'latin');
    expect(cell.state).toBe('ok');
  });

  test('negatywny: macierz nie wymyśla złamań — bez wyniku nic nie jest „broken”', () => {
    const m = card.vetoMatrix(STATEMENTS, null, { 'QX-07': 'F' });
    expect(m.flatMap((r: any) => r.cells).filter((c: any) => c.state === 'broken')).toHaveLength(0);
  });
});

test.describe('[v3] 2B trójprawo', () => {
  test('trzy prawa: rodzina, własność, dziedziczenie; PiS ma dane tylko w rodzinie → brak danych o spójności', () => {
    const tp = card.trojprawo(STATEMENTS, PIS);
    expect(tp.pillars.map((p: any) => p.key)).toEqual(['rodzina', 'wlasnosc', 'dziedziczenie']);
    expect(tp.pillars[0].answered).toBe(1);
    expect(tp.pillars[0].civs).toEqual(CIVS.filter(c => ['T', '?'].includes(BY_ID['TP-01'].wartosci[c])));
    expect(tp.coherence).toBe('no_data');
  });

  test('profil łaciński we wszystkich trzech prawach → spójne, wspólna łacina', () => {
    const ids = card.TP_PILLARS.flatMap((p: any) => p.ids);
    const ans = Object.fromEntries(ids.map((id: string) => [id, BY_ID[id].wartosci.latin]));
    const tp = card.trojprawo(STATEMENTS, ans);
    expect(tp.coherence).toBe('coherent');
    expect(tp.common).toContain('latin');
  });

  test('negatywny: TP-18 = F → sprzeczne, nawet bez innych odpowiedzi', () => {
    expect(card.trojprawo(STATEMENTS, { 'TP-18': 'F' }).coherence).toBe('contradictory');
  });

  test('negatywny: prawa z różnych cywilizacji bez wspólnej → sprzeczne', () => {
    const [rodzina, wlasnosc] = card.TP_PILLARS;
    // znajdź parę cywilizacji i stwierdzeń, gdzie kolumny się wykluczają
    let ans: Record<string, string> | null = null;
    for (const a of rodzina.ids) for (const b of wlasnosc.ids) {
      const t: Record<string, string> = { [a]: 'T', [b]: 'T' };
      const civsA = CIVS.filter(c => ['T', '?'].includes(BY_ID[a].wartosci[c]));
      const civsB = CIVS.filter(c => ['T', '?'].includes(BY_ID[b].wartosci[c]));
      if (civsA.length && civsB.length && !civsA.some(c => civsB.includes(c))) { ans = t; break; }
    }
    test.skip(!ans, 'brak takiej pary w danych');
    expect(card.trojprawo(STATEMENTS, ans!).coherence).toBe('contradictory');
  });
});

test.describe('[v3] 3B współmierność 5 działów', () => {
  test('pięć działów, Dobro w środku listy; PiS: Dobro ma dwie metody (cytat przeciw), więc niewspółmierne', () => {
    const qx = card.quincunx(STATEMENTS, PIS);
    expect(qx.areas.map((a: any) => a.key)).toEqual(['prawda', 'zdrowie', 'dobro', 'dobrobyt', 'piekno']);
    const dobro = qx.areas.find((a: any) => a.key === 'dobro');
    expect(dobro.method).toBe('several');
    expect(dobro.cultivation).toBe('cultivated');
    expect(qx.commensurate).toBe('no');
  });

  test('negatywny: milczenie tekstu to brak danych, nie zaniedbanie (S-04)', () => {
    const qx = card.quincunx(STATEMENTS, {});
    expect(qx.areas.every((a: any) => a.method === 'no_data' && a.cultivation === 'no_data')).toBe(true);
    expect(qx.commensurate).toBe('no_data');
    expect(qx.neglected).toBe(false);
  });

  test('QX-13 = T i jedna metoda w działach → współmierne; QX-01 = F → zaniedbanie', () => {
    const qx = card.quincunx(STATEMENTS, { 'QX-13': 'T', 'QX-10': { odp: 'T', cytat: 'x', strona: '1' }, 'QX-01': 'F' });
    expect(qx.commensurate).toBe('yes');
    expect(qx.areas.find((a: any) => a.key === 'prawda').method).toBe('one');
    expect(qx.neglected).toBe(true);
  });
});

test.describe('[v3] 4C pytania kluczowe', () => {
  test('PiS: złamane weto QX-07 pierwsze, potem pozostałe weta łaciny z odpowiedzią, bez powtórzeń', () => {
    const kq = card.keyQuestions(STATEMENTS, MIXED_PIS, PIS);
    expect(kq[0]).toMatchObject({ ids: ['QX-07'], kind: 'broken', broken: true, origin: 'etyka katolicka' });
    expect(kq[0].cytat_przeciw).toContain('przerywania ciąży');
    const flat = kq.flatMap((k: any) => k.ids);
    expect(new Set(flat).size).toBe(flat.length);
    for (const k of kq.slice(1)) expect(BY_ID[k.ids[0]].veto.latin, k.ids[0]).toBeTruthy();
  });

  test('węzły ścieżki idą przed wetami', () => {
    const r = { ...MIXED_PIS, path: [{ node: 'sakralna', ids: ['QX-13'], answer: 'F', source: 'OLH 50' }] };
    const kq = card.keyQuestions(STATEMENTS, r, PIS);
    expect(kq[0]).toMatchObject({ ids: ['QX-13'], kind: 'node', answer: 'F', source: 'OLH 50' });
  });

  test('negatywny: nieznane id w wyniku są pomijane, pusty wynik → pusta lista', () => {
    expect(card.keyQuestions(STATEMENTS, { broken_vetoes: [{ id: 'XX-99', civ: 'latin' }] }, {})).toEqual([]);
    expect(card.keyQuestions(STATEMENTS, null, null)).toEqual([]);
  });
});

test.describe('[v3] 5B mapa odpowiedzi', () => {
  test('131 kwadratów w 7 wierszach, PiS ma 6 odpowiedzi', () => {
    const g = card.answerGrid(STATEMENTS, PIS);
    expect(g).toHaveLength(7);
    expect(g.reduce((n: number, r: any) => n + r.cells.length, 0)).toBe(131);
    expect(g.reduce((n: number, r: any) => n + r.answered, 0)).toBe(6);
  });
});

test.describe('[v3] Karta we wtyczce: manifest, dane, diagram', () => {
  const fs = require('fs');
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension/manifest.json'), 'utf8'));
  const contentJs = fs.readFileSync(path.join(ROOT, 'extension/content.js'), 'utf8');

  test('manifest ładuje dane v3 i kartę v3 przed content.js', () => {
    const js: string[] = manifest.content_scripts[0].js;
    expect(js.indexOf('services/stwierdzeniaV3.js')).toBeGreaterThanOrEqual(0);
    expect(js.indexOf('services/stwierdzeniaV3.js')).toBeLessThan(js.indexOf('content.js'));
    expect(js.indexOf('services/resultCardV3.js')).toBeLessThan(js.indexOf('content.js'));
  });

  test('pliki diagramu UML są w wtyczce i dostępne z karty (web_accessible_resources)', () => {
    const res: string[] = manifest.web_accessible_resources.flatMap((w: any) => w.resources);
    for (const f of card.DIAGRAM_FILES) {
      expect(res, f).toContain('assets/' + f);
      const svg = fs.readFileSync(path.join(ROOT, 'extension/assets', f), 'utf8');
      expect(svg.startsWith('<svg') || svg.startsWith('<?xml'), f).toBe(true);
      expect(svg, f).not.toMatch(/<script/i);
    }
  });

  test('dane we wtyczce zgadzają się ze źródłem prawdy (generator --check)', () => {
    const env = { ...process.env };
    delete env.NODE_OPTIONS;
    const out = require('child_process').execFileSync(process.execPath, ['scripts/v3/gen_stwierdzenia_ext.mjs', '--check'], { cwd: ROOT, encoding: 'utf8', env });
    expect(out).toContain('aktualne');
    expect(require(path.join(ROOT, 'extension/services/stwierdzeniaV3.js')).stwierdzenia).toEqual(STATEMENTS);
  });

  test('content.js rysuje werdykt z ResultCardV3.verdictHtml i widok ResultViewV3 tylko przy data.v3', () => {
    expect(contentJs).toContain('data.v3 && data.v3.result');
    expect(contentJs).toContain('RC.verdictHtml(res)');
    expect(contentJs).toContain('globalThis.ResultViewV3.render(');
    expect(contentJs).not.toContain('decision-tree-container');
  });
});

test.describe('[v3] Werdykt w nagłówku dashboardu (verdictHtml)', () => {
  const RC = require(path.join(ROOT, 'extension/services/resultCardV3.js'));
  test('mieszanka: przewaga i obce składniki', () => {
    const html = RC.verdictHtml({ key: 'mixed', status: 'mixed', dominant: 'latin', foreign: ['byzantine'] });
    expect(html).toContain('Mieszanka');
    expect(html).toContain('data-v3-dominant="latin"');
    expect(html).toContain('obce składniki: bizantyńska');
  });
  test('cywilizacja ze statusem', () => {
    const html = RC.verdictHtml({ key: 'latin', status: 'partial' });
    expect(html).toContain('łacińska');
    expect(html).toContain('częściowa');
  });
  test('negatywny: nieznany klucz i brak wyniku → „Nieokreślone”, bez wstrzyknięcia HTML', () => {
    expect(RC.verdictHtml({ key: '<img src=x onerror=alert(1)>', status: 'x' })).toContain('Nieokreślone');
    expect(RC.verdictHtml(null)).toContain('Nieokreślone');
    expect(RC.verdictHtml({ key: 'mixed', dominant: '<b>', foreign: ['<script>'] })).not.toMatch(/<script>|<b>/);
  });
});
