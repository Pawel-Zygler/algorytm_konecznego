/**
 * Direct Gemini REST API client for Chrome Extension Service Worker.
 * Supports model fallback on 429/500/503/404 and bounded concurrency to respect free-tier RPM limits.
 */

const GEMINI_MODELS = [
  'gemini-3-flash-preview',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-3.1-pro-preview',
  'gemini-3-pro-preview',
  'gemini-pro-latest',
];

const RETRYABLE_STATUSES = new Set([404, 429, 500, 503]);
const unavailableModels = new Set();
let preferredModel = null;

/** Błąd przerwania przez użytkownika (Stop, zamknięcie karty, odświeżenie strony). */
export const ABORTED_MESSAGE = 'Analiza zatrzymana przez użytkownika.';

export function makeAbortError() {
  const err = new Error(ABORTED_MESSAGE);
  err.name = 'AbortError';
  err.userAborted = true;
  return err;
}

export function isUserAbort(err, signal = null) {
  return Boolean((err && err.userAborted) || (signal && signal.aborted));
}

function throwIfAborted(signal) {
  if (signal && signal.aborted) throw makeAbortError();
}

/** Czekanie, które Stop przerywa od razu (bez dalszych prób kolejnych modeli). */
function sleep(ms, signal = null) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) { reject(makeAbortError()); return; }
    const id = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() { clearTimeout(id); reject(makeAbortError()); }
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Sygnał dla jednego fetch: przerywa go Stop użytkownika (signal) albo limit czasu (timeoutMs).
 * Zwraca { signal, cleanup }; cleanup() zdejmuje timer i nasłuch.
 */
export function linkAbortSignal(signal, timeoutMs) {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onAbort, { once: true });
  }
  const timeoutId = timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null;
  return {
    signal: controller.signal,
    cleanup() {
      if (timeoutId) clearTimeout(timeoutId);
      if (signal) signal.removeEventListener('abort', onAbort);
    },
  };
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Downloads a PDF in the Service Worker and prepares a Gemini inlineData or fileData part.
 */
/** Liczba stron PDF z samego pliku (bez parsera): /Count drzewa stron albo liczba obiektów /Type /Page. 0 = nie wiadomo. */
export function countPdfPages(buffer) {
  try {
    const s = new TextDecoder('latin1').decode(buffer);
    let max = 0;
    for (const m of s.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)) {
      max = Math.max(max, Number(m[1] || m[2]) || 0);
    }
    if (max > 0) return max;
    return (s.match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
  } catch {
    return 0;
  }
}

