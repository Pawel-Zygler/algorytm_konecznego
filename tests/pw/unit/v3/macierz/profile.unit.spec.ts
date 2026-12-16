/**
 * @macierz — CZYSTE PROFILE: kolumna każdej z 7 cywilizacji jako odpowiedzi tekstu daje tę cywilizację w czystej postaci,
 * a każda para profili jest rozróżnialna (inny klucz i inna ścieżka diagramu).
 */
import { test, expect } from '@playwright/test';
import { CIVS, CIV_PL, profile, engine } from './macierz';
import { profile7 } from './generator';
import { testyGrup, TAG } from './porownaj';

test.describe('[v3 macierz] Czyste profile', () => {
  testyGrup(profile7(), (g) => `profil ${CIV_PL[g.split('/')[1] as keyof typeof CIV_PL]}: werdykt silnika = macierz`);

  for (const c of CIVS) {
    test(`profil ${CIV_PL[c]}: ${c}, „określona”, żadne weto ${CIV_PL[c]} nie złamane, ścieżka kończy się na ${c}`, TAG, () => {
      const r = engine().classify(profile(c));
      expect(r.key).toBe(c);
      expect(r.status).toBe('determined');
      expect(r.broken_vetoes).toEqual([]);
      expect(r.vetoes_by_civ[c]).toEqual([]);
      expect(r.unchecked_vetoes).toEqual([]);
      expect(r.answered).toBe(131 - Object.values(profile(c)).filter((x) => x === '?').length);
    });
  }

  for (let i = 0; i < CIVS.length; i++) for (let j = i + 1; j < CIVS.length; j++) {
    const a = CIVS[i], b = CIVS[j];
    test(`para ${CIV_PL[a]} / ${CIV_PL[b]}: profile rozróżnialne (klucz i ścieżka)`, TAG, () => {
      const ra = engine().classify(profile(a)), rb = engine().classify(profile(b));
      expect(ra.key).not.toBe(rb.key);
      expect(ra.key).not.toBe(b);
      expect(rb.key).not.toBe(a);
      const p = (r: any) => r.path.map((s: any) => `${s.node}:${s.answer}`).join(' ');
      expect(p(ra)).not.toBe(p(rb));
    });
  }
});
