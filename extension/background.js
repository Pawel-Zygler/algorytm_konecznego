/**
 * Service worker wtyczki (Chrome MV3): tekst strony → 131 pytań v3 do Gemini (llmV3.js)
 * → weryfikacja cytatów (S-01) → klasyfikator v3 (konecznyModelV3.js, macierz v3.0).
 */

import { runTasksWithConcurrency, fetchPdfAsPart, isUserAbort, makeAbortError } from './services/geminiClient.js';
// UMD, kolejność ważna: dane → klasyfikator → etap LLM → porządki w ustawieniach
import './services/stwierdzeniaV3.js';
import './services/konecznyModelV3.js';
import './services/llmV3.js';
import './services/settingsMigration.js';

// Stare ustawienia (przełącznik wersji, tryby i indeksy dawnego silnika, historia wyników) nic już nie znaczą:
// usuwamy je przy każdym starcie service workera. Dowolna zapisana wartość wersji daje po prostu analizę v3.
globalThis.KonecznySettings.cleanup(globalThis.chrome && chrome.storage && chrome.storage.local);

/**
 * 131 pytań do tekstu (7 zadań po wyznaczniku) → weryfikacja cytatów (S-01) → klasyfikator v3.
 * Zwraca { result, answers, downgraded }.
 */
async function runV3(text, isPdf, pdfPart, apiKey, log, signal = null, onProgress = null) {
  const L = globalThis.LlmV3;
  const V3 = globalThis.KonecznyModelV3;
  const notes = [];
  const tasks = L.buildTasks(text, isPdf);
  log('info', `[v3] Pytania do tekstu: ${tasks.length} porcji, 131 stwierdzeń`);
  const raw = await runTasksWithConcurrency(tasks, apiKey, 2, pdfPart, log, signal, onProgress);
  const ver = L.verify(raw, text, { isPdf });

  // S-08: siły mieszane bez wskazanej przewagi → dopytaj o SD-02
  if (ver.plain['SD-01'] === 'P' && (ver.plain['SD-02'] || '?') === '?') {
    log('info', '[v3] SD-01 = P bez przewagi sił: dopytuję o SD-02 (S-08)');
    try {
      // do konsoli w panelu idą tylko wiersze zapytań (lista 7 wyznaczników zostaje bez zmian)
      const onlyRequests = typeof onProgress === 'function' ? (task, state, info) => { if (state === 'request') onProgress(task, state, info); } : null;
      const extra = await runTasksWithConcurrency([L.buildFollowUpTask(text, isPdf, 'SD-02')], apiKey, 1, pdfPart, log, signal, onlyRequests);
      const more = L.verify(extra, text, { isPdf });
      if (more.answers['SD-02']) {
        ver.answers['SD-02'] = more.answers['SD-02'];
        ver.plain['SD-02'] = more.plain['SD-02'];
        ver.downgraded.push(...more.downgraded);
      }
    } catch (e) {
      if (isUserAbort(e, signal)) throw e;
      log('warn', `[v3] Dopytanie o SD-02 nie powiodło się: ${e?.message || e}`);
    }
    if ((ver.plain['SD-02'] || '?') === '?') {
      notes.push('SD-01 = P, a tekst nie wskazuje przewagi sił (SD-02 = ?): SD-01 liczone jako „?” (S-08).');
      ver.plain['SD-01'] = '?';
      ver.answers['SD-01'] = { ...ver.answers['SD-01'], odp: '?', uwaga: 'brak przewagi sił (S-08)' };
    }
  }

  const result = V3.classify(ver.plain);
  result.notes = [...(result.notes || []), ...notes];
  if (ver.downgraded.length) {
    result.notes.push(`${ver.downgraded.length} odpowiedzi bez cytatu obecnego w tekście zamieniono na „?” (S-01).`);
  }
  if (isPdf) result.notes.push('Dokument PDF: cytatów nie sprawdzono z tekstem w przeglądarce (S-01).');
  log('info', `[v3] Wynik: ${result.key} (${result.status}), odpowiedzi z cytatem: ${result.answered}, zamienione na „?”: ${ver.downgraded.length}`);
  return { result, answers: ver.answers, downgraded: ver.downgraded };
}

