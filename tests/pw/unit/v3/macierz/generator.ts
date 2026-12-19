/**
 * GENERATOR przypadków z macierzy v3.0. Wszystko liczy się w chwili uruchomienia testów z macierzy M
 * (albo zmutowanej kopii podanej w V3_MACIERZ), więc nie ma plików, które mogłyby się rozjechać z macierzą.
 * Jedyny zapisany plik to tablice pairwise (tests/fixtures/v3/macierz/pairwise.json), bo zależą tylko od listy id,
 * a nie od wartości; wartości dokłada się z profilu w chwili testu.
 *
 * Rodziny (strategia pokrycia: docs/v3/testy/macierz-pokrycie.md):
 *  profil     — 7 kolumn macierzy jako odpowiedzi tekstu
 *  komorka    — każda komórka (cywilizacja × stwierdzenie) ustawiona kolejno na T, F, P, ? w profilu tej cywilizacji
 *  weto       — każde z wet przy T/F/P/? w profilu właściciela (+ wariant SD-02 dla SD-01 = P)
 *  mieszanka  — każda uporządkowana para cywilizacji: profil A z jednym wyznacznikiem z profilu B; oraz pół na pół
 *  diagram    — każdy węzeł rys. 1 przy wszystkich kombinacjach T/F/P/? swoich stwierdzeń, z kilku baz, które do niego dochodzą
 *  mało       — S-05: profil obcięty do k odpowiedzi (k = 0…7)
 *  pairwise   — tablice pokrywające każdą parę (stwierdzenie, odpowiedź) × (stwierdzenie, odpowiedź)
 */
import fs from 'fs';
import path from 'path';
import { CIVS, ANSWERS, ROOT, M, profile, type Answer, type Answers, type Civ, type Macierz } from './macierz';
import { RYS1, RYS1_NODES, wyrocznia, combine } from './wyrocznia';

export interface Przypadek {
  id: string;          // stabilny identyfikator (tytuł testu, lista znanych rozbieżności)
  rodzina: string;
  grupa: string;       // jeden test Playwright = jedna grupa
  answers: Answers;
}

const set = (base: Answers, patch: Answers): Answers => ({ ...base, ...patch });

export function profile7(m: Macierz = M): Przypadek[] {
  return CIVS.map((c) => ({ id: `profil/${c}`, rodzina: 'profil', grupa: `profil/${c}`, answers: profile(c, m) }));
}

export function komorki(m: Macierz = M): Przypadek[] {
  const out: Przypadek[] = [];
  for (const c of CIVS) for (const r of m.rows) for (const x of ANSWERS) {
    if (x === r.wartosci[c]) continue; // identyczny z profilem
    out.push({ id: `komorka/${c}/${r.id}=${x}`, rodzina: 'komorka', grupa: `komorka/${r.id}/${c}`, answers: set(profile(c, m), { [r.id]: x }) });
  }
  return out;
}

/**
 * Komórka na remisie S-06: tekst zgadza się z kolumnami c i d na zbiorze S (stwierdzenia, gdzie c = d ≠ ?),
 * a węzeł Q2 ma „?”, więc kandydata wskazuje zgodność kolumn. Wtedy o wyniku decyduje tylko komórka (c, r):
 * odpowiedź na r ustawiona kolejno na T, F, P. Dzięki temu zmiana tej jednej komórki w macierzy zmienia werdykt,
 * także dla komórek, które poza S-06 i krokami rys. 2 nie wpływają na wynik.
 */
