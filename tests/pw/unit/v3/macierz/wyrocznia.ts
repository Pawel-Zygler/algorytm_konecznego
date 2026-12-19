/**
 * WYROCZNIA: niezależny zapis tego, jak macierz v3.0 i diagram przepływu rozstrzygają odpowiedzi tekstu.
 *
 * To nie jest kopia silnika. Rysunek 1 jest tu tabelą węzłów i krawędzi (jak w diagram.html / docs/v3/diagram/przeplyw.md),
 * rysunek 2 listą kroków, a weta i statusy to reguły S-02…S-08 z docs/v3/reguly/uzupelnienia.md, część B.
 * Wartości i weta czyta z macierzy podanej w argumencie (domyślnie tests/fixtures/v3/macierz/all.json),
 * więc zmiana jednej komórki macierzy zmienia oczekiwania testów, a nie silnik.
 *
 * Tam, gdzie źródła milczą, przyjmuję interpretacje silnika opisane w KONTRAKT.md i w opisie PR #14
 * (lista w docs/v3/testy/macierz-pokrycie.md, „Interpretacje”). Rozbieżności ze źródłami są w znane-rozbieznosci.ts.
 */
import { CIVS, type Civ, type Answer, type Answers, type Macierz, type Veto, M } from './macierz';

export const MIN_ANSWERS = 6; // S-05, S-06
const NUM: Record<string, number> = { T: 1, P: 0.5, F: 0 };

export type Forces = 'spiritual' | 'physical' | 'mixed_spiritual' | 'mixed_physical' | null;

/** Wynik w postaci porównywalnej (te same pola dla silnika i wyroczni). */
export interface Werdykt {
  error: string | null;
  key: string | null;
  status: string | null;
  candidate: Civ | null;
  dominant: Civ | null;
  dominance_step: number | null;
  forces: Forces;
  mixture_reason: string | null;
  broken: string[];      // „ID/civ/odpowiedź”, posortowane
  unchecked: string[];   // „ID/civ”, posortowane
  vetoes_by_civ: Record<Civ, string[]>;
  foreign: string[];
  path: string[];        // „węzeł:odpowiedź”
  answered: number | null;
}

export function fill(answers: Answers, m: Macierz = M): Answers {
  const out: Answers = {};
  for (const r of m.rows) out[r.id] = '?';
  return Object.assign(out, answers);
}

// ── S-08: siły ─────────────────────────────────────────────────────────────
export function forces(a: Answers): Forces {
  switch (a['SD-01']) {
    case 'T': return 'spiritual';
    case 'F': return 'physical';
    case 'P':
      if (a['SD-02'] === 'F') return 'mixed_spiritual';
      if (a['SD-02'] === 'T' || a['SD-02'] === 'P') return 'mixed_physical';
      throw new Error('brak_przewagi_sil');
    default: return null;
  }
}

// ── S-02, S-03, S-04, S-08: łamanie weta ──────────────────────────────────
export function breaks(v: Veto, answer: Answer, f: Forces): boolean {
  if (answer === '?') return false;                                   // S-04
  if (v.id === 'SD-17') return answer === 'F';                         // S-03
  if (v.id === 'SD-01' && answer === 'P') {                            // S-08
    return v.kind === 'brak→wyklucza' ? f === 'mixed_physical' : f === 'mixed_spiritual';
  }
  if (v.kind === 'brak→wyklucza') return answer === 'F' || answer === 'P'; // S-02
  return answer === 'T' || answer === 'P';
}

// ── S-06: zgodność z kolumną ───────────────────────────────────────────────
export function zgodnosc(a: Answers, civ: Civ, m: Macierz, only?: (id: string) => boolean) {
  let sum = 0, n = 0;
  for (const r of m.rows) {
    if (only && !only(r.id)) continue;
    const x = a[r.id], y = r.wartosci[civ];
    if (x === '?' || y === '?' || y == null) continue;
    sum += 1 - Math.abs(NUM[x] - NUM[y]);
    n++;
  }
  return { score: n ? sum / n : 0, n };
}

function top(a: Answers, pool: Civ[], m: Macierz, minN: number, only?: (id: string) => boolean) {
  const s = pool.map((c) => ({ c, ...zgodnosc(a, c, m, only) })).filter((x) => x.n >= minN);
  if (!s.length) return { winner: null as Civ | null, tied: null as Civ[] | null };
  const best = Math.max(...s.map((x) => x.score));
  const tied = s.filter((x) => Math.abs(x.score - best) < 1e-9).map((x) => x.c);
  return { winner: tied.length === 1 ? tied[0] : null, tied };
}

