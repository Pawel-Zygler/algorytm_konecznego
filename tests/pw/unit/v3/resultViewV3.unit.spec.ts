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