const S06_SKIP = new Set(['QX-13', 'SD-11', 'PP-08', 'SD-01', 'SD-02']);
export function remisy(m: Macierz = M): Przypadek[] {
  const out: Przypadek[] = [];
  for (const c of CIVS) for (const r of m.rows) {
    if (S06_SKIP.has(r.id)) continue;
    let best: { d: Civ; S: string[] } | null = null;
    for (const d of CIVS) {
      if (d === c) continue;
      const cr = r.wartosci[c], dr = r.wartosci[d];
      if (dr === '?' || cr === dr) continue;
      const S = m.rows.filter((q) => q.id !== r.id && !S06_SKIP.has(q.id) && q.wartosci[c] !== '?' && q.wartosci[c] === q.wartosci[d]).map((q) => q.id);
      if (S.length >= 5 && (!best || S.length > best.S.length)) best = { d, S };
    }
    if (!best) continue;
    const base = Object.fromEntries(best.S.map((id) => [id, m.byId[id].wartosci[c]])) as Answers;
    for (const x of ['T', 'F', 'P'] as Answer[]) {
      out.push({ id: `remis/${c}/${r.id}=${x}/vs-${best.d}`, rodzina: 'remis S-06', grupa: `komorka/${r.id}/${c}`, answers: { ...base, [r.id]: x } });
    }
  }
  return out;
}

export function weta(m: Macierz = M): Przypadek[] {
  const out: Przypadek[] = [];
  for (const v of m.vetoes) {
    for (const x of ANSWERS) {
      if (v.id === 'SD-01' && x === 'P') {
        for (const sd02 of ['T', 'P', 'F'] as Answer[]) {
          out.push({ id: `weto/${v.id}/${v.civ}=P,SD-02=${sd02}`, rodzina: 'weto', grupa: `weto/${v.id}/${v.civ}`, answers: set(profile(v.civ, m), { 'SD-01': 'P', 'SD-02': sd02 }) });
        }
        continue;
      }
      out.push({ id: `weto/${v.id}/${v.civ}=${x}`, rodzina: 'weto', grupa: `weto/${v.id}/${v.civ}`, answers: set(profile(v.civ, m), { [v.id]: x }) });
    }
  }
  return out;
}

export function mieszanki(m: Macierz = M): Przypadek[] {
  const out: Przypadek[] = [];
  for (const a of CIVS) for (const b of CIVS) {
    if (a === b) continue;
    const pa = profile(a, m), pb = profile(b, m);
    for (const w of m.wyznaczniki) {
      const patch = Object.fromEntries(m.rows.filter((r) => r.wyznacznik === w).map((r) => [r.id, pb[r.id]]));
      out.push({ id: `mieszanka/${a}+${b}/${w}`, rodzina: 'mieszanka', grupa: `mieszanka/${a}+${b}/${w}`, answers: set(pa, patch) });
    }
    const half = Object.fromEntries(m.rows.map((r, i) => [r.id, i % 2 ? pb[r.id] : pa[r.id]]));
    out.push({ id: `mieszanka/${a}+${b}/pół-na-pół`, rodzina: 'mieszanka', grupa: `mieszanka/${a}+${b}/pół-na-pół`, answers: half as Answers });
  }
  return out;
}

/** Stwierdzenia, od których zależy krawędź węzła (Q2: SD-12, ustroj R0.3; Q3: SD-02 przy P; Q4a: R7.6a w samych US-01, US-04). */
export const NODE_IDS: Record<string, string[]> = {
  ...Object.fromEntries(Object.values(RYS1).map((n) => [n.node, n.ids])),
  Q2: ['SD-11', 'PP-08', 'SD-12'],
  Q3: ['SD-01', 'SD-02'],
};

function combos(ids: string[]): Answers[] {
  let acc: Answers[] = [{}];
  for (const id of ids) acc = acc.flatMap((p) => ANSWERS.map((x) => ({ ...p, [id]: x })));
  return acc;
}

/** Bazy dochodzące do węzła: profile i ich warianty z jedną zmienioną odpowiedzią w węźle wcześniejszym. */
export function bazyWezla(node: string, m: Macierz = M, max = 3): { nazwa: string; answers: Answers }[] {
  const routing = [...new Set(Object.values(NODE_IDS).flat())];
  const cands: { nazwa: string; answers: Answers }[] = [];
  for (const c of CIVS) cands.push({ nazwa: c, answers: profile(c, m) });
  for (const c of CIVS) for (const id of routing) for (const x of ANSWERS) {
    if (x === m.byId[id].wartosci[c]) continue;
    cands.push({ nazwa: `${c}+${id}=${x}`, answers: set(profile(c, m), { [id]: x }) });
  }
  const out: { nazwa: string; answers: Answers }[] = [];
  for (const b of cands) {
    const w = wyrocznia(b.answers, m);
    if (w.error || !w.path.some((p) => p.startsWith(`${node}:`))) continue;
    out.push(b);
    if (out.length >= max) break;
  }
  return out;
}

