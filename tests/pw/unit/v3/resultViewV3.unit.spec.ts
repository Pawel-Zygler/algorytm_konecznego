/**
 * Logika widoku v3 w dashboardzie (extension/services/resultViewV3.js, wersja 3.0, wariant A).
 * Ścieżka diagramu przepływu + cztery szuflady odpowiedzi. Podstawa piramidy, bez przeglądarki.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { ROOT, STATEMENTS, PARTIES } from './v3helpers';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const view = require(path.join(ROOT, 'extension/services/resultViewV3.js'));
// eslint-disable-next-line @typescript-eslint/no-var-requires
const model = require(path.join(ROOT, 'extension/services/konecznyModelV3.js'));
const PIS = PARTIES.find(p => p.id === 'pis')!.odpowiedzi;

test.describe('[v3] Widok: ścieżka diagramu', () => {
  test('każde ze 131 stwierdzeń trafia do dokładnie jednego kroku', () => {
    const steps = view.buildSteps(STATEMENTS);
    const ids = steps.flatMap((s: any) => s.ids);
    expect(ids).toHaveLength(131);
    expect(new Set(ids).size).toBe(131);
    expect(steps.some((s: any) => s.key === 'REST')).toBe(false);
  });

  test('kolejność: najpierw węzły rys. 1 (Q1 = QX-13), potem kroki rys. 2, na końcu W0', () => {
    const steps = view.buildSteps(STATEMENTS);
    expect(steps[0]).toMatchObject({ node: 'Q1', fig: 1, ids: ['QX-13'] });
    const figs = steps.map((s: any) => s.fig);
    expect(figs.indexOf(2)).toBeGreaterThan(figs.lastIndexOf(1));
    expect(figs.indexOf(0)).toBeGreaterThan(figs.lastIndexOf(2));
    expect(steps.find((s: any) => s.node === 'K2').ids).toEqual(['SD-04', 'SD-08']);
  });

  test('węzły rys. 1 mają te same id stwierdzeń co klasyfikator v3 (result.path)', () => {
    // profil łacińskiej z macierzy przechodzi przez kolejne węzły; każdy węzeł z path musi istnieć w widoku z tymi samymi id
    const answers = Object.fromEntries(STATEMENTS.map(s => [s.id, s.wartosci.latin]));
    const res = model.classify(answers);
    const fig1 = Object.fromEntries(view.FIG1.map((n: any) => [n.node, n.ids]));
    const nodes = res.path.filter((p: any) => /^Q/.test(p.node));
    expect(nodes.length).toBeGreaterThan(0);
    for (const p of nodes) {
      expect(fig1[p.node], p.node).toBeDefined();
      for (const id of p.ids) expect(fig1[p.node], `${p.node} ${id}`).toContain(id);
    }
  });

  test('visited: węzły z result.path i krok przewagi; brak wyniku → nic', () => {
    const v = view.visited({ path: [{ node: 'Q1' }, { node: 'Q3' }], dominance_step: { step: 3 } });
    expect([...v.nodes]).toEqual(['Q1', 'Q3']);
    expect(v.step).toBe(3);
    const empty = view.visited(null);
    expect(empty.nodes.size).toBe(0);
    expect(empty.step).toBeNull();
  });
});

test.describe('[v3] Widok: szuflady', () => {
  test('PiS: 3 prawda, 3 mieszanka, 0 fałsz, reszta nieznane', () => {
    const order = view.buildSteps(STATEMENTS).flatMap((s: any) => s.ids);
    const d = view.drawers(order, PIS);
    expect(d.T.sort()).toEqual(['CZ-07', 'TP-01', 'US-09']);
    expect(d.P.sort()).toEqual(['ET-01', 'ET-19', 'QX-07']);
    expect(d.F).toEqual([]);
    expect(d['?']).toHaveLength(125);
  });

  test('tally liczy weta z odpowiedzią (pytanie z wetem, na które tekst odpowiedział)', () => {
    const t = view.tally(STATEMENTS, PIS);
    expect(t).toMatchObject({ T: 3, P: 3, F: 0, '?': 125, vetoAll: 48 });
    expect(t.vetoAnswered).toBe(6);
  });

  test('negatywny: nieznana wartość odpowiedzi i brak odpowiedzi → „nieznane”', () => {
    expect(view.answerOf({ 'TP-01': 'X' }, 'TP-01').odp).toBe('?');
    expect(view.answerOf(null, 'TP-01').odp).toBe('?');
    expect(view.answerOf({ 'TP-01': 'F' }, 'TP-01').odp).toBe('F');
    const d = view.drawers(['TP-01', 'TP-02'], { 'TP-01': { odp: 'Z' } });
    expect(d['?']).toEqual(['TP-01', 'TP-02']);
  });
});

test.describe('[v3] Widok: przewagi cywilizacji w działach', () => {
  const profile = (civByPrefix: (id: string) => string) =>
    Object.fromEntries(STATEMENTS.map(s => [s.id, (s.wartosci as any)[civByPrefix(s.id)]]).filter(([, v]) => v && v !== '?'));

  test('cały tekst liczy tę samą zgodność co S-06 w klasyfikatorze (konecznyModelV3.similarity)', () => {
    const strings = Object.fromEntries(Object.entries(PIS).map(([k, v]: any) => [k, typeof v === 'string' ? v : v.odp]));
    const all = view.sectionAdvantage(STATEMENTS, PIS, null);
    for (const c of all.civs) {
      const m = model.similarity(strings, c.civ);
      expect(c.n, c.civ).toBe(m.n);
      if (m.n) expect(c.score, c.civ).toBeCloseTo(m.score, 9);
    }
  });

  test('7 działów w kolejności rys. 2, razem 131 stwierdzeń', () => {
    const adv = view.sectionAdvantages(STATEMENTS, {}, null);
    expect(adv.sections.map((s: any) => s.key)).toEqual(['TP', 'ET', 'SD', 'US', 'CZ', 'PP', 'QX']);
    expect(adv.sections.reduce((n: number, s: any) => n + s.total, 0)).toBe(131);
    expect(adv.all.total).toBe(131);
  });

  test('przykład Pawła: trójprawo bizantyńskie, reszta łacińska → różne przewagi działów', () => {
    const a = profile(id => (id.startsWith('TP-') ? 'byzantine' : 'latin'));
    const adv = view.sectionAdvantages(STATEMENTS, a, { dominance_step: { step: 1 } });
    const tp = adv.sections.find((s: any) => s.key === 'TP');
    expect(tp.lead).toEqual(['byzantine']);
    expect(tp.decides).toBe(true);
    expect(adv.sections.find((s: any) => s.key === 'ET').lead).toEqual(['latin']);
    expect(adv.all.lead).toEqual(['latin']);
    expect(adv.sections.filter((s: any) => s.decides)).toHaveLength(1);
  });

  test('PiS: cały tekst łaciński, każdy dział ma mniej niż 3 odpowiedzi → bez przewagi', () => {
    const adv = view.sectionAdvantages(STATEMENTS, PIS, null);
    expect(adv.all.ok).toBe(true);
    expect(adv.all.lead).toEqual(['latin']);
    for (const s of adv.sections) {
      expect(s.ok, s.key).toBe(false);
      expect(s.lead, s.key).toEqual([]);
    }
  });

  test('negatywny: bez odpowiedzi brak porównań, wyniki null, nikt nie prowadzi', () => {
    const adv = view.sectionAdvantages(STATEMENTS, {}, { dominance_step: { step: 4 } });
    expect(adv.all.answered).toBe(0);
    expect(adv.all.civs.every((c: any) => c.score === null && c.n === 0)).toBe(true);
    expect(adv.all.lead).toEqual([]);
    expect(adv.sections.some((s: any) => s.decides)).toBe(false);
  });

  test('remis: dwie cywilizacje z tą samą zgodnością obie są w lead', () => {
    // 3 pytania trójprawa, w których kolumna łacińska i bizantyńska mają tę samą wartość
    const tp = STATEMENTS.filter(s => s.id.startsWith('TP-'));
    const a = Object.fromEntries(tp.slice(0, 5).map(s => [s.id, '?']));
    const same = tp.filter(s => s.wartosci.latin === s.wartosci.byzantine && s.wartosci.latin !== '?').slice(0, 3);
    for (const s of same) a[s.id] = s.wartosci.latin;
    const sec = view.sectionAdvantage(STATEMENTS, a, 'TP');
    expect(same.length).toBe(3);
    expect(sec.lead).toEqual(expect.arrayContaining(['latin', 'byzantine']));
  });

  test('stepSection: kroki rys. 2 mają jeden dział, węzeł rys. 1 z dwoma działami nie', () => {
    const steps = view.buildSteps(STATEMENTS);
    const by = (k: string) => steps.find((s: any) => s.key === k);
    expect(view.stepSection(by('K1-0'))).toBe('TP');
    expect(view.stepSection(by('K3-2'))).toBe('ET');
    expect(view.stepSection(by('Q2'))).toBeNull();
    expect(view.stepSection(null)).toBeNull();
  });

  test('szuflady: limit przed „Rozwiń” to 5 pytań i 24 znaczniki „nieznane”', () => {
    expect(view.drawerLimit('T')).toBe(5);
    expect(view.drawerLimit('?')).toBe(24);
  });
});
