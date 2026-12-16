/**
 * @macierz — WETA: każde z 82 wet (stwierdzenie × cywilizacja) przy odpowiedzi T, F, P i ? w profilu właściciela.
 * Dwa poziomy: (1) pełny werdykt = wyrocznia; (2) jawna semantyka S-02/S-03/S-04/S-08 z docs/v3/reguly/uzupelnienia.md:
 * złamane weto ⇒ nie czysta postać właściciela i weto w vetoes_by_civ; niezłamane ⇒ weta tam nie ma.
 */
import { test, expect } from '@playwright/test';
import { CIV_PL, M, engine, profile, type Answer } from './macierz';
import { weta } from './generator';
import { testyGrup, TAG } from './porownaj';
import { breaks, forces, fill } from './wyrocznia';

test.describe('[v3 macierz] Weta: werdykt = macierz', () => {
  testyGrup(weta(), (g, cs) => {
    const [, id, civ] = g.split('/');
    const v = M.vetoes.find((x) => x.id === id && x.civ === civ)!;
    return `weto ${id} / ${CIV_PL[v.civ]} (${v.kind}): ${cs.map((c) => c.id.split('=').slice(1).join('=')).join(' | ')}`;
  });
});

test.describe('[v3 macierz] Weta: semantyka S-02…S-08 jawnie', () => {
  for (const v of M.vetoes) {
    test(`weto ${v.id} / ${CIV_PL[v.civ]} (${v.kind}): łamie dokładnie przy ${v.id === 'SD-17' ? 'F (S-03)' : v.kind === 'brak→wyklucza' ? 'F i P (S-02)' : 'T i P (S-02)'}, nigdy przy ?`, TAG, () => {
      const V = engine();
      const cases: { ans: Record<string, Answer>; label: string }[] = (['T', 'F', 'P', '?'] as Answer[]).flatMap((x) =>
        v.id === 'SD-01' && x === 'P'
          ? (['T', 'P', 'F'] as Answer[]).map((s2) => ({ ans: { 'SD-01': 'P', 'SD-02': s2 } as Record<string, Answer>, label: `P (SD-02=${s2})` }))
          : [{ ans: { [v.id]: x } as Record<string, Answer>, label: x }]);
      for (const c of cases) {
        const a = { ...profile(v.civ), ...c.ans };
        const expected = breaks(v, a[v.id], forces(fill(a)));
        const r = V.classify(a);
        const has = r.vetoes_by_civ[v.civ].some((x: any) => x.id === v.id);
        expect(has, `${v.id}=${c.label}: weto w vetoes_by_civ.${v.civ}`).toBe(expected);
        if (expected) expect(r.key, `${v.id}=${c.label}: złamane weto wyklucza czystą postać`).not.toBe(v.civ);
        if (c.label === '?') expect(r.status, `${v.id}=?: weto niesprawdzone nie daje „określona” (S-04)`).not.toBe('determined');
      }
      // profil bez zmian nigdy nie łamie własnego weta
      expect(V.classify(profile(v.civ)).vetoes_by_civ[v.civ].some((x: any) => x.id === v.id)).toBe(false);
    });
  }
});
