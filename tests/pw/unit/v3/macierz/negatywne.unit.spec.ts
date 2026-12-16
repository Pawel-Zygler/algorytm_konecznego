/**
 * @macierz — PRZYPADKI NEGATYWNE i rozbieżności ze źródłami, które nie mieszczą się w przypadkach generowanych.
 */
import { test, expect } from '@playwright/test';
import { CIVS, CIV_PL, M, engine, profile } from './macierz';
import { wyrocznia, tylkoWerdykt, zSilnika, roznice } from './wyrocznia';
import { TAG } from './porownaj';

test.describe('[v3 macierz] Negatywne', () => {
  for (const c of CIVS) {
    test(`negatywny: profil ${CIV_PL[c]} z SD-01 = P i SD-02 = ? to błąd brak_przewagi_sil (S-08), nie wynik`, TAG, () => {
      const a = { ...profile(c), 'SD-01': 'P' as const, 'SD-02': '?' as const };
      expect(() => engine().classify(a)).toThrow(/brak_przewagi_sil/);
      expect(wyrocznia(a).error).toBe('brak_przewagi_sil');
    });
  }
  test('negatywny: każde id spoza macierzy i każda wartość spoza T/F/P/? to wyjątek', TAG, () => {
    const V = engine();
    for (const bad of ['XX-99', 'TP-00', 'TP-20', 'tp-01', '']) expect(() => V.classify({ [bad]: 'T' }), bad).toThrow(/nieznane_stwierdzenie/);
    for (const r of M.rows) for (const bad of ['t', 'tak', 'N', '', 'PP']) expect(() => V.classify({ [r.id]: bad }), `${r.id}=${bad}`).toThrow(/nieznana_odpowiedz/);
  });
  test('negatywny: pusta odpowiedź (same „?”) to nieokreślone, bez wet i bez kandydata', TAG, () => {
    const e = zSilnika(engine(), {});
    expect(roznice(tylkoWerdykt(wyrocznia({})), e)).toEqual([]);
    expect(e.key).toBe('undetermined');
    expect(e.candidate).toBeNull();
    for (const c of CIVS) expect(e.vetoes_by_civ[c]).toEqual([]);
  });
});
