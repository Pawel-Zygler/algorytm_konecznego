/**
 * Wspólne narzędzia testów v3: dane specyfikacji (docs/v3/dane/stwierdzenia.json), tablica wet,
 * profile cywilizacji jako odpowiedzi tekstu i semantyka łamania weta (docs/v3/reguly/uzupelnienia.md, S-02…S-08).
 * To nie jest implementacja v3: tylko to, czego testy potrzebują, żeby zbudować przypadki z danych.
 */
import path from 'path';
import fs from 'fs';

export const ROOT = path.resolve(__dirname, '../../../..');
export const V3_DIR = path.join(ROOT, 'docs/v3');
export const CIVS = ['latin', 'byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese'] as const;
export type Civ = (typeof CIVS)[number];
export type Answer = 'T' | 'F' | 'P' | '?';
export type VetoKind = 'brak→wyklucza' | 'obecnosc→wyklucza';

export interface Statement {
  id: string;
  wyznacznik: string;
  stwierdzenie: string;
  pytanie_do_tekstu: string;
  wartosci: Record<Civ, Answer>;
  veto: Record<Civ, VetoKind | null>;
  zrodlo: string;
  wniosek: boolean;
  uwaga: string;
}

export const SPEC = JSON.parse(fs.readFileSync(path.join(V3_DIR, 'dane/stwierdzenia.json'), 'utf8'));
export const STATEMENTS: Statement[] = SPEC.stwierdzenia;
export const BY_ID: Record<string, Statement> = Object.fromEntries(STATEMENTS.map(s => [s.id, s]));

export interface Veto { id: string; civ: Civ; kind: VetoKind }
export const VETOES: Veto[] = STATEMENTS.flatMap(s =>
  CIVS.filter(c => s.veto[c]).map(c => ({ id: s.id, civ: c, kind: s.veto[c] as VetoKind })),
);

/** Kolumna macierzy jako odpowiedzi tekstu (KONTRAKT.md, niezmiennik 4). */
export function profile(civ: Civ): Record<string, Answer> {
  return Object.fromEntries(STATEMENTS.map(s => [s.id, s.wartosci[civ]]));
}

/** Odpowiedź, która na pewno łamie weto (przypadek pozytywny, KONTRAKT.md niezmiennik 5). */
export function breakingAnswer(v: Veto): Answer {
  return v.kind === 'brak→wyklucza' ? 'F' : 'T';
}

/** Semantyka S-02/S-03 (bez wyjątku SD-01 z S-08, który zależy od SD-02). */
export function breaks(v: Veto, a: Answer): boolean {
  if (a === '?') return false;
  if (v.id === 'SD-17') return a === 'F';
  return v.kind === 'brak→wyklucza' ? a === 'F' || a === 'P' : a === 'T' || a === 'P';
}

const NUM: Record<string, number> = { T: 1, P: 0.5, F: 0 };
/** Zgodność odpowiedzi z kolumną (S-06): średnia 1 − |różnica| na parach bez „?”. */
export function similarity(answers: Record<string, Answer>, civ: Civ): { score: number; n: number } {
  let sum = 0;
  let n = 0;
  for (const [id, a] of Object.entries(answers)) {
    const v = BY_ID[id]?.wartosci[civ];
    if (!v || a === '?' || v === '?') continue;
    sum += 1 - Math.abs(NUM[a] - NUM[v]);
    n++;
  }
  return { score: n ? sum / n : 0, n };
}

export interface PartyCase {
  id: string;
  partia: string;
  lektura: string;
  oczekiwane: { klucze: string[]; statusy: string[]; zlamane_weta: { id: string; civ: Civ }[]; nie_moze: string[]; podstawa: string };
  odpowiedzi: Record<string, { odp: Answer; cytat?: string; strona?: string; cytat_przeciw?: string; strona_przeciw?: string }>;
}
export const PARTIES: PartyCase[] = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tests/fixtures/v3/partie.json'), 'utf8'),
).przypadki;
export function partyAnswers(p: PartyCase): Record<string, Answer> {
  return Object.fromEntries(Object.entries(p.odpowiedzi).map(([k, v]) => [k, v.odp]));
}

/** Moduł v3 ładowany leniwie w treści testu: dopóki go nie ma, test pada i test.fail() liczy to jako oczekiwaną porażkę. */
export function loadV3(): any {
  return require(path.join(ROOT, 'extension/services/konecznyModelV3.js'));
}
export function loadSwitch(): any {
  return require(path.join(ROOT, 'extension/services/modelSwitch.js'));
}