export function diagram(m: Macierz = M): Przypadek[] {
  const out: Przypadek[] = [];
  for (const node of RYS1_NODES) {
    for (const b of bazyWezla(node, m)) {
      for (const cmb of combos(NODE_IDS[node])) {
        const opis = Object.entries(cmb).map(([k, v]) => `${k}=${v}`).join(',');
        out.push({ id: `diagram/${node}/${b.nazwa}/${opis}`, rodzina: 'diagram', grupa: `diagram/${node}/${b.nazwa}`, answers: set(b.answers, cmb) });
      }
    }
  }
  return out;
}

/** S-05: profil obcięty do pierwszych k odpowiedzi w kolejności węzłów diagramu, reszta „?”. */
export function malo(m: Macierz = M): Przypadek[] {
  const order = [...new Set(Object.values(NODE_IDS).flat()), ...m.rows.map((r) => r.id)];
  const ids = [...new Set(order)];
  const out: Przypadek[] = [];
  for (const c of CIVS) {
    const p = profile(c, m);
    const answered = ids.filter((id) => p[id] !== '?');
    for (let k = 0; k <= 7; k++) {
      const a = Object.fromEntries(answered.slice(0, k).map((id) => [id, p[id]]));
      // SD-01 = P bez SD-02 to osobny przypadek negatywny
      if (a['SD-01'] === 'P' && !a['SD-02']) a['SD-02'] = p['SD-02'];
      out.push({ id: `mało/${c}/k=${k}`, rodzina: 'mało', grupa: `mało/${c}`, answers: a as Answers });
    }
  }
  return out;
}

/**
 * Rys. 2: przypadki dla kroków, do których rodziny z profili nie dochodzą, bo profile prawie nigdy nie remisują.
 * Odpowiedzi tylko na QX-* i PP-* nie biorą udziału w żadnym kroku przewagi, więc pozwalają ustawić remis.
 */
