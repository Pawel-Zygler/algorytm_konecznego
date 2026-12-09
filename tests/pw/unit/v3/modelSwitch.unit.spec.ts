/**
 * TESTY AKCEPTACYJNE przełącznika v2/v3 — OCZEKIWANE PORAŻKI (test.fail), dopóki nie ma
 * extension/services/modelSwitch.js (KONTRAKT.md, część 5; PLAN-MIGRACJI.md, część 4, PR03).
 */
import { test, expect } from '@playwright/test';
import { loadSwitch } from './v3helpers';

test.describe('[v3] Przełącznik v2/v3', () => {
  test('domyślnie v2: brak ustawienia nie zmienia wyniku użytkownikom', () => {
    test.fail();
    const S = loadSwitch();
    expect(S.resolveVersion({})).toBe('v2');
    expect(S.resolveVersion(undefined)).toBe('v2');
  });

  test('ustawienie modelVersion wybiera v3 albo tryb porównania „both”', () => {
    test.fail();
    const S = loadSwitch();
    expect(S.resolveVersion({ modelVersion: 'v3' })).toBe('v3');
    expect(S.resolveVersion({ modelVersion: 'both' })).toBe('both');
  });

  test('negatywny: nieznana wartość wraca do v2', () => {
    test.fail();
    expect(loadSwitch().resolveVersion({ modelVersion: 'v4' })).toBe('v2');
  });

  test('porównanie: ten sam werdykt → same = true i brak różnic', () => {
    test.fail();
    const c = loadSwitch().compare({ key: 'latin', status: 'determined' }, { key: 'latin', status: 'determined' });
    expect(c.same).toBe(true);
    expect(c.diffs).toEqual([]);
  });

  test('porównanie: PiS v2 bizantyńska vs v3 mieszanka → różnica klucza i statusu', () => {
    test.fail();
    const c = loadSwitch().compare({ key: 'byzantine', status: 'determined' }, { key: 'mixed', status: 'mixed' });
    expect(c.same).toBe(false);
    expect(c.diffs).toEqual(expect.arrayContaining([
      { field: 'key', v2: 'byzantine', v3: 'mixed' },
      { field: 'status', v2: 'determined', v3: 'mixed' },
    ]));
  });
});
