/**
 * @macierz — MAŁO ODPOWIEDZI (S-05): profil każdej cywilizacji obcięty do k = 0…7 odpowiedzi (reszta „?”).
 * Poniżej 6 odpowiedzi nigdy „określona”; werdykt = wyrocznia.
 */
import { test, expect } from '@playwright/test';
import { CIV_PL, engine, type Civ } from './macierz';
import { malo } from './generator';
import { testyGrup, TAG } from './porownaj';

test.describe('[v3 macierz] S-05: mało odpowiedzi', () => {
  testyGrup(malo(), (g) => `profil ${CIV_PL[g.split('/')[1] as Civ]} obcięty do 0…7 odpowiedzi: werdykt jak w macierzy`);

  test('negatywny: mniej niż 6 odpowiedzi nigdy nie daje „określona” ani mieszanki', TAG, () => {
    for (const c of malo()) {
      const r = engine().classify(c.answers);
      if (r.answered < 6) {
        expect(r.status, c.id).not.toBe('determined');
        expect(r.key, c.id).not.toBe('mixed');
      }
    }
  });
});