async function handleAnalyzeText(payload, apiKey, onLog = null, signal = null, onProgress = null) {
  const log = (level, message) => {
    const prefix = '[Koneczny SW]';
    if (level === 'error') console.error(prefix, message);
    else if (level === 'warn') console.warn(prefix, message);
    else console.log(prefix, message);
    if (typeof onLog === 'function') onLog(level, message);
  };

  const { text, pdf_url: pdfUrl, url, title } = payload || {};

  const isPdf = Boolean(pdfUrl && !text);
  if (!isPdf && (!text || text.trim().length < 50)) {
    throw new Error('Niewystarczająca ilość tekstu na stronie do analizy.');
  }

  log('info', `Start analizy v3: typ=${isPdf ? 'PDF' : 'HTML'}`);
  // Statystyka źródła dla konsoli w panelu: ile tekstu czyta każde zapytanie
  const emitSource = (info) => { if (typeof onProgress === 'function') { try { onProgress('source', 'source', info); } catch { /* panel zamknięty */ } } };
  if (!isPdf) emitSource({ kind: 'html', chars: text.length });
  const pdfPart = isPdf ? await fetchPdfAsPart(pdfUrl, apiKey, log, signal, emitSource) : null;
  const v3 = await runV3(text || '', isPdf, pdfPart, apiKey, log, signal, onProgress);
  if (signal && signal.aborted) throw makeAbortError();

  return {
    v3,
    source_url: url || '',
    title: title || '',
    analyzed_via: 'chrome-direct',
  };
}

/**
 * Testy E2E podstawiają gotowy wynik analizy przez globalThis.__konecznyE2eAnalyze
 * (ustawiane w service workerze z Playwrighta, e2e/fixtures/extension.fixture.ts).
 * Strona ani content script nie mają dostępu do zmiennych globalnych service workera.
 */
function analyzeEntry(payload, apiKey, log, signal, onProgress) {
  const stub = globalThis.__konecznyE2eAnalyze;
  return typeof stub === 'function'
    ? stub(payload, apiKey, log, signal, onProgress)
    : handleAnalyzeText(payload, apiKey, log, signal, onProgress);
}

if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onConnect) {
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== 'koneczny-analyze') return;

    let disconnected = false;
    let keepaliveTimer = null;
    // Jeden AbortController na port = na jedną analizę. Stop (CANCEL), rozłączenie portu
    // (Stop w content.js, odświeżenie/zamknięcie karty) zrywa wszystkie trwające fetch do Gemini
    // i blokuje wysłanie kolejnych zadań.
    const controller = new AbortController();
    const abort = (why) => {
      if (controller.signal.aborted) return;
      console.warn('[Koneczny SW]', `Przerywam analizę (${why}): zrywam połączenia z Gemini.`);
      controller.abort();
    };

    port.onDisconnect.addListener(() => {
      disconnected = true;
      if (keepaliveTimer) clearInterval(keepaliveTimer);
      abort('port rozłączony');
    });

    port.onMessage.addListener((message) => {
      if (!message) return;
      if (message.action === 'CANCEL') {
        abort('Stop użytkownika');
        return;
      }
      if (message.action !== 'ANALYZE_TEXT') return;

      keepaliveTimer = setInterval(() => {
        if (!disconnected) {
          try {
            port.postMessage({ type: 'KEEPALIVE' });
          } catch {
            // Ignore if port already closed
          }
        }
      }, 10000);

      const emitLog = (level, msgText) => {
        if (!disconnected) {
          try {
            port.postMessage({ type: 'LOG', level, message: msgText });
          } catch {
            // Ignore if port already closed
          }
        }
      };

      // Postęp 7 zapytań (po jednym na wyznacznik) dla listy w panelu
      const emitProgress = (task, state, info) => {
        if (disconnected) return;
        try {
          port.postMessage(info ? { type: 'PROGRESS', task, state, info } : { type: 'PROGRESS', task, state });
        } catch {
          // Ignore if port already closed
        }
      };

      analyzeEntry(message.payload, message.apiKey, emitLog, controller.signal, emitProgress)
        .then((data) => {
          if (!disconnected) {
            port.postMessage({ type: 'RESULT', ok: true, data });
          }
        })
        .catch((err) => {
          const aborted = isUserAbort(err, controller.signal);
          if (aborted) console.warn('[Koneczny SW]', 'Analiza zatrzymana: nie wysyłam kolejnych zapytań do Gemini.');
          if (!disconnected) {
            try {
              port.postMessage({
                type: 'RESULT',
                ok: false,
                aborted,
                error: err?.message || 'Nieznany błąd analizy w trybie Chrome.',
              });
            } catch {
              // Ignore if port already closed
            }
          }
        })
        .finally(() => {
          if (keepaliveTimer) clearInterval(keepaliveTimer);
        });
    });
  });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== 'object') {
    return false;
  }

  if (message.action === 'HEALTH_CHECK') {
    sendResponse({ ok: true, status: 'ready', mode: 'direct' });
    return false;
  }

  if (message.action === 'ANALYZE_TEXT') {
    analyzeEntry(message.payload, message.apiKey)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Nieznany błąd analizy w trybie Chrome.' }));
    return true; // Keep message channel open for async response
  }

  return false;
});