// ── Rysunek 1 jako tabela ──────────────────────────────────────────────────
type Comb = 'one' | 'any' | 'all';
/** Wyjście krawędzi: następny węzeł, kandydat, mieszanka, S-06 albo koniec bez kandydata. */
type Out = { to: string } | { civ: Civ } | { mix: 'quincunx' | 'turanian_background' | 'turanian_component' | 'no_monism'; cand?: Civ } | { s06: true } | { end: true };

interface Node { node: string; ids: string[]; comb: Comb; edges: Partial<Record<Answer, Out>> }

/** any = „albo” (T > P > F > ?), all = „i” (F > ? > P; T tylko gdy wszystkie T). */
export function combine(comb: Comb, vals: Answer[]): Answer {
  if (comb === 'one') return vals[0];
  if (comb === 'any') {
    for (const x of ['T', 'P', 'F'] as Answer[]) if (vals.includes(x)) return x;
    return '?';
  }
  if (vals.includes('F')) return 'F';
  if (vals.includes('?')) return '?';
  return vals.every((x) => x === 'T') ? 'T' : 'P';
}

/** Krawędzie zgodne z diagramem. Węzły Q2 (SD-12 = T → Q2b, ustroj R0.3), Q3 (S-08) i Q4a (R7.6a) są obsłużone w kodzie poniżej. */
export const RYS1: Record<string, Node> = {
  Q1: { node: 'Q1', ids: ['QX-13'], comb: 'one', edges: { T: { to: 'Q2' }, '?': { to: 'Q2' }, F: { mix: 'quincunx' }, P: { mix: 'quincunx' } } },
  Q2: { node: 'Q2', ids: ['SD-11', 'PP-08'], comb: 'any', edges: { T: { to: 'Q2a' }, F: { to: 'Q3' }, '?': { s06: true } } },
  Q2a: { node: 'Q2a', ids: ['PP-18', 'US-18'], comb: 'any', edges: { T: { civ: 'brahmin' }, F: { civ: 'jewish' }, P: { civ: 'jewish' }, '?': { s06: true } } },
  Q2b: { node: 'Q2b', ids: ['SD-12'], comb: 'one', edges: { T: { civ: 'arab' } } },
  Q4: { node: 'Q4', ids: ['PP-03'], comb: 'one', edges: { T: { to: 'Q4a' }, P: { to: 'Q4a' }, F: { to: 'Q5' }, '?': { s06: true } } },
  Q4a: { node: 'Q4a', ids: ['US-01', 'US-04'], comb: 'all', edges: { T: { mix: 'turanian_background' }, F: { civ: 'byzantine' }, P: { civ: 'byzantine' }, '?': { s06: true } } },
  Q5: { node: 'Q5', ids: ['PP-02'], comb: 'one', edges: { T: { to: 'Q6' }, P: { to: 'Q6' }, F: { mix: 'no_monism' }, '?': { mix: 'no_monism' } } },
  Q6: { node: 'Q6', ids: ['PP-17', 'PP-04'], comb: 'all', edges: { T: { civ: 'turanian' }, F: { to: 'Q7' }, P: { to: 'Q7' }, '?': { s06: true } } },
  Q7: { node: 'Q7', ids: ['SD-13', 'TP-04'], comb: 'all', edges: { T: { civ: 'chinese' }, F: { to: 'Q8' }, P: { to: 'Q8' }, '?': { s06: true } } },
  Q8: { node: 'Q8', ids: ['PP-19', 'TP-03'], comb: 'any', edges: { T: { civ: 'arab' }, F: { end: true }, P: { end: true }, '?': { s06: true } } },
};
export const RYS1_NODES = ['Q1', 'Q2', 'Q2a', 'Q2b', 'Q3', 'Q4', 'Q4a', 'Q5', 'Q6', 'Q7', 'Q8'];

interface Rys1 { candidate: Civ | null; mixture: string | null; foreign: Civ[]; fallback: boolean; path: string[]; edges: string[] }