export async function fetchPdfAsPart(pdfUrl, apiKey, onLog = null, signal = null, onMeta = null) {
  const log = typeof onLog === 'function' ? onLog : () => {};
  throwIfAborted(signal);
  log('info', `Pobieranie pliku PDF: ${pdfUrl}`);
  const response = await fetch(pdfUrl, {
    credentials: 'include',
    headers: { Accept: 'application/pdf,*/*' },
    ...(signal ? { signal } : {}),
  });
  if (!response.ok) {
    throw new Error(`Nie udało się pobrać pliku PDF (HTTP ${response.status}).`);
  }
  const buffer = await response.arrayBuffer();
  if (!buffer || buffer.byteLength === 0) {
    throw new Error('Pobrany plik PDF jest pusty.');
  }

  const sizeKb = Math.round(buffer.byteLength / 1024);
  log('info', `Pobrano PDF (${sizeKb} KB). Przygotowywanie dla Gemini...`);
  const meta = (upload) => {
    if (typeof onMeta !== 'function') return;
    try { onMeta({ kind: 'pdf', bytes: buffer.byteLength, pages: countPdfPages(buffer), upload }); } catch { /* tylko statystyka */ }
  };

  // Use inlineData only for small PDFs (<= 1 MB); upload larger PDFs once via Files API
  // so 6-24 analysis tasks don't re-upload multi-megabyte base64 payloads repeatedly.
  if (buffer.byteLength <= 1024 * 1024) {
    log('info', `PDF <= 1 MB -> używam inlineData (${sizeKb} KB)`);
    meta('inline');
    return {
      inlineData: {
        mimeType: 'application/pdf',
        data: arrayBufferToBase64(buffer),
      },
    };
  }

  // For larger PDFs (>1 MB), upload once via Gemini Files API resumable/raw upload
  log('info', `PDF > 1 MB (${sizeKb} KB) -> jednorazowy upload do Gemini Files API...`);
  const trimmedKey = (apiKey || '').trim();
  const uploadRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(trimmedKey)}`,
    {
      method: 'POST',
      headers: {
        'X-Goog-Upload-Protocol': 'raw',
        'X-Goog-Upload-Header-Content-Type': 'application/pdf',
        'Content-Type': 'application/pdf',
      },
      body: buffer,
      ...(signal ? { signal } : {}),
    }
  );
  if (!uploadRes.ok) {
    const errBody = await uploadRes.json().catch(() => ({}));
    throw new Error(`Nie udało się przesłać dużego PDF do Gemini Files API (${errBody?.error?.message || uploadRes.status}).`);
  }
  const uploadData = await uploadRes.json();
  const fileUri = uploadData?.file?.uri;
  if (!fileUri) {
    throw new Error('Gemini Files API nie zwróciło URI dla przesłanego pliku PDF.');
  }
  log('info', `PDF wgrany do Gemini Files API: ${fileUri}`);
  meta('files');
  return {
    fileData: {
      mimeType: 'application/pdf',
      fileUri,
    },
  };
}

/**
 * Calls Gemini generateContent endpoint with structured JSON output schema.
 */
export async function callGeminiStructured({ apiKey, systemInstruction, prompt, responseSchema, pdfPart = null, parts: partsIn = null, timeoutMs = 35000, taskLabel = '', onLog = null, signal = null, onRequest = null }) {
  const log = typeof onLog === 'function' ? onLog : () => {};
  // Dziennik zapytań dla konsoli w panelu: każde wysłanie do Gemini (także ponowienia) = jeden wiersz
  const report = (rec) => {
    if (typeof onRequest !== 'function') return;
    try { onRequest(rec); } catch { /* panel zamknięty: ignoruj */ }
  };
  throwIfAborted(signal);
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Brak klucza API Gemini. Wpisz klucz w ustawieniach wtyczki (popup).');
  }

  const trimmedKey = apiKey.trim();
  // parts: gotowe części zapytania (źródła działu: ta strona, źródła, PDF-y), prompt idzie na koniec
  const parts = Array.isArray(partsIn) && partsIn.length
    ? [...partsIn, ...(prompt ? [{ text: prompt }] : [])]
    : pdfPart ? [pdfPart, { text: prompt }] : [{ text: prompt }];
  const payload = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema,
    },
  };

  if (systemInstruction) {
    payload.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  let lastError = null;
  const candidateModels = [
    ...(preferredModel ? [preferredModel] : []),
    ...GEMINI_MODELS.filter((m) => m !== preferredModel && !unavailableModels.has(m)),
  ];
  const modelsToTry = candidateModels.length > 0 ? candidateModels : GEMINI_MODELS;

  for (let i = 0; i < modelsToTry.length; i += 1) {
    throwIfAborted(signal);
    const model = modelsToTry[i];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(trimmedKey)}`;
    const t0 = Date.now();
    const reqId = `${t0}-${Math.random().toString(36).slice(2, 8)}`;
    let reported = false; // jedno zakończenie na wysłanie (błąd rzucony po HTTP nie dubluje wiersza)
    const finish = (status, usage = null) => !reported && (reported = true) && report({
      id: reqId, model, status, t0, ms: Date.now() - t0,
      tokIn: usage ? usage.promptTokenCount ?? null : null,
      cached: usage ? usage.cachedContentTokenCount ?? 0 : null,
      tokOut: usage ? (usage.candidatesTokenCount || 0) + (usage.thoughtsTokenCount || 0) : null,
    });
    log('info', `${taskLabel ? `[${taskLabel}] ` : ''}Zapytanie do modelu ${model}...`);
    report({ id: reqId, model, status: 'pending', t0, ms: 0 });

    try {
      // Jeden sygnał: limit 35 s ALBO Stop użytkownika (zrywa połączenie z Gemini)
      const linked = linkAbortSignal(signal, timeoutMs);
      let response;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: linked.signal,
        });
      } finally {
        linked.cleanup();
      }

      if (!response.ok) {
        finish(response.status);
        const errBody = await response.json().catch(() => ({}));
        const apiMsg = errBody?.error?.message || `HTTP ${response.status}`;

        if (response.status === 400 || response.status === 401 || response.status === 403) {
          throw new Error(`Nieprawidłowy klucz API Gemini lub brak uprawnień (${apiMsg}).`);
        }

        if (response.status === 404) {
          unavailableModels.add(model);
          if (preferredModel === model) preferredModel = null;
          lastError = new Error(`Model ${model}: ${apiMsg}`);
          log('warn', `${taskLabel ? `[${taskLabel}] ` : ''}Model ${model} niedostępny (404), pomijam.`);
          continue;
        }

        if (RETRYABLE_STATUSES.has(response.status)) {
          lastError = new Error(`Model ${model}: ${apiMsg}`);
          log('warn', `${taskLabel ? `[${taskLabel}] ` : ''}Model ${model} zwrócił HTTP ${response.status} (${apiMsg}), próbuję kolejny...`);
          await sleep(response.status === 429 ? 1200 : 400, signal);
          continue;
        }

        throw new Error(`Błąd Gemini API (${model}): ${apiMsg}`);
      }

      const data = await response.json();
      finish(response.status, data?.usageMetadata || null);
      const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!candidateText) {
        lastError = new Error(`Model ${model} zwrócił pustą odpowiedź.`);
        log('warn', `${taskLabel ? `[${taskLabel}] ` : ''}Model ${model} zwrócił pustą odpowiedź.`);
        continue;
      }

      preferredModel = model;
      log('info', `${taskLabel ? `[${taskLabel}] ` : ''}OK (${model}, ${Date.now() - t0} ms)`);
      return JSON.parse(candidateText);
    } catch (err) {
      if (isUserAbort(err, signal)) {
        finish('stop');
        log('warn', `${taskLabel ? `[${taskLabel}] ` : ''}Przerwano zapytanie do ${model} (Stop).`);
        throw makeAbortError();
      }
      if (err.message && err.message.includes('Nieprawidłowy klucz API')) {
        throw err;
      }
      if (err.name === 'AbortError') {
        finish('timeout');
        log('warn', `${taskLabel ? `[${taskLabel}] ` : ''}Model ${model} przekroczył limit czasu (${Math.round(timeoutMs / 1000)} s), próbuję kolejny...`);
      } else {
        finish('sieć');
        log('warn', `${taskLabel ? `[${taskLabel}] ` : ''}Błąd sieci (${model}): ${err?.message || err}`);
      }
      lastError = err;
    }
  }

  throw lastError || new Error('Wszystkie modele Gemini odrzuciły zapytanie (limit zapytań lub błąd sieci).');
}

