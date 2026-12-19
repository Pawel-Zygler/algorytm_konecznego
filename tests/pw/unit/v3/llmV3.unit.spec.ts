/**
 * Etap LLM v3 (extension/services/llmV3.js): zadania dla Gemini, weryfikacja cytatów (S-01) i przejście
 * odpowiedzi → klasyfikator v3. Bez sieci: odpowiedzi modelu są nagrane z fikstury partii.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import { ROOT, STATEMENTS, PARTIES, loadV3 } from './v3helpers';

const L = require(path.join(ROOT, 'extension/services/llmV3.js'));

/** Odpowiedzi fikstury w formacie modelu (klucze TP_01) i tekst złożony z ich cytatów. */
function recorded(id: string) {
  const p = PARTIES.find(x => x.id === id)!;
  const raw: Record<string, any> = {};
  const quotes: string[] = [];
  for (const [k, v] of Object.entries(p.odpowiedzi)) {
    raw[L.toKey(k)] = v;
    if (v.cytat) quotes.push(v.cytat.replace(/\s*…\s*/g, ' (…) '));
    if (v.cytat_przeciw) quotes.push(v.cytat_przeciw);
  }
  return { raw, text: `Program. ${quotes.join('. ')}. Koniec.` };
}

test.describe('[v3] Etap LLM: zadania', () => {
  test('7 zadań po wyznaczniku pokrywa wszystkie 131 stwierdzeń, każde ze schematem T/F/P/?', () => {
    const tasks = L.buildTasks('Jakiś tekst programu.', false);
    expect(tasks).toHaveLength(7);
    const keys = tasks.flatMap((t: any) => Object.keys(t.responseSchema.properties));
    expect(keys.sort()).toEqual(STATEMENTS.map(s => L.toKey(s.id)).sort());
    for (const t of tasks) {
      expect(t.prompt).toContain('=== TEKST DO ANALIZY ===');
      for (const p of Object.values<any>(t.responseSchema.properties)) expect(p.properties.odp.enum).toEqual(['T', 'F', 'P', '?']);
    }
  });

  test('tekst na początku każdego zapytania, pytania za nim: wspólny początek dla pamięci podręcznej Gemini (Paweł 2026-12-19)', () => {
    const text = 'Program partii. '.repeat(200);
    const tasks = [...L.buildTasks(text, false), L.buildFollowUpTask(text, false, 'SD-02')];
    const prefix = `=== TEKST DO ANALIZY ===\n${text}\n=== KONIEC TEKSTU ===\n\n`;
    for (const t of tasks) {
      expect(t.prompt.startsWith(prefix)).toBe(true);
      expect(t.systemInstruction).toBe(tasks[0].systemInstruction);
    }
    // negatywny: pytania nie stoją przed tekstem (inaczej każdy początek byłby inny i cache by nie działał)
    for (const t of tasks) expect(t.prompt.indexOf('Pytani')).toBeGreaterThan(t.prompt.indexOf('=== KONIEC TEKSTU ==='));
  });

  test('PDF: prompt nie wkleja tekstu, mówi o załączonym dokumencie', () => {
    const t = L.buildTasks('', true)[0];
    expect(t.prompt).not.toContain('=== TEKST DO ANALIZY ===');
    expect(t.prompt).toContain('PDF');
  });

  test('dopytanie S-08 pyta tylko o SD-02', () => {
    const t = L.buildFollowUpTask('tekst', false, 'SD-02');
    expect(Object.keys(t.responseSchema.properties)).toEqual(['SD_02']);
  });
});

