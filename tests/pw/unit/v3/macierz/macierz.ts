/**
 * Macierz v3.0 jako źródło prawdy dla testów silnika v3.
 *
 * Domyślnie: tests/fixtures/v3/macierz/all.json (kopia /mnt/project-files/audyt-v3/macierz/all.json z 2026-12-16).
 * Zmienna środowiskowa V3_MACIERZ=<ścieżka> podmienia macierz, np. na zmutowaną kopię w teście mutacyjnym
 * (scripts/v3/mutacje-macierzy.mjs). Silnik ma własną kopię danych (extension/services/stwierdzeniaV3.js),
 * więc zmiana macierzy bez zmiany silnika musi zostać wykryta przez testy.
 */
import path from 'path';
import fs from 'fs';

export const ROOT = path.resolve(__dirname, '../../../../..');
export const CIVS = ['latin', 'byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese'] as const;
export type Civ = (typeof CIVS)[number];
export type Answer = 'T' | 'F' | 'P' | '?';
export const ANSWERS: Answer[] = ['T', 'F', 'P', '?'];
export type VetoKind = 'brak→wyklucza' | 'obecnosc→wyklucza';
export type Answers = Record<string, Answer>;

export interface Row {
  id: string;
  wyznacznik: string;
  stwierdzenie: string;
  wartosci: Record<Civ, Answer>;
  veto: Record<Civ, VetoKind | null>;
  zrodlo: string;
}

export interface Veto { id: string; civ: Civ; kind: VetoKind }

export interface Macierz {
  path: string;
  rows: Row[];
  byId: Record<string, Row>;
  vetoes: Veto[];
  wyznaczniki: string[];
}

export function fromRows(rows: Row[], p = '(w pamięci)'): Macierz {
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const vetoes = rows.flatMap((r) => CIVS.filter((c) => r.veto[c]).map((c) => ({ id: r.id, civ: c, kind: r.veto[c] as VetoKind })));
  const wyznaczniki = [...new Set(rows.map((r) => r.wyznacznik))];
  return { path: p, rows, byId, vetoes, wyznaczniki };
}

export const DEFAULT_PATH = path.join(ROOT, 'tests/fixtures/v3/macierz/all.json');
export const MACIERZ_PATH = process.env.V3_MACIERZ ? path.resolve(process.env.V3_MACIERZ) : DEFAULT_PATH;
export const M: Macierz = fromRows(JSON.parse(fs.readFileSync(MACIERZ_PATH, 'utf8')), MACIERZ_PATH);

export const CIV_PL: Record<Civ, string> = {
  latin: 'łacińska', byzantine: 'bizantyńska', turanian: 'turańska', jewish: 'żydowska',
  brahmin: 'bramińska', arab: 'arabska', chinese: 'chińska',
};

/** Kolumna macierzy jako odpowiedzi tekstu (KONTRAKT.md, niezmiennik 4). */
export function profile(civ: Civ, m: Macierz = M): Answers {
  return Object.fromEntries(m.rows.map((r) => [r.id, r.wartosci[civ]]));
}

/** Silnik ładowany leniwie (świeża kopia modułu nie jest potrzebna: silnik jest czysty). */
export function engine(): any {
  return require(path.join(ROOT, 'extension/services/konecznyModelV3.js'));
}
export function engineData(): any {
  return require(path.join(ROOT, 'extension/services/stwierdzeniaV3.js'));
}