function rys1(a: Answers, f: Forces, m: Macierz): Rys1 {
  const path: string[] = [];
  const edges: string[] = [];
  let node = 'Q1';
  for (;;) {
    let ans: Answer;
    let out: Out | undefined;
    if (node === 'Q3') {
      ans = a['SD-01'];
      if (f === 'spiritual' || f === 'mixed_spiritual') out = { civ: 'latin' };
      else if (ans === '?') out = { s06: true };
      else out = { to: 'Q4' }; // F albo P z przewagą fizycznych
    } else {
      const n = RYS1[node];
      ans = combine(n.comb, n.ids.map((id) => a[id]));
      out = n.edges[ans];
      // S-11 i ustroj R0.3: pierwszy węzeł trójwartościowy, SD-12 = T (półsakralna) prowadzi do arabskiej
      if (node === 'Q2' && ans !== 'T') out = a['SD-12'] === 'T' ? { to: 'Q2b' } : ans === '?' ? { s06: true } : { to: 'Q3' };
      // ustroj R7.6a: władca-właściciel bez obozu → bizantyńska z turańską jako składnikiem mieszanki
      if (node === 'Q4a' && out && 'civ' in out && a['US-04'] === 'T' && a['US-01'] === 'F') out = { mix: 'turanian_component', cand: 'byzantine' };
    }
    path.push(`${node}:${ans}`);
    if (!out) throw new Error(`wyrocznia: brak krawędzi ${node}[${ans}]`);
    if ('to' in out) { edges.push(`${node}[${ans}]→${out.to}`); node = out.to; continue; }
    if ('civ' in out) { edges.push(`${node}[${ans}]→${out.civ}`); return { candidate: out.civ, mixture: null, foreign: [], fallback: false, path, edges }; }
    if ('mix' in out) {
      edges.push(`${node}[${ans}]→mieszanka:${out.mix}`);
      return { candidate: out.cand ?? null, mixture: out.mix, foreign: out.mix.startsWith('turanian_') ? ['turanian'] : [], fallback: false, path, edges };
    }
    if ('end' in out) { edges.push(`${node}[${ans}]→nieokreślone`); return { candidate: null, mixture: null, foreign: [], fallback: false, path, edges }; }
    // S-06: kandydat z największej zgodności kolumn, co najmniej 6 porównań, bez remisu
    const t = top(a, [...CIVS], m, MIN_ANSWERS);
    path.push(`S-06:${t.winner ? 'T' : '?'}`);
    edges.push(`${node}[${ans}]→S-06→${t.winner ?? 'nieokreślone'}`);
    return { candidate: t.winner, mixture: null, foreign: [], fallback: true, path, edges };
  }
}

// ── Rysunek 2: kroki przewagi ──────────────────────────────────────────────
export const RYS2_KROKI: { step: number; only: (id: string) => boolean }[] = [
  { step: 1, only: (id) => id.startsWith('TP-') },                // PD s. 221–222
  { step: 2, only: (id) => id === 'SD-04' || id === 'SD-08' },    // OWC s. 222–223
  { step: 3, only: (id) => id.startsWith('ET-') },                // PPL s. 50–51
  { step: 4, only: (id) => id.startsWith('SD-') },                // sakralność > siły > ustrój > czas
  { step: 4, only: (id) => id.startsWith('US-') },
  { step: 4, only: (id) => id.startsWith('CZ-') },
];

function przewaga(a: Answers, candidate: Civ | null, m: Macierz): { civ: Civ | null; step: number | null } {
  let pool: Civ[] = [...CIVS];
  for (const k of RYS2_KROKI) {
    const t = top(a, pool, m, 1, k.only);
    if (t.winner) return { civ: t.winner, step: k.step };
    if (t.tied) pool = t.tied;
  }
  if (pool.length === 2 && pool.includes('latin')) return { civ: pool.find((c) => c !== 'latin')!, step: 5 }; // PD s. 318
  if (candidate && pool.includes(candidate)) return { civ: candidate, step: 0 };
  return { civ: null, step: null };
}

export interface Opcje {
  /** R7.1 (ustroj-reguly.md): cywilizacja ze złamanym wetem nie może być dominująca. Silnik tego nie robi (zob. znane-rozbieznosci.ts). */
  r71?: boolean;
}

