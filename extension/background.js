/**
 * Chrome Extension MV3 Service Worker for Standalone Koneczny Civilization Analysis.
 * Orchestrates prompts -> Gemini REST API -> Koneczny math engine -> local history storage.
 */

import { buildTasksForAnalysis } from './services/prompts.js';
import { runTasksWithConcurrency, fetchPdfAsPart } from './services/geminiClient.js';
import { calculateKonecznyMetrics, applyKonecznyClassifier, normalizeLlmData } from './services/konecznyEngine.js';
import { recordAndGetHistoryStats } from './services/historyStorage.js';
// v3 (UMD, kolejność ważna: dane → klasyfikator → etap LLM → przełącznik)
import './services/stwierdzeniaV3.js';
import './services/konecznyModelV3.js';
import './services/llmV3.js';
import './services/modelSwitch.js';

/**
 * Etap v3: 131 pytań do tekstu (7 zadań po wyznaczniku) → weryfikacja cytatów (S-01) → klasyfikator v3.
 * Zwraca obiekt dla result.v3: { result, answers, mode, shown, downgraded, notes } albo { error }.
 */
async function runV3(text, isPdf, pdfPart, apiKey, mode, log) {
  const L = globalThis.LlmV3;
  const V3 = globalThis.KonecznyModelV3;
  const notes = [];
  const tasks = L.buildTasks(text, isPdf);
  log('info', `[v3] Pytania do tekstu: ${tasks.length} porcji, 131 stwierdzeń`);
  const raw = await runTasksWithConcurrency(tasks, apiKey, 2, pdfPart, log);
  let ver = L.verify(raw, text, { isPdf });

  // S-08: siły mieszane bez wskazanej przewagi → dopytaj o SD-02
  if (ver.plain['SD-01'] === 'P' && (ver.plain['SD-02'] || '?') === '?') {
    log('info', '[v3] SD-01 = P bez przewagi sił: dopytuję o SD-02 (S-08)');
    try {
      const extra = await runTasksWithConcurrency([L.buildFollowUpTask(text, isPdf, 'SD-02')], apiKey, 1, pdfPart, log);
      const v2 = L.verify(extra, text, { isPdf });
      if (v2.answers['SD-02']) {
        ver.answers['SD-02'] = v2.answers['SD-02'];
        ver.plain['SD-02'] = v2.plain['SD-02'];
        ver.downgraded.push(...v2.downgraded);
      }
    } catch (e) {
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
  return { result, answers: ver.answers, mode, shown: mode === 'v3', downgraded: ver.downgraded };
}

async function handleAnalyzeText(payload, apiKey, onLog = null) {
  const log = (level, message) => {
    const prefix = '[Koneczny SW]';
    if (level === 'error') console.error(prefix, message);
    else if (level === 'warn') console.warn(prefix, message);
    else console.log(prefix, message);
    if (typeof onLog === 'function') onLog(level, message);
  };

  const { text, pdf_url: pdfUrl, url, title, mode = 'mantis', target_indices: targetIndices } = payload || {};

  const isPdf = Boolean(pdfUrl && !text);
  if (!isPdf && (!text || text.trim().length < 50)) {
    throw new Error('Niewystarczająca ilość tekstu na stronie do analizy.');
  }

  const normalizedMode = (mode || 'mantis').toLowerCase();
  const isPartial = Array.isArray(targetIndices) && targetIndices.length > 0;
  const tasks = buildTasksForAnalysis(text || '', normalizedMode, targetIndices, isPdf);

  if (tasks.length === 0) {
    throw new Error('Brak wybranych indeksów do analizy.');
  }

  log('info', `Start analizy: tryb=${normalizedMode}, typ=${isPdf ? 'PDF' : 'HTML'}, zadań=${tasks.length}`);

  const pdfPart = isPdf ? await fetchPdfAsPart(pdfUrl, apiKey, log) : null;
  const modelVersion = globalThis.ModelSwitch.resolveVersion({ modelVersion: payload?.model_version });
  const wantV3 = modelVersion !== 'v2' && !isPartial;
  // v2 i v3 równolegle; błąd v3 nie psuje wyniku v2
  const v3Promise = wantV3
    ? runV3(text || '', isPdf, pdfPart, apiKey, modelVersion, log).catch((err) => {
      log('error', `[v3] Błąd etapu v3: ${err?.message || err}`);
      return { error: err?.message || String(err), mode: modelVersion, shown: false };
    })
    : Promise.resolve(null);
  const llmData = await runTasksWithConcurrency(tasks, apiKey, 2, pdfPart, log);

  log('info', `Zebrano odpowiedzi dla ${Object.keys(llmData).length}/${tasks.length} sekcji. Liczę metryki Konecznego...`);
  // Wskaźniki o przeciwnym kierunku są odwracane; raw_ratings przechowuje wyniki po odwróceniu
  // (pole raw_score zachowuje odpowiedź modelu).
  const ratings = normalizeLlmData(llmData);
  let result = calculateKonecznyMetrics(ratings);
  result.raw_ratings = ratings;

  if (!isPartial) {
    // Jeden klasyfikator 2.0 dla wszystkich trybów (klucz Konecznego, O wielości cywilizacji, s. 234).
    result = applyKonecznyClassifier(text || title || '', result, ratings.koneczny_facts);
  }
  result.mode = normalizedMode === 'mantis' ? 'jmantis' : normalizedMode;

  const v3 = await v3Promise;
  if (v3) {
    if (v3.result) {
      v3.comparison = globalThis.ModelSwitch.compare(
        { key: result.civ_key, status: result.classification?.status }, v3.result);
    }
    result.v3 = v3;
  }
  result.model_version = modelVersion;

  result.history_stats = await recordAndGetHistoryStats(url, result.quincunx_coherence_score);
  result.source_url = url || '';
  result.title = title || '';
  result.analyzed_via = 'chrome-direct';

  log('info', `Analiza zakończona: cywilizacja=${result.primary_civilization || 'brak'}, quincunx=${result.quincunx_coherence_score}`);
  return result;
}

if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onConnect) {
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== 'koneczny-analyze') return;

    let disconnected = false;
    let keepaliveTimer = null;

    port.onDisconnect.addListener(() => {
      disconnected = true;
      if (keepaliveTimer) clearInterval(keepaliveTimer);
    });

    port.onMessage.addListener((message) => {
      if (!message || message.action !== 'ANALYZE_TEXT') return;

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

      handleAnalyzeText(message.payload, message.apiKey, emitLog)
        .then((data) => {
          if (!disconnected) {
            port.postMessage({ type: 'RESULT', ok: true, data });
          }
        })
        .catch((err) => {
          if (!disconnected) {
            port.postMessage({
              type: 'RESULT',
              ok: false,
              error: err?.message || 'Nieznany błąd analizy w trybie Chrome.',
            });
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
    handleAnalyzeText(message.payload, message.apiKey)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Nieznany błąd analizy w trybie Chrome.' }));
    return true; // Keep message channel open for async response
  }

  return false;
});

