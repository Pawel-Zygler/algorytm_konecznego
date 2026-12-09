/**
 * TESTY AKCEPTACYJNE v3 (podstawa piramidy, bez przeglądarki) — OCZEKIWANE PORAŻKI.
 * Każdy test zaczyna się od test.fail(): dopóki extension/services/konecznyModelV3.js nie istnieje albo liczy źle,
 * Playwright liczy porażkę jako oczekiwaną. PR, który wprowadza daną część v3, usuwa test.fail() z testów, które
 * zaczęły przechodzić (Playwright zgłosi je jako „expected to fail, but passed”). Plan: docs/v3/PLAN-MIGRACJI.md.
 * Kontrakt wejścia i wyjścia: docs/v3/KONTRAKT.md. Semantyka T/F/P/? i wet: docs/v3/reguly/uzupelnienia.md.
 */
import { test, expect } from '@playwright/test';
import { CIVS, VETOES, BY_ID, PARTIES, profile, breakingAnswer, partyAnswers, loadV3, type Civ } from './v3helpers';

const civName = (c: Civ) => ({ latin: 'łacińska', byzantine: 'bizantyńska', turanian: 'turańska', jewish: 'żydowska', brahmin: 'bramińska', arab: 'arabska', chinese: 'chińska' })[c];
const hasVeto = (list: any[] | undefined, id: string) => (list || []).some((x: any) => x.id === id);

test.describe('[v3] Wzorce partii (tests/fixtures/v3/partie.json)', () => {
  for (const p of PARTIES) {
    test(`${p.partia}: wynik w zbiorze akceptowanym (${p.oczekiwane.klucze.join(' / ')})`, () => {
      test.fail();
      const r = loadV3().classify(partyAnswers(p));
      expect(p.oczekiwane.klucze).toContain(r.key);
      expect(p.oczekiwane.statusy).toContain(r.status);
      for (const k of p.oczekiwane.nie_moze) expect(r.key, `nie może: ${k}`).not.toBe(k);
      for (const v of p.oczekiwane.zlamane_weta) expect(hasVeto(r.vetoes_by_civ?.[v.civ], v.id), `${v.id}/${v.civ}`).toBe(true);
      if (r.key === 'mixed') expect(r.broken_vetoes.length, 'mieszanka musi wskazać sprzeczność').toBeGreaterThan(0);
    });
  }

  test('PiS: zastrzeżenie z s. 15 łamie weto QX-07, więc nigdy łacińska „określona” (decyzja Pawła 2026-12-09)', () => {
    test.fail();
    const r = loadV3().classify(partyAnswers(PARTIES.find(p => p.id === 'pis')!));
    expect(r.key).toBe('mixed');
    expect(r.broken_vetoes).toContainEqual(expect.objectContaining({ id: 'QX-07', civ: 'latin', answer: 'P' }));
    expect(r.dominant).not.toBeNull();
  });

  test('KKP: łacińska; ET-19 bez odpowiedzi daje status „częściowa”, nie „określona”', () => {
    test.fail();
    const r = loadV3().classify(partyAnswers(PARTIES.find(p => p.id === 'kkp')!));
    expect(r.key).toBe('latin');
    expect(r.status).toBe('partial');
    expect(r.unchecked_vetoes).toContainEqual(expect.objectContaining({ id: 'ET-19', civ: 'latin' }));
  });

  test('negatywny: KKP — deklaracja religijna (s. 7) nie daje cywilizacji sakralnej', () => {
    test.fail();
    const r = loadV3().classify(partyAnswers(PARTIES.find(p => p.id === 'kkp')!));
    expect(['jewish', 'brahmin']).not.toContain(r.key);
    expect(r.path.find((s: any) => (s.ids || []).includes('SD-11'))?.answer).toBe('F');
  });
});

test.describe('[v3] Profile cywilizacji z macierzy (KONTRAKT.md, niezmiennik 4)', () => {
  for (const c of CIVS) {
    test(`profil: kolumna „${civName(c)}” daje ${civName(c)} bez złamanych wet`, () => {
      test.fail();
      const r = loadV3().classify(profile(c));
      expect(r.key).toBe(c);
      expect(r.broken_vetoes).toEqual([]);
    });
  }
});

test.describe('[v3] Weta: po jednym przypadku pozytywnym i negatywnym (docs/v3/widoki/weta.md)', () => {
  for (const v of VETOES) {
    const label = `${v.id} / ${civName(v.civ)} (${v.kind})`;
    test(`weto pozytywny: ${label} — odwrócona cecha wyklucza czystą postać`, () => {
      test.fail();
      const answers = { ...profile(v.civ), [v.id]: breakingAnswer(v) };
      const r = loadV3().classify(answers);
      expect(r.key).not.toBe(v.civ);
      expect(hasVeto(r.vetoes_by_civ?.[v.civ], v.id)).toBe(true);
    });
    test(`negatywny: weto ${label} nie działa, gdy cecha zgadza się z profilem`, () => {
      test.fail();
      const r = loadV3().classify(profile(v.civ));
      expect(hasVeto(r.vetoes_by_civ?.[v.civ], v.id)).toBe(false);
    });
  }
});

