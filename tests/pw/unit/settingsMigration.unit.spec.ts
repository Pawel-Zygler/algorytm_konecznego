/**
 * UNIT — porządki w chrome.storage.local po usunięciu dawnego silnika (extension/services/settingsMigration.js).
 */
import { test, expect } from '@playwright/test';
import path from 'path';

const S = require(path.resolve(__dirname, '../../../extension/services/settingsMigration.js'));

/** Udawane chrome.storage.local (get z listą kluczy, remove z listą kluczy). */
function fakeArea(initial: Record<string, any>) {
  const data: Record<string, any> = { ...initial };
  return {
    data,
    get(keys: string[], cb: (r: any) => void) { cb(Object.fromEntries(keys.filter((k) => k in data).map((k) => [k, data[k]]))); },
    remove(keys: string[], cb: () => void) { keys.forEach((k) => delete data[k]); cb(); },
  };
}

test.describe('[unit] settingsMigration: dawne ustawienia', () => {
  test('lista przestarzałych kluczy: przełącznik wersji, tryby, indeksy, historia', () => {
    expect(S.OBSOLETE_KEYS).toEqual(['modelVersion', 'analysisMode', 'selectedIndices', 'koneczny_history']);
    for (const k of S.KEPT_KEYS) expect(S.OBSOLETE_KEYS).not.toContain(k);
  });

  for (const v of ['v2', 'v3', 'both', '', null, 0, { a: 1 }]) {
    test(`modelVersion = ${JSON.stringify(v)} jest usuwany (każda wartość = v3)`, async () => {
      const area = fakeArea({ apiKey: 'k', modelVersion: v });
      expect(await S.cleanup(area)).toEqual(['modelVersion']);
      expect(area.data).toEqual({ apiKey: 'k' });
    });
  }

  test('usuwa wszystkie dawne klucze naraz, zostawia klucz API, język i głowę', async () => {
    const area = fakeArea({ apiKey: 'k', konecznyLang: 'en', konecznyFabBottom: 200, konecznyFabHidden: false,
      modelVersion: 'both', analysisMode: 'full', selectedIndices: ['quincunx'], koneczny_history: { 'https://a': [] } });
    expect((await S.cleanup(area)).sort()).toEqual(['analysisMode', 'koneczny_history', 'modelVersion', 'selectedIndices']);
    expect(Object.keys(area.data).sort()).toEqual(['apiKey', 'konecznyFabBottom', 'konecznyFabHidden', 'konecznyLang']);
  });

  test('negatywny: nic do usunięcia → nie woła remove', async () => {
    const area = fakeArea({ apiKey: 'k' });
    let removed = false;
    const spy = { ...area, remove: (k: string[], cb: () => void) => { removed = true; cb(); } };
    expect(await S.cleanup(spy)).toEqual([]);
    expect(removed).toBe(false);
  });

  test('negatywny: brak storage albo zepsuty storage nie rzuca', async () => {
    expect(await S.cleanup(undefined)).toEqual([]);
    expect(await S.cleanup({})).toEqual([]);
    expect(await S.cleanup({ get() { throw new Error('x'); }, remove() {} })).toEqual([]);
    expect(S.obsoleteKeysIn(null)).toEqual([]);
    expect(S.obsoleteKeysIn('śmieci')).toEqual([]);
  });
});
