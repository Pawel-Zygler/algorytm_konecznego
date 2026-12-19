/**
 * Źródła dodane do działu (Paweł 2026-12-19, makieta G): pobranie linku w service workerze
 * i zamiana na część zapytania do Gemini. PDF → inlineData / Files API (fetchPdfAsPart),
 * strona HTML → sam tekst. Pobrane źródła i wgrane PDF-y są pamiętane w pamięci service workera
 * (po adresie), więc drugi dział z tym samym źródłem ani ponowna analiza nie pobierają go drugi raz,
 * a Gemini dostaje identyczne bajty (lepsze trafienia pamięci podręcznej).
 */
import { fetchPdfAsPart } from './geminiClient.js';

/** Najwięcej znaków tekstu z jednej strony HTML (ok. 220 stron). */
export const MAX_HTML_CHARS = 400000;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', bdquo: '„', rdquo: '”', ldquo: '“', laquo: '«', raquo: '»', hellip: '…', shy: '' };

/** HTML → czysty tekst bez DOM (service worker nie ma DOMParser). */
export function htmlToText(html) {
  let s = String(html || '');
  const body = s.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (body) s = body[1];
  s = s
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg|nav|footer|header|aside|form)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<sup\b[^>]*class="[^"]*reference[^"]*"[\s\S]*?<\/sup>/gi, '')
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/article|\/blockquote)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => (n.toLowerCase() in ENTITIES ? ENTITIES[n.toLowerCase()] : m))
    .replace(/[ \t\f\v\r]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n');
  return s.trim();
}

/** Czy wpis użytkownika jest linkiem do pobrania. */
export function isHttpUrl(s) {
  return /^https?:\/\/\S+$/i.test(String(s || '').trim());
}

const cache = new Map(); // url → Promise<{ kind, text?, part?, meta }>

/** Do testów: wyczyszczenie pamięci pobranych źródeł. */
export function clearSourceCache() {
  cache.clear();
}

async function load(url, apiKey, log, signal) {
  if (/\.pdf(\?|#|$)/i.test(url)) {
    let meta = null;
    const part = await fetchPdfAsPart(url, apiKey, log, signal, (m) => { meta = m; });
    return { kind: 'pdf', part, meta: meta || { kind: 'pdf' } };
  }
  const res = await fetch(url, { credentials: 'omit', redirect: 'follow', ...(signal ? { signal } : {}) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = (res.headers.get('content-type') || '').toLowerCase();
  if (type.includes('application/pdf')) {
    // link bez .pdf, który zwraca PDF: pobieramy jeszcze raz jako PDF (fetchPdfAsPart liczy strony i wybiera inline / Files API)
    let meta = null;
    const part = await fetchPdfAsPart(url, apiKey, log, signal, (m) => { meta = m; });
    return { kind: 'pdf', part, meta: meta || { kind: 'pdf' } };
  }
  let text = htmlToText(await res.text());
  const truncated = text.length > MAX_HTML_CHARS;
  if (truncated) text = text.slice(0, MAX_HTML_CHARS);
  if (text.length < 50) throw new Error('za mało tekstu na stronie');
  return { kind: 'html', text, meta: { kind: 'html', chars: text.length, truncated } };
}

/**
 * Źródło działu → { label, kind: 'html'|'pdf'|'text', text?, part?, meta }.
 * src = { label, url } (link) albo { label, text } (tekst wklejony do pola).
 */
export async function resolveSource(src, apiKey, log = () => {}, signal = null) {
  const label = String((src && src.label) || (src && src.url) || 'źródło').slice(0, 200);
  if (src && typeof src.text === 'string' && src.text.trim()) {
    const text = src.text.trim().slice(0, MAX_HTML_CHARS);
    return { label, kind: 'text', text, meta: { kind: 'text', chars: text.length } };
  }
  const url = String((src && src.url) || '').trim();
  if (!isHttpUrl(url)) throw new Error('to nie jest link http(s)');
  let p = cache.get(url);
  if (!p) {
    p = load(url, apiKey, log, signal);
    cache.set(url, p);
    p.catch(() => cache.delete(url)); // nieudane pobranie (też Stop) nie zostaje w pamięci
  } else {
    log('info', `Źródło z pamięci (bez pobierania): ${url}`);
  }
  const got = await p;
  return { label, ...got };
}

/** PDF tej strony: pobrany i wgrany raz, potem z pamięci (7 działów = 7 zapytań, jeden upload). */
const pagePdfCache = new Map();
export async function pagePdfPart(url, apiKey, log, signal, onMeta) {
  let p = pagePdfCache.get(url);
  if (!p) {
    let meta = null;
    p = fetchPdfAsPart(url, apiKey, log, signal, (m) => { meta = m; }).then((part) => ({ part, meta }));
    pagePdfCache.set(url, p);
    p.catch(() => pagePdfCache.delete(url));
  }
  const got = await p;
  if (typeof onMeta === 'function' && got.meta) onMeta(got.meta);
  return got.part;
}