export function wyrocznia(input: Answers, m: Macierz = M, opt: Opcje = {}): Werdykt & { edges: string[]; fallback: boolean } {
  const empty = Object.fromEntries(CIVS.map((c) => [c, [] as string[]])) as Record<Civ, string[]>;
  const a = fill(input, m);
  let f: Forces;
  try { f = forces(a); } catch (e: any) {
    return { error: e.message, key: null, status: null, candidate: null, dominant: null, dominance_step: null, forces: null, mixture_reason: null,
      broken: [], unchecked: [], vetoes_by_civ: empty, foreign: [], path: [], answered: null, edges: [], fallback: false };
  }
  const answered = Object.values(a).filter((x) => x !== '?').length;
  const vbc = Object.fromEntries(CIVS.map((c) => [c,
    m.vetoes.filter((v) => v.civ === c && breaks(v, a[v.id], f)).map((v) => v.id).sort()])) as Record<Civ, string[]>;

  const r = rys1(a, f, m);
  const cand = r.candidate;
  const broken = cand ? m.vetoes.filter((v) => v.civ === cand && breaks(v, a[v.id], f)) : [];
  const unchecked = cand ? m.vetoes.filter((v) => v.civ === cand && a[v.id] === '?') : [];

  let key: string, status: string, dominant: Civ | null = null, step: number | null = null;
  let foreign: string[] = [...r.foreign];
  const mixture = Boolean(r.mixture) || broken.length > 0;
  if (mixture && answered >= MIN_ANSWERS) {
    let d = przewaga(a, cand, m);
    if (opt.r71 && d.civ && vbc[d.civ].length) d = { civ: null, step: null };
    if (d.civ) {
      key = 'mixed'; status = 'mixed'; dominant = d.civ; step = d.step;
      // S-07: obcy składnik = cywilizacja, której wartość w macierzy równa się odpowiedzi na złamanym wecie
      for (const v of broken) for (const c of CIVS) {
        if (c !== dominant && c !== cand && m.byId[v.id].wartosci[c] === a[v.id] && !foreign.includes(c)) foreign.push(c);
      }
      foreign = foreign.filter((c) => c !== dominant);
    } else { key = 'undetermined'; status = 'undetermined'; }
  } else if (mixture || !cand) {
    key = 'undetermined'; status = 'undetermined';
  } else {
    key = cand;
    const determined = unchecked.length === 0 && answered >= MIN_ANSWERS && f !== 'mixed_spiritual' && !r.fallback;
    status = determined ? 'determined' : 'partial';
  }

  return {
    error: null, key, status, candidate: cand, dominant, dominance_step: step, forces: f, mixture_reason: r.mixture,
    broken: broken.map((v) => `${v.id}/${v.civ}/${a[v.id]}`).sort(),
    unchecked: unchecked.map((v) => `${v.id}/${v.civ}`).sort(),
    vetoes_by_civ: vbc, foreign: foreign.sort(), path: r.path, answered, edges: r.edges, fallback: r.fallback,
  };
}

/** Wynik silnika w tej samej postaci co wyrocznia. */
export function zSilnika(V3: any, input: Answers): Werdykt {
  let r: any;
  try { r = V3.classify(input); } catch (e: any) {
    const code = e.code || String(e.message).split(':')[0];
    return { error: code, key: null, status: null, candidate: null, dominant: null, dominance_step: null, forces: null, mixture_reason: null,
      broken: [], unchecked: [], vetoes_by_civ: Object.fromEntries(CIVS.map((c) => [c, []])) as any, foreign: [], path: [], answered: null };
  }
  return {
    error: null, key: r.key, status: r.status, candidate: r.candidate, dominant: r.dominant,
    dominance_step: r.dominance_step ? r.dominance_step.step : null, forces: r.forces, mixture_reason: r.mixture_reason,
    broken: r.broken_vetoes.map((v: any) => `${v.id}/${v.civ}/${v.answer}`).sort(),
    unchecked: r.unchecked_vetoes.map((v: any) => `${v.id}/${v.civ}`).sort(),
    vetoes_by_civ: Object.fromEntries(CIVS.map((c) => [c, r.vetoes_by_civ[c].map((v: any) => v.id).sort()])) as any,
    foreign: [...r.foreign].sort(), path: r.path.map((p: any) => `${p.node}:${p.answer}`), answered: r.answered,
  };
}

/** Porównywalna część werdyktu wyroczni (bez pól pomocniczych). */
export function tylkoWerdykt(w: Werdykt & { edges?: string[]; fallback?: boolean }): Werdykt {
  const { edges, fallback, ...rest } = w as any;
  return rest;
}

/** Pola, w których silnik różni się od wyroczni (pusta lista = zgodne). */
export function roznice(a: Werdykt, b: Werdykt): string[] {
  return (Object.keys(a) as (keyof Werdykt)[]).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
}