export function rys2(): Przypadek[] {
  const qx = { 'QX-01': 'T', 'QX-02': 'T', 'QX-04': 'T', 'QX-05': 'T', 'QX-06': 'T' } as Answers;
  const defs: [string, Answers][] = [
    ['mieszanka przy < 6 odpowiedziach (S-05)', { 'QX-13': 'F' }],
    ['mieszanka bez przewagi: brak porównań w krokach 1–4', { 'QX-13': 'F', ...qx }],
    ['granica S-05: mieszanka przy 5 odpowiedziach to nieokreślone', { 'QX-13': 'F', 'TP-01': 'T', 'TP-02': 'T', 'TP-07': 'T', 'TP-09': 'T' }],
    ['granica S-05: mieszanka przy 6 odpowiedziach ma przewagę', { 'QX-13': 'F', 'TP-01': 'T', 'TP-02': 'T', 'TP-07': 'T', 'TP-09': 'T', 'TP-03': 'F' }],
    ['granica S-06: 5 porównań nie wskazuje kandydata', { 'QX-13': 'T', 'TP-01': 'T', 'TP-02': 'T', 'TP-07': 'T', 'TP-09': 'T' }],
    ['granica S-06: 6 porównań wskazuje kandydata', { 'QX-13': 'T', 'TP-01': 'T', 'TP-02': 'T', 'TP-07': 'T', 'TP-09': 'T', 'TP-03': 'F' }],
    ['krok 0: remis we wszystkich krokach, zostaje kandydat bramińska ze złamanym QX-03', { 'QX-13': 'T', 'PP-08': 'T', 'PP-18': 'T', 'QX-03': 'F', 'QX-01': 'T', 'PP-01': 'F' }],
    ['krok 5: remis łacińska/bizantyńska na TP-01, wygrywa wschodnia', { 'QX-13': 'F', 'TP-01': 'T', 'QX-01': 'T', 'QX-02': 'T', 'QX-04': 'T', 'QX-05': 'T' }],
    ['krok 4: remis łacińska/bizantyńska w krokach 1–3, rozstrzyga SD-01', { 'QX-13': 'F', 'TP-01': 'T', 'SD-01': 'T', 'QX-01': 'T', 'QX-02': 'T', 'QX-04': 'T' }],
    ['krok 4 (US): remis w krokach 1–4 SD, rozstrzyga US-11', { 'QX-13': 'F', 'TP-01': 'T', 'US-11': 'T', 'QX-01': 'T', 'QX-02': 'T', 'QX-04': 'T' }],
    ['krok 4 (CZ): remis aż do CZ, rozstrzyga CZ-07', { 'QX-13': 'F', 'TP-01': 'T', 'CZ-07': 'T', 'QX-01': 'T', 'QX-02': 'T', 'QX-04': 'T' }],
    ['krok 2: SD-04 rozstrzyga po remisie w trójprawie', { 'QX-13': 'F', 'TP-01': 'T', 'SD-04': 'T', 'QX-01': 'T', 'QX-02': 'T', 'QX-04': 'T' }],
    ['krok 3: etyka rozstrzyga po remisie w trójprawie', { 'QX-13': 'F', 'TP-01': 'T', 'ET-01': 'T', 'QX-01': 'T', 'QX-02': 'T', 'QX-04': 'T' }],
  ];
  return defs.map(([opis, answers]) => ({ id: `rys2/${opis}`, rodzina: 'rys2', grupa: `rys2/${opis}`, answers }));
}

// ── pairwise ──────────────────────────────────────────────────────────────
export const PAIRWISE_PATH = path.join(ROOT, 'tests/fixtures/v3/macierz/pairwise.json');
export interface PairwiseFile {
  opis: string;
  generator: string;
  globalne: Answers[];                        // 131 stwierdzeń × T/F/P/?
  routing: { ids: string[]; wiersze: Answers[] };  // stwierdzenia węzłów diagramu, reszta z profilu
  weta: Record<Civ, Answers[]>;               // weta cywilizacji, reszta z jej profilu
}

export function pairwise(m: Macierz = M): Przypadek[] {
  if (!fs.existsSync(PAIRWISE_PATH)) return [];
  const pw: PairwiseFile = JSON.parse(fs.readFileSync(PAIRWISE_PATH, 'utf8'));
  const out: Przypadek[] = [];
  pw.globalne.forEach((row, i) => out.push({ id: `pairwise/globalne/${i + 1}`, rodzina: 'pairwise', grupa: `pairwise/globalne/${i + 1}`, answers: row }));
  for (const c of CIVS) {
    pw.routing.wiersze.forEach((row, i) =>
      out.push({ id: `pairwise/routing/${c}/${i + 1}`, rodzina: 'pairwise', grupa: `pairwise/routing/${c}/${i + 1}`, answers: set(profile(c, m), row) }));
    (pw.weta[c] || []).forEach((row, i) =>
      out.push({ id: `pairwise/weta/${c}/${i + 1}`, rodzina: 'pairwise', grupa: `pairwise/weta/${c}/${i + 1}`, answers: set(profile(c, m), row) }));
  }
  return out;
}

export function wszystkie(m: Macierz = M): Przypadek[] {
  return [...profile7(m), ...komorki(m), ...remisy(m), ...weta(m), ...mieszanki(m), ...diagram(m), ...malo(m), ...rys2(), ...pairwise(m)];
}

export function grupuj(cases: Przypadek[]): Map<string, Przypadek[]> {
  const g = new Map<string, Przypadek[]>();
  for (const c of cases) {
    if (!g.has(c.grupa)) g.set(c.grupa, []);
    g.get(c.grupa)!.push(c);
  }
  return g;
}

export { combine };
