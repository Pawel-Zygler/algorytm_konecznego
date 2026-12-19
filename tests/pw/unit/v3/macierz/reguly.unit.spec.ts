/**
 * @macierz — REGUŁY z ustroj-reguly.md, prawo-reguly.md i etyka-reguly.md (audyt-v3/macierz; w repo docs/v3/reguly/),
 * które mówią coś rozstrzygalnego o wyniku, a nie są zapisane w samym diagramie. R7.1, R7.4, R-37 i MIX-1 są od 2026-12-16
 * opisowe (S-14: weto łamie tylko czystość, przewaga z wpływów w tekście). R0.2, R0.3 i R7.6a
 * są od 2026-12-19 wpisane w rys. 1 (silnik i wyrocznia), więc zestaw nie ma już testów „bug:”.
 */
import { test, expect } from '@playwright/test';
import { engine, profile, type Answers } from './macierz';
import { TAG } from './porownaj';

const run = (patch: Answers, base: Parameters<typeof profile>[0] = 'latin') => engine().classify({ ...profile(base), ...patch });

test.describe('[v3 macierz] Reguły zgodne z silnikiem', () => {
  test('R7.6b / R-39: monizm publiczny + obóz + władca-właściciel → mieszanka z tłem turańskim, nie czysta bizantyńska', TAG, () => {
    const r = run({ 'US-01': 'T', 'US-04': 'T' }, 'byzantine');
    expect(r.key).toBe('mixed');
    expect(r.mixture_reason).toBe('turanian_background');
    expect(r.foreign).toContain('turanian');
  });
  test('S-07: SD-04 = T w profilu łacińskim (złamane weto) wskazuje bizantyńską jako obcy składnik', TAG, () => {
    const r = run({ 'SD-04': 'T' });
    expect(r.key).toBe('mixed');
    expect(r.foreign).toContain('byzantine');
  });
  test('R0.4: SD-11 = T wyklucza łacińską i chińską (weta w vetoes_by_civ)', TAG, () => {
    for (const c of ['latin', 'chinese'] as const) expect(run({ 'SD-11': 'T' }, c).vetoes_by_civ[c].map((v: any) => v.id)).toContain('SD-11');
  });
  test('R0.5: SD-11 = F wyklucza żydowską i bramińską, SD-12 = F arabską', TAG, () => {
    expect(run({ 'SD-11': 'F' }, 'jewish').vetoes_by_civ.jewish.map((v: any) => v.id)).toContain('SD-11');
    expect(run({ 'SD-11': 'F' }, 'brahmin').vetoes_by_civ.brahmin.map((v: any) => v.id)).toContain('SD-11');
    expect(run({ 'SD-12': 'F' }, 'arab').vetoes_by_civ.arab.map((v: any) => v.id)).toContain('SD-12');
  });
  test('R1.2: SD-01 = T wyklucza bizantyńską i turańską', TAG, () => {
    expect(run({ 'SD-01': 'T' }, 'byzantine').vetoes_by_civ.byzantine.map((v: any) => v.id)).toContain('SD-01');
    expect(run({ 'SD-01': 'T' }, 'turanian').vetoes_by_civ.turanian.map((v: any) => v.id)).toContain('SD-01');
  });
  test('R5.1: naród (US-14 = T) wyklucza czystą postać każdej cywilizacji poza łacińską', TAG, () => {
    for (const c of ['byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese'] as const) {
      const r = run({ 'US-14': 'T' }, c);
      expect(r.vetoes_by_civ[c].map((v: any) => v.id), c).toContain('US-14');
      expect(r.key, c).not.toBe(c);
    }
  });
  test('S-14: weto łamie tylko czystość; łacińska ze złamanym QX-07 nadal przeważa (R7.1 nie wyklucza kandydata)', TAG, () => {
    const r = run({ 'QX-07': 'P' });
    expect(r.key).toBe('mixed');
    expect(r.dominant).toBe('latin');
    expect(r.vetoes_by_civ.latin.map((v: any) => v.id)).toContain('QX-07');
  });
  test('S-14: łacińskie trójprawo + monizm publiczny (PP-03 = T) → mieszanka z przewagą łacińską, bizantyńska obcym składnikiem (R-37 opisowo)', TAG, () => {
    const r = run({ 'PP-03': 'T' });
    expect(r.key).toBe('mixed');
    expect(r.dominant).toBe('latin');
    expect(r.foreign).toContain('byzantine');
  });
  test('S-14: praktyka bizantyńska/turańska (SD-04 = SD-08 = T) przy łacińskich wpływach → przewaga łacińska, obce składniki z praktyki (R7.4 opisowo)', TAG, () => {
    const r = run({ 'SD-04': 'T', 'SD-08': 'T' });
    expect(r.key).toBe('mixed');
    expect(r.dominant).toBe('latin');
    expect(r.foreign).toEqual(expect.arrayContaining(['byzantine', 'turanian']));
  });
  test('S-14: etyka publiczna zwolniona z etyki (ET-01 = F) przy łacińskich wpływach → przewaga łacińska (MIX-1 opisowo)', TAG, () => {
    const r = run({ 'ET-01': 'F' });
    expect(r.key).toBe('mixed');
    expect(r.dominant).toBe('latin');
  });
});

test.describe('[v3 macierz] Reguły ustroju wpisane w rys. 1 (2026-12-19)', () => {
  test('R7.6a: władca-właściciel bez obozu (US-04 = T, US-01 = F) czyni turańską składnikiem mieszanki z bizantyńską', TAG, () => {
    const r = run({ 'US-04': 'T', 'US-01': 'F' }, 'byzantine');
    expect(r.key).toBe('mixed');
    expect(r.mixture_reason).toBe('turanian_component');
    expect(r.candidate).toBe('byzantine');
    expect(r.foreign).toContain('turanian');
  });
  test('negatywny: R7.6a — przy US-04 = P (profil bizantyński) zostaje czysta bizantyńska', TAG, () => {
    const r = run({}, 'byzantine');
    expect(r.key).toBe('byzantine');
    expect(r.mixture_reason).toBeNull();
  });
  test('R0.2: sakralna z kastami (US-18 = T) to bramińska, także gdy PP-18 = F', TAG, () => {
    const r = run({ 'US-18': 'T' }, 'jewish');
    expect(r.candidate).toBe('brahmin');
    expect(r.key).not.toBe('jewish');
  });
  test('negatywny: R0.2 — sakralna bez kast (US-18 = PP-18 = F) zostaje żydowską', TAG, () => {
    expect(run({}, 'jewish').key).toBe('jewish');
  });
  test('R0.3: SD-12 = T (prawo publiczne z Koranu) prowadzi do arabskiej także przy SD-11 = PP-08 = F', TAG, () => {
    const r = run({ 'SD-12': 'T' });
    expect(r.candidate).toBe('arab');
    expect(r.path.map((p: any) => p.node)).toContain('Q2b');
    expect(r.key).not.toBe('latin');
  });
  test('negatywny: R0.3 — bez SD-12 = T profil łaciński nie przechodzi przez Q2b', TAG, () => {
    const r = run({});
    expect(r.key).toBe('latin');
    expect(r.path.map((p: any) => p.node)).not.toContain('Q2b');
  });
});