test.describe('[v3] Semantyka odpowiedzi (uzupelnienia.md, część B)', () => {
  const latinWith = (patch: Record<string, string>) => ({ ...profile('latin'), ...patch });

  test('S-02: odpowiedź P na wecie „brak→wyklucza” łamie weto (QX-07 jak w PiS)', () => {
    test.fail();
    const r = loadV3().classify(latinWith({ 'QX-07': 'P' }));
    expect(r.key).toBe('mixed');
    expect(r.broken_vetoes).toContainEqual(expect.objectContaining({ id: 'QX-07', civ: 'latin', answer: 'P' }));
  });

  test('S-03: SD-17 = P (niepełne urzeczywistnienie postulatów) nie łamie weta, tylko SD-17 = F', () => {
    test.fail();
    const V = loadV3();
    expect(hasVeto(V.classify(latinWith({ 'SD-17': 'P' })).vetoes_by_civ.latin, 'SD-17')).toBe(false);
    expect(hasVeto(V.classify(latinWith({ 'SD-17': 'F' })).vetoes_by_civ.latin, 'SD-17')).toBe(true);
  });

  test('S-04: „?” na wecie kandydata nie łamie go, ale obniża status do „częściowa”', () => {
    test.fail();
    const r = loadV3().classify(latinWith({ 'ET-19': '?' }));
    expect(r.key).toBe('latin');
    expect(r.status).toBe('partial');
    expect(r.broken_vetoes).toEqual([]);
  });

  test('S-05: mniej niż 6 odpowiedzi nigdy nie daje statusu „określona”', () => {
    test.fail();
    const r = loadV3().classify({ 'SD-11': 'F', 'SD-01': 'T', 'TP-01': 'T', 'TP-07': 'T', 'PP-01': 'T' });
    expect(r.answered).toBe(5);
    expect(r.status).not.toBe('determined');
  });

  test('S-08: siły mieszane z przewagą duchowych → łacińska „częściowa”, nie bizantyńska (błąd v2 ze scenariusza partii)', () => {
    test.fail();
    const r = loadV3().classify(latinWith({ 'SD-01': 'P', 'SD-02': 'F' }));
    expect(r.forces).toBe('mixed_spiritual');
    expect(r.key).toBe('latin');
    expect(r.status).toBe('partial');
  });

  test('S-08: siły mieszane z przewagą fizycznych łamią weto łacińskie SD-01', () => {
    test.fail();
    const r = loadV3().classify(latinWith({ 'SD-01': 'P', 'SD-02': 'T' }));
    expect(r.forces).toBe('mixed_physical');
    expect(r.key).not.toBe('latin');
    expect(hasVeto(r.vetoes_by_civ.latin, 'SD-01')).toBe(true);
  });

  test('negatywny: S-08 — siły mieszane bez wskazanej przewagi to błąd, nigdy gołe „mixed”', () => {
    test.fail();
    expect(() => loadV3().classify(latinWith({ 'SD-01': 'P', 'SD-02': '?' }))).toThrow(/brak_przewagi_sil/);
  });

  test('negatywny: nieznane id albo wartość spoza T/F/P/? to wyjątek', () => {
    test.fail();
    const V = loadV3();
    expect(() => V.classify({ 'XX-99': 'T' })).toThrow();
    expect(() => V.classify({ 'TP-01': 'tak' })).toThrow();
    expect(BY_ID['TP-01']).toBeTruthy();
  });

  test('S-11: arabska półsakralna (SD-11 = P, SD-12 = T) to osobna ścieżka w pierwszym węźle', () => {
    test.fail();
    const r = loadV3().classify(profile('arab'));
    expect(r.key).toBe('arab');
    expect(r.path.some((s: any) => (s.ids || []).includes('SD-12'))).toBe(true);
  });

  test('rys. 1: monizm publiczny z obozem i władcą-właścicielem → mieszanka z tłem turańskim (R7.6b)', () => {
    test.fail();
    const r = loadV3().classify({ ...profile('byzantine'), 'US-01': 'T', 'US-04': 'T' });
    expect(r.key).toBe('mixed');
    expect(r.foreign).toContain('turanian');
  });

  test('rys. 1: QX-13 = F (kilka metod w działach quincunxa) → mieszanka (QX-R11)', () => {
    test.fail();
    const r = loadV3().classify(latinWith({ 'QX-13': 'F' }));
    expect(r.key).toBe('mixed');
  });
});
