/**
 * Wspólny szkielet testów: każda grupa przypadków to jeden test Playwright, który dla każdego przypadku
 * porównuje pełny werdykt silnika (key, status, kandydat, przewaga i jej krok, siły, przyczyna mieszanki,
 * złamane i niesprawdzone weta kandydata, weta wszystkich 7 cywilizacji, obce składniki, ścieżka, liczba odpowiedzi)
 * z wyrocznią liczoną z macierzy. Przypadek z listy znanych rozbieżności daje test „bug:” z test.fail().
 */
import { test, expect } from '@playwright/test';
import { engine, type Answers } from './macierz';
import { wyrocznia, zSilnika, tylkoWerdykt, roznice, type Werdykt } from './wyrocznia';
import { grupuj, type Przypadek } from './generator';
import { ZNANE, ROZBIEZNOSCI } from './znane-rozbieznosci';

export const TAG = { tag: '@macierz' };

/** Niezmienniki z docs/v3/KONTRAKT.md §4, sprawdzane na każdym wyniku silnika niezależnie od wyroczni. */
export function niezmienniki(e: Werdykt): string[] {
  const bad: string[] = [];
  if (e.error) return bad;
  if ((e.key === 'mixed') !== (e.status === 'mixed')) bad.push('1: key=mixed ⇔ status=mixed');
  if (e.key === 'mixed' && !e.broken.length && !e.mixture_reason) bad.push('1: mieszanka bez złamanego weta i bez przyczyny z rys. 1');
  if (e.key === 'mixed' && !e.dominant) bad.push('1: mieszanka bez przewagi');
  if (e.key !== 'mixed' && e.dominant) bad.push('1: przewaga poza mieszanką');
  if (e.status === 'determined' && (e.broken.length || e.unchecked.length || (e.answered ?? 0) < 6)) bad.push('2: „określona” z wetem złamanym/niesprawdzonym albo < 6 odpowiedzi');
  if (e.broken.some((b) => b.split('/')[1] !== e.candidate)) bad.push('3: złamane weto spoza kandydata');
  if ((e.forces as string) === 'mixed') bad.push('6: gołe mixed');
  return bad;
}

export function sprawdz(c: { id: string; answers: Answers }): { ok: boolean; msg: string; o: Werdykt; e: Werdykt } {
  const o = tylkoWerdykt(wyrocznia(c.answers));
  const e = zSilnika(engine(), c.answers);
  const d = roznice(o, e);
  const inv = niezmienniki(e);
  if (inv.length) return { ok: false, msg: `${c.id}\n  niezmienniki: ${inv.join('; ')}`, o, e };
  const msg = d.map((k) => `  ${k}: macierz=${JSON.stringify(o[k])} silnik=${JSON.stringify(e[k])}`).join('\n');
  return { ok: d.length === 0, msg: d.length ? `${c.id}\n${msg}` : '', o, e };
}

/** Rejestruje testy dla grup przypadków. `tytul` buduje tytuł testu z nazwy grupy. */
export function testyGrup(cases: Przypadek[], tytul: (grupa: string, cs: Przypadek[]) => string, extra?: (c: Przypadek, o: Werdykt, e: Werdykt) => void) {
  const run = (cs: Przypadek[]) => {
    const errs: string[] = [];
    for (const c of cs) {
      const r = sprawdz(c);
      if (!r.ok) errs.push(r.msg);
      else if (extra) extra(c, r.o, r.e);
    }
    expect(errs, `silnik ≠ macierz w ${errs.length} z ${cs.length} przypadków:\n${errs.slice(0, 5).join('\n')}`).toEqual([]);
  };
  for (const [grupa, cs] of grupuj(cases)) {
    const ok = cs.filter((c) => !ZNANE[c.id]);
    if (ok.length) test(tytul(grupa, ok), TAG, () => run(ok));
    const byBug = new Map<string, Przypadek[]>();
    for (const c of cs) if (ZNANE[c.id]) byBug.set(ZNANE[c.id], [...(byBug.get(ZNANE[c.id]) || []), c]);
    for (const [kod, bc] of byBug) {
      test(`bug: ${kod} — ${tytul(grupa, bc)}`, TAG, () => {
        test.fail(true, `${kod}: ${ROZBIEZNOSCI[kod]?.opis ?? ''}`);
        run(bc);
      });
    }
  }
}
