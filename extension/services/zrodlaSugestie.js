// Koneczny Civilization Analyzer — sugestie źródeł per dział (Paweł 2026-12-19, makieta G).
//
// Po 3 źródła na dział, dobrane do pytań tego działu (w nawiasie identyfikatory pytań, na które odpowiadają).
// Na razie tylko dla frazy „Polska”: akty prawne z ISAP / API Sejmu (tekst jednolity w PDF, linki sprawdzone 2026-12-19).
// Dla innej frazy panel nie zgaduje: prosi o wklejenie własnego linku albo tekstu.
(function (root) {
  'use strict';

  const ELI = (year, pos) => `https://api.sejm.gov.pl/eli/acts/DU/${year}/${pos}/text.pdf`;
  const KONSTYTUCJA = ELI(1997, 483);

  const POLSKA = {
    TP: [
      { label: 'Kodeks rodzinny i opiekuńczy', url: ELI(2026, 236), q: 'TP-01–06' },
      { label: 'Kodeks cywilny (księga IV: spadki)', url: ELI(2026, 795), q: 'TP-13' },
      { label: 'Konstytucja RP, art. 18, 21, 64', url: KONSTYTUCJA, q: 'TP-09' },
    ],
    PP: [
      { label: 'Konstytucja RP', url: KONSTYTUCJA, q: 'PP-01, 13, 15' },
      { label: 'Prawo o ustroju sądów powszechnych', url: ELI(2024, 334), q: 'PP-21' },
      { label: 'Prawo o stowarzyszeniach', url: ELI(2020, 2261), q: 'PP-12' },
    ],
    QX: [
      { label: 'Ustawa o zdrowiu publicznym', url: ELI(2026, 149), q: 'QX-05' },
      { label: 'Ustawa o planowaniu rodziny (1993)', url: ELI(2022, 1575), q: 'QX-07' },
      { label: 'Prawo o szkolnictwie wyższym i nauce', url: ELI(2026, 1362), q: 'QX-10' },
    ],
    ET: [
      { label: 'Wyrok TK K 1/20 (planowanie rodziny)', url: ELI(2021, 175), q: 'ET-19' },
      { label: 'Kodeks karny, art. 231', url: ELI(2026, 1342), q: 'ET-02, 09' },
      { label: 'Ustawa o zawodach lekarza, art. 39', url: ELI(2026, 37), q: 'ET-11, 12' },
    ],
    SD: [
      { label: 'Konkordat ze Stolicą Apostolską', url: ELI(1998, 318), q: 'SD-03, 04' },
      { label: 'Ustawa o gwarancjach wolności sumienia i wyznania', url: ELI(2023, 265), q: 'SD-05, 06' },
      { label: 'Konstytucja RP, art. 25, 53', url: KONSTYTUCJA, q: 'SD-13' },
    ],
    US: [
      { label: 'Konstytucja RP, rozdz. IV–VI', url: KONSTYTUCJA, q: 'US-10, 13' },
      { label: 'Ustawa o samorządzie gminnym', url: ELI(2026, 662), q: 'US-09' },
      { label: 'Ustawa o obronie Ojczyzny', url: ELI(2025, 825), q: 'US-01, 02' },
    ],
    CZ: [
      { label: 'Ustawa o dniach wolnych od pracy', url: ELI(2025, 296), q: 'CZ-03, 04' },
      { label: 'Ustawa o IPN', url: ELI(2023, 102), q: 'CZ-06, 07' },
      { label: 'Konstytucja RP, preambuła', url: KONSTYTUCJA, q: 'CZ-07, 10' },
    ],
  };

  /** Fraza z tytułu strony: „Polska – Wikipedia, wolna encyklopedia” → „Polska”. */
  function phraseFromTitle(title) {
    const s = String(title || '').split(/\s+[–—|-]\s+|\s+·\s+/)[0].trim();
    return s.slice(0, 80);
  }

  /** Czy dla frazy mamy gotowe sugestie (Polska, Polski, RP, Rzeczpospolita…). */
  function hasSuggestions(phrase) {
    return /\b(polsk|polsc|rzeczpospolit|rp\b)/i.test(` ${String(phrase || '')}`);
  }

  /** 3 sugestie dla działu albo [] (fraza bez gotowych sugestii). */
  function suggestionsFor(phrase, prefix) {
    if (!hasSuggestions(phrase)) return [];
    return (POLSKA[prefix] || []).map((x) => ({ ...x }));
  }

  /**
   * Wpis użytkownika w polu źródła → źródło albo błąd.
   * Link http(s) = źródło do pobrania; dłuższy wklejony tekst (od 200 znaków) = tekst źródła;
   * sama nazwa nie wystarczy (model nie może korzystać z wiedzy spoza tekstu).
   */
  function parseSourceInput(raw) {
    const s = String(raw || '').trim();
    if (!s) return { error: 'empty' };
    if (/^https?:\/\/\S+$/i.test(s)) {
      let label = s;
      try {
        const u = new URL(s);
        const tail = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
        label = `${u.hostname.replace(/^www\./, '')}${tail ? ` · ${tail.replace(/_/g, ' ')}` : ''}`.slice(0, 80);
      } catch (_) { /* zostaje cały link */ }
      return { source: { label, url: s } };
    }
    if (s.length >= 200) {
      const first = s.split(/\s+/).slice(0, 6).join(' ');
      return { source: { label: `Wklejony tekst: ${first}…`.slice(0, 80), text: s } };
    }
    return { error: 'name-only' };
  }

  const api = { POLSKA, phraseFromTitle, hasSuggestions, suggestionsFor, parseSourceInput };
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  if (root) root.KonecznyZrodla = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
