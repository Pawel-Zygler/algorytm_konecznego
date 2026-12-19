/**
 * TESTY JEDNOSTKOWE — stany głowy Konecznego i zapis wyniku do odświeżenia strony (analysisSession.js).
 * Zasada: tylko stan „brak wyniku” wydaje tokeny po kliknięciu głowy; w trakcie analizy nie da się
 * odpalić drugiej; wynik dotyczy adresu bez kotwicy.
 */
import { test, expect } from '@playwright/test';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const S = require(path.resolve(__dirname, '../../../extension/services/analysisSession.js'));
const { STATES } = S;

test.describe('Unit: stan analizy (analysisSession.js)', () => {
  test('pięć stanów: brak wyniku, w toku, gotowy, zatrzymano, błąd', () => {
    expect(S.ALL).toEqual(['idle', 'running', 'done', 'stopped', 'error']);
  });

  test('przejścia: start → w toku → gotowy / zatrzymano / błąd, a z każdego końca można zacząć od nowa', () => {
    expect(S.transition('idle', 'start')).toBe('running');
    expect(S.transition('running', 'success')).toBe('done');
    expect(S.transition('running', 'stop')).toBe('stopped');
    expect(S.transition('running', 'fail')).toBe('error');
    for (const end of ['done', 'stopped', 'error']) expect(S.transition(end, 'start')).toBe('running');
  });

  test('negatywny: w trakcie analizy nie da się uruchomić drugiej (podwójne tokeny)', () => {
    expect(S.transition('running', 'start')).toBeNull();
  });

  test('negatywny: Stop i sukces poza analizą w toku są ignorowane', () => {
    for (const st of ['idle', 'done', 'stopped', 'error']) {
      expect(S.transition(st, 'stop')).toBeNull();
      expect(S.transition(st, 'success')).toBeNull();
    }
    expect(S.transition('nieznany', 'start')).toBeNull();
  });

  test('kliknięcie głowy: tylko „brak wyniku” przy zamkniętym panelu uruchamia analizę', () => {
    expect(S.fabClickAction('idle', false)).toBe('open-and-run');
    expect(S.fabClickCostsTokens('idle', false)).toBe(true);
    for (const st of ['running', 'done', 'stopped', 'error']) {
      expect(S.fabClickAction(st, false)).toBe('open');
      expect(S.fabClickCostsTokens(st, false)).toBe(false);
    }
  });

  test('negatywny: kliknięcie głowy przy otwartym panelu tylko go chowa, w każdym stanie', () => {
    for (const st of S.ALL) {
      expect(S.fabClickAction(st, true)).toBe('close');
      expect(S.fabClickCostsTokens(st, true)).toBe(false);
    }
  });

  test('wygląd: w toku przycisk Stop, po zatrzymaniu „Uruchom ponownie”, znaczki stanów', () => {
    expect(S.fabView('running')).toMatchObject({ pill: 'stop', badge: 'running', costsTokens: false });
    expect(S.fabView('stopped')).toMatchObject({ pill: 'restart', badge: 'stopped', costsTokens: false });
    expect(S.fabView('stopped', true)).toMatchObject({ pill: null, badge: 'stopped' }); // przycisk jest wtedy w panelu
    expect(S.fabView('running', true)).toMatchObject({ pill: 'stop' }); // Stop przy głowie zawsze
    expect(S.fabView('done')).toMatchObject({ pill: null, badge: 'done', costsTokens: false });
    expect(S.fabView('error')).toMatchObject({ pill: null, badge: 'error', costsTokens: false });
    expect(S.fabView('idle')).toMatchObject({ pill: null, badge: null, costsTokens: true });
  });

  test('podpowiedź głowy zawsze mówi, czy kliknięcie wyda tokeny', () => {
    expect(S.fabView('idle').title).toContain('zużywa tokeny');
    expect(S.fabView('done').title).toContain('bez tokenów');
    expect(S.fabView('running').title).toContain('bez nowych zapytań');
    expect(S.fabView('stopped').title).toContain('bez nowych zapytań');
    expect(S.fabView('error').title).toContain('bez nowych zapytań');
  });

  test('negatywny: nieznany stan wygląda jak „brak wyniku” (bezpieczny domyślny)', () => {
    expect(S.fabView(undefined)).toMatchObject({ pill: null, badge: null });
  });

  test('klucz strony: kotwica (#) nie zmienia strony, ścieżka i parametry zmieniają', () => {
    expect(S.pageKey('https://a.pl/x?y=1#sekcja')).toBe('https://a.pl/x?y=1');
    expect(S.isSameDocumentKey('https://a.pl/x?y=1', 'https://a.pl/x?y=1#inna')).toBe(true);
    expect(S.isSameDocumentKey('https://a.pl/x?y=1', 'https://a.pl/x?y=2')).toBe(false);
    expect(S.isSameDocumentKey('https://a.pl/x', 'https://a.pl/z')).toBe(false);
  });

  test('negatywny: brak zapisanego klucza nigdy nie pasuje', () => {
    expect(S.isSameDocumentKey(null, 'https://a.pl/')).toBe(false);
    expect(S.isSameDocumentKey('', '')).toBe(false);
    expect(S.pageKey(undefined)).toBe('');
  });

  test('wiek wyniku po polsku i angielsku', () => {
    const t0 = new Date(2026, 11, 19, 14, 5, 9).getTime();
    expect(S.formatClock(t0)).toBe('14:05:09');
    expect(S.formatAge(t0, t0 + 10_000)).toBe('przed chwilą');
    expect(S.formatAge(t0, t0 + 5 * 60_000)).toBe('5 min temu');
    expect(S.formatAge(t0, t0 + 2 * 3600_000 + 60_000)).toBe('2 godz. temu');
    expect(S.formatAge(t0, t0 + 5 * 60_000, 'en')).toBe('5 min ago');
    expect(S.resultInfoText(t0, t0 + 5 * 60_000)).toBe(
      'Wynik z 14:05:09 (5 min temu). Ponowne otwarcie panelu pokazuje ten wynik bez nowych zapytań, aż do odświeżenia strony.');
  });

  test('negatywny: zegar przesunięty wstecz i śmieci nie psują tekstu', () => {
    const t0 = Date.now();
    expect(S.formatAge(t0, t0 - 60_000)).toBe('przed chwilą');
    expect(S.formatClock('abc')).toBe('—');
  });
});