test.describe('[v3] Etap LLM: weryfikacja cytatów (S-01)', () => {
  test('cytat obecny w tekście przechodzi mimo innych cudzysłowów, wielkości liter i łamania wierszy', () => {
    const text = 'Uznajemy za „niedopuszczalne”\nzabijanie   dzieci nienarodzonych.';
    expect(L.quoteInText('uznajemy za "niedopuszczalne" zabijanie dzieci', text)).toBe(true);
  });

  test('wielokropek łączy dwa fragmenty, które oba muszą wystąpić', () => {
    const text = 'Polska jest zakorzeniona w tradycji i w społecznym nauczaniu Kościoła katolickiego.';
    expect(L.quoteInText('zakorzeniona … w społecznym nauczaniu Kościoła katolickiego', text)).toBe(true);
    expect(L.quoteInText('zakorzeniona … w nauczaniu papieża', text)).toBe(false);
  });

  test('negatywny: zmyślony cytat zamienia T na „?” i trafia na listę zamienionych', () => {
    const v = L.verify({ TP_01: { odp: 'T', cytat: 'Wielożeństwo jest zakazane', strona: '3' } }, 'Tekst o podatkach.', {});
    expect(v.plain['TP-01']).toBe('?');
    expect(v.downgraded).toEqual([expect.objectContaining({ id: 'TP-01', odp: 'T', powod: 'cytatu nie ma w tekście' })]);
  });

  test('negatywny: P bez cytatu „przeciw” zamienia się na „?”', () => {
    const v = L.verify({ 'QX_07': { odp: 'P', cytat: 'Uznajemy za niedopuszczalne zabijanie dzieci nienarodzonych' } },
      'Uznajemy za niedopuszczalne zabijanie dzieci nienarodzonych.', {});
    expect(v.plain['QX-07']).toBe('?');
  });

  test('negatywny: nieznany klucz i wartość spoza skali nie przechodzą do klasyfikatora', () => {
    const v = L.verify({ XX_99: { odp: 'T', cytat: 'a b c' }, TP_01: { odp: 'tak', cytat: 'a b c' } }, 'a b c', {});
    expect(v.plain).toEqual({ 'TP-01': '?' });
    expect(() => loadV3().classify(v.plain)).not.toThrow();
  });

  test('PDF: cytatów nie da się sprawdzić w przeglądarce, więc zostają z oznaczeniem zweryfikowany = false', () => {
    const v = L.verify({ TP_01: { odp: 'T', cytat: 'Monogamia', strona: '2' } }, '', { isPdf: true });
    expect(v.answers['TP-01']).toEqual(expect.objectContaining({ odp: 'T', zweryfikowany: false }));
  });
});

test.describe('[v3] Etap LLM → klasyfikator (nagrane odpowiedzi partii)', () => {
  test('PiS: odpowiedzi z cytatami przechodzą weryfikację i dają mieszankę z przewagą łacińskiej, 3 weta', () => {
    const { raw, text } = recorded('pis');
    const v = L.verify(raw, text, {});
    expect(v.downgraded).toEqual([]);
    const r = loadV3().classify(v.plain);
    expect(r.key).toBe('mixed');
    expect(r.dominant).toBe('latin');
    expect(r.broken_vetoes.map((x: any) => x.id).sort()).toEqual(['ET-01', 'ET-19', 'QX-07']);
    expect(v.answers['QX-07']).toEqual(expect.objectContaining({ odp: 'P', strona: '15', cytat_przeciw: expect.any(String) }));
  });

  test('KKP: łacińska częściowa', () => {
    const { raw, text } = recorded('kkp');
    const r = loadV3().classify(L.verify(raw, text, {}).plain);
    expect([r.key, r.status]).toEqual(['latin', 'partial']);
  });

  test('negatywny: te same odpowiedzi PiS na innym tekście (cytatów brak) → wszystko „?”, wynik nieokreślony', () => {
    const { raw } = recorded('pis');
    const v = L.verify(raw, 'Zupełnie inny tekst o drogach i mostach, bez żadnych cytowanych zdań.', {});
    expect(Object.values(v.plain).every(x => x === '?')).toBe(true);
    expect(loadV3().classify(v.plain).key).toBe('undetermined');
  });
});
