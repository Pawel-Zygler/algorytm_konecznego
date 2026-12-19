// Koneczny Civilization Analyzer — stan analizy strony (czyste funkcje, testowalne bez przeglądarki).
//
// Wynik analizy żyje w pamięci content scriptu tej karty: przetrwa zamknięcie panelu krzyżykiem
// i otwarcie/zamknięcie popupu wtyczki, a znika dopiero przy odświeżeniu lub opuszczeniu strony
// (nowy dokument = nowy content script). Dlatego nie trzeba nic czyścić ręcznie, a ponowne
// otwarcie panelu nigdy nie wysyła zapytania do Gemini.
(function (root) {
  'use strict';

  /** Stany głowy Konecznego i panelu. */
  const STATES = Object.freeze({
    IDLE: 'idle',         // brak wyniku dla tej strony
    RUNNING: 'running',   // analiza w toku (trwają zapytania do Gemini)
    DONE: 'done',         // wynik gotowy, zapisany do odświeżenia strony
    STOPPED: 'stopped',   // użytkownik zatrzymał analizę
    ERROR: 'error',       // analiza zakończyła się błędem
  });

  const ALL = Object.values(STATES);

  /**
   * Dozwolone przejścia. START z RUNNING jest zabronione: drugie kliknięcie nie odpala
   * równoległej, drugiej analizy (to byłyby podwójne tokeny).
   */
  const TRANSITIONS = {
    idle: { start: 'running' },
    running: { success: 'done', stop: 'stopped', fail: 'error' },
    done: { start: 'running' },
    stopped: { start: 'running' },
    error: { start: 'running' },
  };

  /** Nowy stan po zdarzeniu albo null, gdy przejście jest niedozwolone. */
  function transition(state, event) {
    const row = TRANSITIONS[state];
    return (row && row[event]) || null;
  }

  /**
   * Co zrobi kliknięcie głowy: tylko otwiera albo zamyka panel, w każdym stanie. Analizę uruchamia dopiero
   * „Start” przy dziale albo „Analizuj wszystkie” w panelu (Paweł 2026-12-19: najpierw źródła działów, potem start),
   * więc kliknięcie głowy nigdy nie wydaje tokenów.
   * @returns {'close'|'open'}
   */
  function fabClickAction(state, panelOpen) {
    return panelOpen ? 'close' : 'open';
  }

  /** Czy kliknięcie głowy wyda tokeny Gemini. */
  function fabClickCostsTokens(state, panelOpen) {
    return fabClickAction(state, panelOpen) === 'open-and-run';
  }

  /**
   * Wygląd głowy i przycisku obok niej w danym stanie.
   * pill: przycisk obok głowy ('stop' | 'restart' | null); badge: znaczek na głowie.
   */
  function fabView(state, panelOpen = false) {
    const open = Boolean(panelOpen);
    switch (state) {
      case STATES.RUNNING:
        return {
          badge: 'running',
          pill: 'stop',
          title: open
            ? 'Analiza w toku. Kliknij, aby schować panel (analiza trwa dalej). Stop przerywa analizę.'
            : 'Analiza w toku. Kliknij, aby pokazać panel (bez nowych zapytań). Stop przerywa analizę.',
          costsTokens: false,
        };
      case STATES.DONE:
        return {
          badge: 'done',
          pill: null,
          title: open
            ? 'Wynik gotowy. Kliknij, aby schować panel (wynik zostaje do odświeżenia strony).'
            : 'Wynik gotowy. Kliknij, aby pokazać zapisany wynik (bez nowych zapytań, bez tokenów).',
          costsTokens: false,
        };
      case STATES.STOPPED:
        return {
          badge: 'stopped',
          // Przy otwartym panelu „Uruchom ponownie” jest w panelu; obok głowy tylko przy zamkniętym
          pill: open ? null : 'restart',
          title: open
            ? 'Analiza zatrzymana. Kliknij, aby schować panel.'
            : 'Analiza zatrzymana. Kliknij, aby pokazać panel (bez nowych zapytań). „Uruchom ponownie” wysyła nowe zapytania.',
          costsTokens: false,
        };
      case STATES.ERROR:
        return {
          badge: 'error',
          pill: null,
          title: open
            ? 'Analiza zakończona błędem. Kliknij, aby schować panel.'
            : 'Analiza zakończona błędem. Kliknij, aby pokazać szczegóły (bez nowych zapytań).',
          costsTokens: false,
        };
      default:
        return {
          badge: null,
          pill: null,
          title: open
            ? 'Kliknij, aby schować panel.'
            : 'Kliknij, aby otworzyć panel: dodasz źródła do działów i uruchomisz analizę (samo otwarcie nic nie wysyła). Przeciągnij w górę lub w dół, aby przesunąć.',
          costsTokens: false,
        };
    }
  }

  /**
   * Klucz strony dla zapisanego wyniku: adres bez kotwicy (#). Zmiana kotwicy to ta sama strona,
   * zmiana ścieżki lub parametrów (np. nawigacja w aplikacji SPA) to inna strona.
   */
  function pageKey(href) {
    const s = String(href || '');
    const hash = s.indexOf('#');
    return hash >= 0 ? s.slice(0, hash) : s;
  }

  /** Czy zapisany wynik dotyczy strony o adresie href. */
  function isSameDocumentKey(savedKey, href) {
    return Boolean(savedKey) && savedKey === pageKey(href);
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  /** Godzina powstania wyniku, np. „14:05:09”. */
  function formatClock(ts) {
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return '—';
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /** Wiek wyniku po polsku albo angielsku: „przed chwilą”, „5 min temu”, „2 godz. temu”. */
  function formatAge(ts, now, lang = 'pl') {
    const diff = Math.max(0, Math.floor((Number(now) - Number(ts)) / 1000));
    const en = lang === 'en';
    if (!Number.isFinite(diff)) return '';
    if (diff < 45) return en ? 'just now' : 'przed chwilą';
    const min = Math.round(diff / 60);
    if (min < 60) return en ? `${min} min ago` : `${min} min temu`;
    const h = Math.floor(min / 60);
    return en ? `${h} h ago` : `${h} godz. temu`;
  }

  /** Tekst paska nad wynikiem: kiedy powstał i że ponowne otwarcie nic nie kosztuje. */
  function resultInfoText(finishedAt, now, lang = 'pl') {
    const clock = formatClock(finishedAt);
    const age = formatAge(finishedAt, now, lang);
    return lang === 'en'
      ? `Result from ${clock} (${age}). Reopening the panel shows this result without new requests, until you reload the page.`
      : `Wynik z ${clock} (${age}). Ponowne otwarcie panelu pokazuje ten wynik bez nowych zapytań, aż do odświeżenia strony.`;
  }

  const api = {
    STATES, ALL, transition, fabClickAction, fabClickCostsTokens, fabView,
    pageKey, isSameDocumentKey, formatClock, formatAge, resultInfoText,
  };

  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.KonecznySession = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