/**
 * Executes an array of prompt tasks with bounded concurrency and merges results into llmData.
 */
export async function runTasksWithConcurrency(tasks, apiKey, maxConcurrency = 2, pdfPart = null, onLog = null, signal = null, onProgress = null) {
  const log = typeof onLog === 'function' ? onLog : () => {};
  // Postęp zadań dla panelu (start / done / error), bez wpływu na wynik
  const progress = (task, state, info) => {
    if (typeof onProgress !== 'function') return;
    try { onProgress(task.indexId, state, info); } catch { /* panel zamknięty: ignoruj */ }
  };
  const llmData = {};
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return llmData;
  }

  let cursor = 0;
  let firstError = null;

  async function worker() {
    while (cursor < tasks.length) {
      // Po Stop nie wysyłamy już żadnego kolejnego zadania
      if (signal && signal.aborted) return;
      const idx = cursor;
      cursor += 1;
      const task = tasks[idx];
      progress(task, 'start');
      try {
        const res = await callGeminiStructured({
          apiKey,
          systemInstruction: task.systemInstruction,
          prompt: task.prompt,
          responseSchema: task.responseSchema,
          pdfPart,
          parts: task.parts || null,
          ...(task.timeoutMs ? { timeoutMs: task.timeoutMs } : {}),
          taskLabel: `${idx + 1}/${tasks.length}:${task.indexId}`,
          onLog: log,
          signal,
          onRequest: (rec) => progress(task, 'request', rec),
        });
        if (res && typeof res === 'object') {
          Object.assign(llmData, res);
        }
        progress(task, 'done', res);
      } catch (err) {
        if (isUserAbort(err, signal)) return;
        progress(task, 'error');
        log('error', `Błąd zadania ${task.indexId}: ${err?.message || err}`);
        if (!firstError) firstError = err;
      }
    }
  }

  const workerCount = Math.min(maxConcurrency, tasks.length);
  const workers = Array.from({ length: workerCount }, () => worker());
  await Promise.all(workers);
  throwIfAborted(signal);

  if (Object.keys(llmData).length === 0 && firstError) {
    throw firstError;
  }

  return llmData;
}

