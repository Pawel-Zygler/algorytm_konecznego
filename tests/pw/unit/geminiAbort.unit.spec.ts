/**
 * TESTY JEDNOSTKOWE — przerywanie zapytań do Gemini (geminiClient.js) bez przeglądarki.
 * fetch jest podstawiony: „wisi”, dopóki nie przyjdzie sygnał przerwania, i liczy wywołania.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { pathToFileURL } from 'url';

const MOD = pathToFileURL(path.resolve(__dirname, '../../../extension/services/geminiClient.js')).href;

type Call = { url: string; signal: AbortSignal | undefined };

function hangingFetch(calls: Call[]) {
  return (url: string, init: any) => {
    calls.push({ url, signal: init?.signal });
    return new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const e: any = new Error('The user aborted a request.');
        e.name = 'AbortError';
        reject(e);
      });
    });
  };
}

function okFetch(calls: Call[], body: any = { a: 1 }) {
  return async (url: string, init: any) => {
    calls.push({ url, signal: init?.signal });
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }] }) };
  };
}

const task = (id: string) => ({ indexId: id, systemInstruction: 's', prompt: 'p', responseSchema: { type: 'OBJECT' } });
const realFetch = globalThis.fetch;

test.describe('Unit: przerywanie zapytań do Gemini (geminiClient.js)', () => {
  test.afterEach(() => { globalThis.fetch = realFetch; });

  test('Stop przerywa trwający fetch i nie wysyła kolejnych zadań ani kolejnych modeli', async () => {
    const G = await import(MOD);
    const calls: Call[] = [];
    globalThis.fetch = hangingFetch(calls) as any;
    const ctrl = new AbortController();
    const run = G.runTasksWithConcurrency([task('a'), task('b'), task('c'), task('d'), task('e')], 'k', 2, null, null, ctrl.signal);
    await new Promise((r) => setTimeout(r, 20));
    expect(calls.length).toBe(2); // dwa równoległe zadania w locie
    ctrl.abort();
    const err = await run.catch((e: any) => e);
    expect(G.isUserAbort(err)).toBe(true);
    expect(err.message).toBe(G.ABORTED_MESSAGE);
    expect(calls.every((c) => c.signal?.aborted)).toBe(true); // fetch dostał przerwany sygnał
    await new Promise((r) => setTimeout(r, 50));
    expect(calls.length).toBe(2); // nic nowego po Stop
  });

  test('negatywny: przerwany sygnał przed startem = zero zapytań', async () => {
    const G = await import(MOD);
    const calls: Call[] = [];
    globalThis.fetch = okFetch(calls) as any;
    const ctrl = new AbortController();
    ctrl.abort();
    const err = await G.runTasksWithConcurrency([task('a')], 'k', 2, null, null, ctrl.signal).catch((e: any) => e);
    expect(G.isUserAbort(err)).toBe(true);
    expect(calls.length).toBe(0);
    const err2 = await G.callGeminiStructured({ apiKey: 'k', prompt: 'p', responseSchema: {}, signal: ctrl.signal }).catch((e: any) => e);
    expect(G.isUserAbort(err2)).toBe(true);
    expect(calls.length).toBe(0);
  });

  test('bez sygnału działa jak dawniej i każdy fetch ma własny sygnał (limit czasu)', async () => {
    const G = await import(MOD);
    const calls: Call[] = [];
    globalThis.fetch = okFetch(calls, { x: 2 }) as any;
    const res = await G.runTasksWithConcurrency([task('a'), task('b')], 'k', 2);
    expect(res).toEqual({ x: 2 });
    expect(calls.length).toBe(2);
    expect(calls.every((c) => c.signal && !c.signal.aborted)).toBe(true);
  });

  test('linkAbortSignal: Stop przerywa połączony sygnał, cleanup zdejmuje timer', async () => {
    const G = await import(MOD);
    const user = new AbortController();
    const linked = G.linkAbortSignal(user.signal, 10_000);
    expect(linked.signal.aborted).toBe(false);
    user.abort();
    expect(linked.signal.aborted).toBe(true);
    linked.cleanup();
  });

  test('negatywny: limit czasu przerywa fetch, ale nie jest „Stopem użytkownika”', async () => {
    const G = await import(MOD);
    const user = new AbortController();
    const linked = G.linkAbortSignal(user.signal, 5);
    await new Promise((r) => setTimeout(r, 20));
    expect(linked.signal.aborted).toBe(true);
    expect(user.signal.aborted).toBe(false);
    const timeoutErr: any = new Error('x'); timeoutErr.name = 'AbortError';
    expect(G.isUserAbort(timeoutErr, user.signal)).toBe(false);
    linked.cleanup();
  });
});
