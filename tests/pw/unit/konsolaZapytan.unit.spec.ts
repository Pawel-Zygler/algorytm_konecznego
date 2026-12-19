/**
 * TESTY JEDNOSTKOWE — dane dla konsoli zapytań w panelu (runda 5C, Paweł 2026-12-19):
 * liczba stron PDF z pliku i wiersz na każde wysłanie do Gemini (z tokenami z usageMetadata).
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { pathToFileURL } from 'url';

const MOD = pathToFileURL(path.resolve(__dirname, '../../../extension/services/geminiClient.js')).href;
const buf = (s: string) => new TextEncoder().encode(s).buffer;
const realFetch = globalThis.fetch;
const task = (id: string) => ({ indexId: id, systemInstruction: 's', prompt: 'p', responseSchema: { type: 'OBJECT' } });
const usage = { promptTokenCount: 109402, cachedContentTokenCount: 98000, candidatesTokenCount: 2300, thoughtsTokenCount: 10 };

test.describe('Unit: konsola zapytań (geminiClient.js)', () => {
  test.afterEach(() => { globalThis.fetch = realFetch; });

  test('countPdfPages: /Count drzewa stron (w obu kolejnościach), inaczej liczba obiektów /Type /Page', async () => {
    const G = await import(MOD);
    expect(G.countPdfPages(buf('%PDF-1.4 1 0 obj << /Type /Pages /Kids [3 0 R] /Count 413 >> endobj'))).toBe(413);
    expect(G.countPdfPages(buf('<< /Count 12 /Kids [] /Type /Pages >> << /Type /Pages /Count 3 >>'))).toBe(12);
    expect(G.countPdfPages(buf('<< /Type /Page /Parent 2 0 R >> << /Type/Page >> << /Type /Pages >>'))).toBe(2);
  });

  test('negatywny: plik bez stron = 0 (konsola pokaże „stron: ?”, nie zmyśla liczby)', async () => {
    const G = await import(MOD);
    expect(G.countPdfPages(buf('to nie jest PDF'))).toBe(0);
    expect(G.countPdfPages(new ArrayBuffer(0))).toBe(0);
  });

  test('każde wysłanie = jeden wiersz: „w toku”, potem kod HTTP i tokeny; 429 i ponowienie to dwa wiersze', async () => {
    const G = await import(MOD);
    let n = 0;
    globalThis.fetch = (async () => {
      n += 1;
      if (n === 1) return { ok: false, status: 429, json: async () => ({ error: { message: 'quota' } }) };
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"a":1}' }] } }], usageMetadata: usage }) };
    }) as any;
    const ev: any[] = [];
    await G.runTasksWithConcurrency([task('v3:TP')], 'k', 1, null, null, null, (t: string, st: string, info: any) => ev.push({ t, st, info }));
    const req = ev.filter((e) => e.st === 'request').map((e) => e.info);
    const ids = [...new Set(req.map((r) => r.id))];
    expect(ids.length).toBe(2);
    const last = (id: string) => req.filter((r) => r.id === id).pop();
    expect(req.filter((r) => r.status === 'pending').length).toBe(2);
    expect(last(ids[0]).status).toBe(429);
    expect(last(ids[0]).tokIn).toBeNull();
    expect(last(ids[1])).toMatchObject({ status: 200, tokIn: 109402, cached: 98000, tokOut: 2310 });
    expect(ev.every((e) => e.t === 'v3:TP')).toBe(true);
    expect(ev.filter((e) => e.st === 'done').length).toBe(1);
  });

  test('negatywny: błąd po odpowiedzi HTTP nie dubluje wiersza (jedno zakończenie na wysłanie)', async () => {
    const G = await import(MOD);
    globalThis.fetch = (async () => ({ ok: false, status: 418, json: async () => ({}) })) as any;
    const recs: any[] = [];
    await G.callGeminiStructured({ apiKey: 'k', prompt: 'p', responseSchema: {}, onRequest: (r: any) => recs.push(r) }).catch(() => {});
    const ends = recs.filter((r) => r.status !== 'pending');
    const sends = recs.filter((r) => r.status === 'pending');
    expect(sends.length).toBeGreaterThan(0);
    expect(ends.length).toBe(sends.length);
  });
});
