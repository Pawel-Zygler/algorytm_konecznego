/**
 * @macierz — DIAGRAM PRZEPŁYWU: każdy węzeł rys. 1 przy wszystkich kombinacjach T/F/P/? swoich stwierdzeń
 * (Q2 razem z SD-12 dla ścieżki półsakralnej, Q3 razem z SD-02 dla S-08), z do 3 baz, które dochodzą do węzła.
 * Plus pokrycie: każda krawędź rys. 1 i każdy krok rys. 2 musi zostać przebyta przez silnik w którymś przypadku.
 */
import { test, expect } from '@playwright/test';
import { RYS1, RYS1_NODES, wyrocznia, zSilnika } from './wyrocznia';
import { diagram, wszystkie, rys2, NODE_IDS } from './generator';
import { testyGrup, TAG } from './porownaj';
import { engine } from './macierz';

test.describe('[v3 macierz] Diagram przepływu: węzły × T/F/P/?', () => {
  testyGrup(diagram(), (g, cs) => {
    const [, node, base] = g.split('/');
    return `węzeł ${node} (${NODE_IDS[node].join(', ')}) z bazy „${base}”: ${cs.length} kombinacji T/F/P/? jak na diagramie`;
  });
});

/** Krawędzie przebyte przez silnik, w zapisie wyroczni („Q2[P]→Q2b”, „Q6[?]→S-06→chinese”). */
export function krawedzieSilnika(r: any): string[] {
  const p = r.path;
  const out: string[] = [];
  for (let i = 0; i < p.length; i++) {
    const cur = p[i], next = p[i + 1];
    if (cur.node === 'S-06') continue;
    const head = `${cur.node}[${cur.answer}]→`;
    if (next && next.node === 'S-06') out.push(`${head}S-06→${r.candidate ?? 'nieokreślone'}`);
    else if (next) out.push(head + next.node);
    else if (r.mixture_reason) out.push(`${head}mieszanka:${r.mixture_reason}`);
    else out.push(head + (r.candidate ?? 'nieokreślone'));
  }
  return out;
}

const OCZEKIWANE_KRAWEDZIE = (() => {
  const s = new Set<string>();
  for (const n of Object.values(RYS1)) for (const [ans, out] of Object.entries(n.edges)) {
    if ('to' in out!) s.add(`${n.node}[${ans}]→${out.to}`);
    else if ('civ' in out!) s.add(`${n.node}[${ans}]→${out.civ}`);
    else if ('mix' in out!) s.add(`${n.node}[${ans}]→mieszanka:${out.mix}`);
    else if ('end' in out!) s.add(`${n.node}[${ans}]→nieokreślone`);
    else s.add(`${n.node}[${ans}]→S-06`);
  }
  for (const e of ['Q2[P]→Q2b', 'Q2[F]→Q2b', 'Q2[?]→Q2b', 'Q2[P]→Q3', 'Q4a[F]→mieszanka:turanian_component', 'Q3[T]→latin', 'Q3[P]→latin', 'Q3[P]→Q4', 'Q3[F]→Q4', 'Q3[?]→S-06']) s.add(e);
  return [...s].sort();
})();

test.describe('[v3 macierz] Rys. 2: kroki przewagi', () => {
  testyGrup(rys2(), (g) => `rys. 2 — ${g.slice(5)}`);
});

test.describe('[v3 macierz] Pokrycie diagramu', () => {
  test(`każda z ${OCZEKIWANE_KRAWEDZIE.length} krawędzi rys. 1 (z ${RYS1_NODES.length} węzłów) jest przebyta przez silnik i zgodna z wyrocznią`, TAG, () => {
    const V = engine();
    const seen = new Set<string>();
    let s06win = 0, s06none = 0;
    for (const c of wszystkie()) {
      const o = wyrocznia(c.answers);
      if (o.error) continue;
      const r = V.classify(c.answers);
      for (const e of krawedzieSilnika(r)) {
        const m = e.match(/^(.*)→S-06→(.*)$/);
        if (m) { seen.add(`${m[1]}→S-06`); if (m[2] === 'nieokreślone') s06none++; else s06win++; } else seen.add(e);
      }
    }
    expect(OCZEKIWANE_KRAWEDZIE.filter((e) => !seen.has(e)), 'krawędzie bez przypadku').toEqual([]);
    expect([...seen].filter((e) => !OCZEKIWANE_KRAWEDZIE.includes(e)), 'krawędzie spoza diagramu').toEqual([]);
    expect(s06win, 'S-06 z kandydatem').toBeGreaterThan(0);
    expect(s06none, 'S-06 bez kandydata (remis / < 6 porównań)').toBeGreaterThan(0);
  });

  test('rys. 2: każdy wynik i każdy krok przewagi (1, 2, 3, 4, 5 i 0 = remis → kandydat) ma przypadek', TAG, () => {
    const V = engine();
    const seen = new Set<string>();
    for (const c of wszystkie()) {
      const e = zSilnika(V, c.answers);
      if (e.error) { seen.add('błąd S-08'); continue; }
      seen.add(`status:${e.status}`);
      seen.add(`key:${e.key}`);
      if (e.key === 'mixed') seen.add(`krok:${e.dominance_step}`);
      if (e.key === 'mixed' && e.broken.length) seen.add('mieszanka:złamane weto');
      if (e.key === 'mixed' && e.mixture_reason) seen.add(`mieszanka:${e.mixture_reason}`);
      if (e.key === 'undetermined' && (e.mixture_reason || e.broken.length) && (e.answered ?? 0) >= 6) seen.add('mieszanka bez przewagi');
      if (e.key === 'undetermined' && (e.mixture_reason || e.broken.length) && (e.answered ?? 0) < 6) seen.add('mieszanka przy < 6 odpowiedziach (S-05)');
      if (e.forces) seen.add(`siły:${e.forces}`);
    }
    const need = [
      'status:determined', 'status:partial', 'status:mixed', 'status:undetermined',
      ...['latin', 'byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese', 'mixed', 'undetermined'].map((k) => `key:${k}`),
      'krok:1', 'krok:2', 'krok:3', 'krok:4', 'krok:5', 'krok:0',
      'mieszanka:złamane weto', 'mieszanka:quincunx', 'mieszanka:turanian_background', 'mieszanka:turanian_component', 'mieszanka:no_monism',
      'mieszanka bez przewagi', 'mieszanka przy < 6 odpowiedziach (S-05)',
      'siły:spiritual', 'siły:physical', 'siły:mixed_spiritual', 'siły:mixed_physical', 'błąd S-08',
    ];
    expect(need.filter((n) => !seen.has(n)), 'wyniki rys. 2 bez przypadku').toEqual([]);
  });
});
