/**
 * TESTY JEDNOSTKOWE (podstawa piramidy) — extension/services/whyTooltip.js
 * Czyste funkcje, bez przeglądarki. Pozytywne i negatywne przypadki.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Why = require(path.resolve(__dirname, '../../../extension/services/whyTooltip.js'));

const polska = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../e2e/fixtures/mock_polska_result.json'), 'utf8'));

const META = {
  legal_dualism_scores: {
    PRIVATE_RIGHTS_SPHERE: { name: 'Sfera Praw Prywatnych', question: 'Czy państwo uznaje niezależną od siebie sferę praw prywatnych jednostki?' },
    FAMILY_AUTONOMY: { name: 'Pełna Autonomia Rodziny', question: 'Czy rodzina posiada pełną autonomię niezależną od państwa?' },
    PROPERTY_PROTECTION: { name: 'Ochrona Własności', question: 'Czy własność prywatna jest bezwzględnie chroniona i wolna od konfiskat?' }
  },
  sacrality_scores: {
    RELIGIOUS_LAW_SUPREMACY: { name: 'Supremacja Prawa Religijnego', question: 'Czy prawo religijne dominuje nad świeckim?' }
  }
};

test.describe('hexToRgba', () => {
  test('zamienia 6-znakowy hex na rgba', () => {
    expect(Why.hexToRgba('#6366f1', 0.5)).toBe('rgba(99, 102, 241, 0.5)');
  });
  test('obsługuje 3-znakowy hex', () => {
    expect(Why.hexToRgba('#fff', 1)).toBe('rgba(255, 255, 255, 1)');
  });
  test('negatywny: niepoprawny kolor → bezpieczny szary fallback', () => {
    expect(Why.hexToRgba('not-a-color', 0.3)).toBe('rgba(148, 163, 184, 0.3)');
    expect(Why.hexToRgba(undefined, 0.3)).toBe('rgba(148, 163, 184, 0.3)');
  });
  test('negatywny: alfa poza zakresem jest przycinana', () => {
    expect(Why.hexToRgba('#000000', 7)).toBe('rgba(0, 0, 0, 1)');
    expect(Why.hexToRgba('#000000', -2)).toBe('rgba(0, 0, 0, 0)');
  });
});

test.describe('intensityTier — progi natężenia', () => {
  const cases: Array<[number, string]> = [[0, 'low'], [44, 'low'], [45, 'medium'], [69, 'medium'], [70, 'strong'], [100, 'strong']];
  for (const [score, tier] of cases) {
    test(`wartość graniczna ${score} → ${tier}`, () => {
      expect(Why.intensityTier(score).key).toBe(tier);
    });
  }
  test('zaokrąglenie: 44.6 → umiarkowane (45)', () => {
    expect(Why.intensityTier(44.6).key).toBe('medium');
  });
  test('powyżej 100 traktowane jako silne', () => {
    expect(Why.intensityTier(140).key).toBe('strong');
  });
  test('negatywny: brak danych (-1, NaN, null, tekst) → null', () => {
    expect(Why.intensityTier(-1)).toBeNull();
    expect(Why.intensityTier(NaN)).toBeNull();
    expect(Why.intensityTier(null)).toBeNull();
    expect(Why.intensityTier('70')).toBeNull();
  });
});

test.describe('computeCivIntensity — wskaźnik przewodni', () => {
  test('łacińska: dualizm prawny 0.704 → 70 pkt, silne', () => {
    const r = Why.computeCivIntensity('latin', { dual: 0.704 }, [], 'pl');
    expect(r).toMatchObject({ score: 70, sourceKey: 'legal_dualism', source: 'dualizm prawny' });
    expect(r.tier.key).toBe('strong');
  });
  test('bizantyńska: 100 − dualizm (0.33 → 67 pkt, umiarkowane)', () => {
    const r = Why.computeCivIntensity('byzantine', { dual: 0.33 }, [], 'pl');
    expect(r.score).toBe(67);
    expect(r.tier.key).toBe('medium');
  });
  test('chińska używa tej samej miary co bizantyńska', () => {
    expect(Why.computeCivIntensity('chinese', { dual: 0.2 }, [], 'pl').score).toBe(80);
  });
  test('turańska: 100 − personalizm', () => {
    expect(Why.computeCivIntensity('turanian', { pers: 0.1 }, [], 'pl').score).toBe(90);
  });
  for (const civ of ['arab', 'jewish', 'brahmin', 'sacral']) {
    test(`wariant sakralny ${civ}: sakralność`, () => {
      const r = Why.computeCivIntensity(civ, { sacral: 0.3 }, [], 'pl');
      expect(r).toMatchObject({ score: 30, sourceKey: 'sacrality' });
      expect(r.tier.key).toBe('low');
    });
  }
  test('wartości > 1 są przycinane do 100 pkt', () => {
    expect(Why.computeCivIntensity('latin', { dual: 1.7 }, [], 'pl').score).toBe(100);
  });
  test('2.0: podobieństwo do modelu ma pierwszeństwo przed wskaźnikiem przewodnim', () => {
    const r = Why.computeCivIntensity('latin', { dual: 0.2 }, [{ key: 'latin', pct: 94 }], 'pl');
    expect(r).toMatchObject({ score: 94, sourceKey: 'similarity', source: 'podobieństwo do modelu' });
  });
  test('2.0: bez podobieństwa dla tej cywilizacji → wskaźnik przewodni', () => {
    const r = Why.computeCivIntensity('latin', { dual: 0.7 }, [{ key: 'byzantine', pct: 80 }], 'pl');
    expect(r).toMatchObject({ score: 70, sourceKey: 'legal_dualism' });
  });
  test('bug: mieszanka pokazywała „silne · N pkt” najbliższego modelu → bez natężenia (null)', () => {
    expect(Why.computeCivIntensity('syncretic', {}, [{ key: 'latin', pct: 85 }, { key: 'byzantine', pct: 57 }], 'pl')).toBeNull();
    expect(Why.computeCivIntensity('mixed', { dual: 0.9 }, [{ key: 'latin', pct: 85 }], 'pl')).toBeNull();
  });
  test('wynik nierozstrzygnięty nadal bierze najbliższy model ze spektrum', () => {
    const r = Why.computeCivIntensity('undetermined', {}, [{ key: 'latin', pct: 40 }, { key: 'byzantine', pct: 60 }], 'pl');
    expect(r).toMatchObject({ score: 60, sourceKey: 'similarity', source: 'podobieństwo do najbliższego modelu' });
  });
  test('EN: etykieta źródła po angielsku', () => {
    expect(Why.computeCivIntensity('latin', { dual: 0.5 }, [], 'en').source).toBe('legal dualism');
  });
  test('negatywny: brak wskaźnika i brak spektrum → null (bez gradientu, bez błędu)', () => {
    expect(Why.computeCivIntensity('latin', { dual: -1 }, [], 'pl')).toBeNull();
    expect(Why.computeCivIntensity('latin', undefined, undefined, 'pl')).toBeNull();
  });
  test('negatywny: nieznany klucz cywilizacji bez spektrum → null', () => {
    expect(Why.computeCivIntensity('atlantis', { dual: 0.9 }, [], 'pl')).toBeNull();
  });
});

test.describe('intensityBackground / intensityScaleBackground — gradient', () => {
  test('gradient jest płynny (wiele przystanków) i kończy się przy wyniku', () => {
    const intensity = Why.computeCivIntensity('latin', { dual: 0.7 }, [], 'pl');
    const css = Why.intensityBackground('#6366f1', intensity);
    expect(css.startsWith('linear-gradient(90deg')).toBeTruthy();
    expect(css).toContain(' 66%'); // wynik − 4
    expect(css).toContain(' 82%'); // wynik + 12 (wygaszenie)
    expect(css).toContain('rgba(99, 102, 241, 0.82)'); // pełny kolor tieru „silne”
  });
  test('słabe natężenie jest nadal widoczne (alfa ≥ 0.35)', () => {
    const low = Why.computeCivIntensity('jewish', { sacral: 0.2 }, [], 'pl');
    expect(low.tier.key).toBe('low');
    expect(low.tier.fill).toBeGreaterThanOrEqual(0.35);
    expect(Why.intensityBackground('#a855f7', low)).toContain('rgba(168, 85, 247, 0.38)');
  });
  test('wynik 100: wygaszenie nie wychodzi poza 100%', () => {
    const css = Why.intensityBackground('#6366f1', { score: 100, tier: Why.intensityTier(100) });
    expect(css).not.toMatch(/11\d%/);
  });
  test('negatywny: brak natężenia → jednolite tło (nie gradient)', () => {
    expect(Why.intensityBackground('#6366f1', null)).toBe('rgba(99, 102, 241, 0.16)');
  });
  test('skala legendy zawiera progi 44/45 i 69/70', () => {
    const css = Why.intensityScaleBackground('#6366f1');
    for (const stop of [' 44%', ' 45%', ' 69%', ' 70%', ' 100%']) expect(css).toContain(stop);
  });
});

test.describe('evidencePlan — które indeksy uzasadniają sekcję', () => {
  test('łacińska: dualizm prawny jest pierwszym (przewodnim) indeksem', () => {
    const plan = Why.evidencePlan('civ', 'latin');
    expect(plan[0]).toEqual({ scoreKey: 'legal_dualism_scores', direction: 'high' });
    expect(plan).toContainEqual({ scoreKey: 'sacrality_scores', direction: 'low' });
  });
  test('wariant sakralny: sakralność wysoka', () => {
    expect(Why.evidencePlan('civ', 'jewish')[0]).toEqual({ scoreKey: 'sacrality_scores', direction: 'high' });
  });
  test('prawo: monizm publiczny → niski dualizm wspiera wynik', () => {
    expect(Why.evidencePlan('legal', 'monism_public')[0]).toEqual({ scoreKey: 'legal_dualism_scores', direction: 'low' });
  });
  for (const sec of ['civ', 'legal', 'rel', 'goal', 'fam']) {
    test(`sekcja ${sec}: każdy indeks w planie ma etykietę INDEX`, () => {
      const plan = Why.evidencePlan(sec, 'x');
      expect(plan.length).toBeGreaterThan(0);
      for (const p of plan) expect(Why.INDEX_LABELS[p.scoreKey]?.index).toMatch(/_INDEX$/);
    });
  }
  test('negatywny: nieznana sekcja → pusty plan', () => {
    expect(Why.evidencePlan('nope', 'x')).toEqual([]);
  });
});

test.describe('collectEvidence + pickEvidence — odnośniki do pytań', () => {
  const raw = {
    legal_dualism_scores: {
      PRIVATE_RIGHTS_SPHERE: { score: 0.8, explanation: 'Konstytucja chroni prawa prywatne.' },
      FAMILY_AUTONOMY: { score: 0.7, explanation: 'Rodzina autonomiczna.' },
      PROPERTY_PROTECTION: { score: 0.1, explanation: 'Konfiskaty.' },
      UNKNOWN_KEY: { score: -1, explanation: 'brak danych' }
    },
    sacrality_scores: { RELIGIOUS_LAW_SUPREMACY: { score: 0.0, explanation: 'Państwo świeckie.' } }
  };
  const plan = Why.evidencePlan('civ', 'latin');

  test('numer pytania = pozycja pytania w indeksie (1-based) + treść pytania', () => {
    const ev = Why.collectEvidence(raw, META, plan, 'pl');
    const prs = ev.find((e: any) => e.key === 'PRIVATE_RIGHTS_SPHERE');
    expect(prs).toMatchObject({ index: 'LEGAL_DUALISM_INDEX', number: 1, question: META.legal_dualism_scores.PRIVATE_RIGHTS_SPHERE.question, score: 0.8 });
    expect(ev.find((e: any) => e.key === 'PROPERTY_PROTECTION').number).toBe(3);
  });
  test('negatywny: pytania bez danych (-1) nie są dowodem', () => {
    const ev = Why.collectEvidence(raw, META, plan, 'pl');
    expect(ev.find((e: any) => e.key === 'UNKNOWN_KEY')).toBeUndefined();
  });
  test('kierunek „low”: niska sakralność wspiera wynik łaciński', () => {
    const ev = Why.collectEvidence(raw, META, plan, 'pl');
    expect(ev.find((e: any) => e.key === 'RELIGIOUS_LAW_SUPREMACY').support).toBe(1);
  });
  test('pierwszy dowód pochodzi z indeksu przewodniego (round-robin po indeksach)', () => {
    const { support } = Why.pickEvidence(Why.collectEvidence(raw, META, plan, 'pl'));
    expect(support[0].index).toBe('LEGAL_DUALISM_INDEX');
    expect(support[0].key).toBe('PRIVATE_RIGHTS_SPHERE');
    expect(support[1].index).toBe('SACRALITY_INDEX');
    expect(support).toHaveLength(3);
  });
  test('kontr-dowód: pytanie najmocniej przeciw wynikowi', () => {
    const { counter } = Why.pickEvidence(Why.collectEvidence(raw, META, plan, 'pl'));
    expect(counter).toHaveLength(1);
    expect(counter[0].key).toBe('PROPERTY_PROTECTION');
  });
  test('pytanie spoza słownika: nazwa z klucza, brak numeru', () => {
    const ev = Why.collectEvidence({ legal_dualism_scores: { NEW_Q: { score: 0.9 } } }, META, plan, 'pl');
    expect(ev[0]).toMatchObject({ name: 'NEW Q', number: null });
  });
  test('negatywny: brak surowych ocen → brak dowodów', () => {
    expect(Why.collectEvidence(undefined, META, plan, 'pl')).toEqual([]);
    expect(Why.pickEvidence([])).toEqual({ support: [], counter: [] });
  });
  test('remis ocen → niższy numer pytania pierwszy (kolejność jak w indeksie)', () => {
    const tie = { legal_dualism_scores: { PROPERTY_PROTECTION: { score: 0.8 }, PRIVATE_RIGHTS_SPHERE: { score: 0.8 } } };
    const { support } = Why.pickEvidence(Why.collectEvidence(tie, META, plan, 'pl'));
    expect(support.map((e: any) => e.number)).toEqual([1, 3]);
  });
  test('bug: ocena neutralna 0.5 nie jest pokazywana jako dowód ani kontr-dowód', () => {
    const neutral = { legal_dualism_scores: { PRIVATE_RIGHTS_SPHERE: { score: 0.5 } } };
    expect(Why.pickEvidence(Why.collectEvidence(neutral, META, plan, 'pl'))).toEqual({ support: [], counter: [] });
  });
  test('limit dowodów jest respektowany', () => {
    const { support } = Why.pickEvidence(Why.collectEvidence(raw, META, plan, 'pl'), { supportLimit: 1 });
    expect(support).toHaveLength(1);
  });
});

test.describe('sectionRule — reguła z wartościami', () => {
  test('cywilizacja ze starymi bramkami (wynik sprzed 2.0): krok z wartością i decyzją', () => {
    const lines = Why.sectionRule('civ', 'latin', { mantisGates: polska.mantis_gates, primaryCivilization: 'Łacińska' }, 'pl');
    expect(lines[0]).toMatch(/^Bramka 1: .* \(7%\) → /);
    expect(lines.at(-1)).toBe('Wynik silnika: Łacińska');
  });
  test('2.0: kroki klucza Konecznego z odpowiedzią, pochodzeniem i źródłem', () => {
    const gates = [{ gate: 1, name: 'Krok 1: Czy religia obejmuje całe prawo?', fact: 'religion_governs_all_law', answer: 'nie', origin: 'text', source: 'O wielości cywilizacji, s. 234', decision: 'cywilizacja niesakralna' }];
    const lines = Why.sectionRule('civ', 'latin', { mantisGates: gates }, 'pl');
    expect(lines[0]).toBe('Krok 1: Czy religia obejmuje całe prawo? = nie [z tekstu; O wielości cywilizacji, s. 234] → cywilizacja niesakralna');
  });
  test('cywilizacja bez bramek: progi 45% i 48%', () => {
    const lines = Why.sectionRule('civ', 'latin', { sacral: 0.07, dual: 0.7 }, 'pl');
    expect(lines).toEqual(['Sakralność 7% < 45% → ścieżka świecka', 'Dualizm prawny 70% ≥ 48% → łacińska']);
  });
  test('cywilizacja bez bramek: niski personalizm → turańska', () => {
    const lines = Why.sectionRule('civ', 'turanian', { sacral: 0.1, dual: 0.2, pers: 0.1 }, 'pl');
    expect(lines.at(-1)).toBe('Personalizm 10% < 25% → turańska');
  });
  test('sakralność ≥ 45% → ścieżka sakralna (bez linii o dualizmie)', () => {
    const lines = Why.sectionRule('civ', 'sacral', { sacral: 0.6, dual: 0.9 }, 'pl');
    expect(lines).toEqual(['Sakralność 60% ≥ 45% → ścieżka sakralna']);
  });
  test('2.0 prawo: wiersz mierzony pytaniami o fakty; dualizm tylko pomocniczo', () => {
    const lines = Why.sectionRule('legal', 'monism_public', { dual: 0.33, civLabel: 'Bizantyńska' }, 'pl');
    expect(lines[0]).toContain('Wiersz mierzony pytaniami o fakty');
    expect(lines).toContain('Pomocniczo: dualizm prawny 33%');
  });
  test('2.0 rodzina/religia/cele: osobny pomiar, NIE reguła przypisania z sekcji 1', () => {
    for (const key of ['fam', 'rel', 'goal']) {
      const lines = Why.sectionRule(key, 'x', { civLabel: 'Łacińska', sacral: 0.1 }, 'pl').join(' ');
      expect(lines).toContain('Wiersz mierzony osobnym pytaniem o fakt');
      expect(lines).not.toContain('reguła przypisania');
    }
  });
  test('EN: reguły po angielsku', () => {
    expect(Why.sectionRule('civ', 'latin', { sacral: 0.07, dual: 0.7 }, 'en')[1]).toBe('Legal dualism 70% ≥ 48% → Latin');
  });
  test('negatywny: brak danych → „brak danych” zamiast NaN', () => {
    const lines = Why.sectionRule('civ', 'byzantine', { sacral: -1, dual: -1, pers: -1 }, 'pl');
    expect(lines.join(' ')).not.toContain('NaN');
    expect(lines[0]).toBe('Sakralność: brak danych');
    expect(lines[1]).toContain('brak danych');
  });
});

test.describe('buildWhy + renderWhyHtml', () => {
  const baseInput = {
    sectionKey: 'civ', activeKey: 'latin', activeLabel: 'Łacińska', color: '#6366f1',
    rawRatings: polska.raw_ratings, metaByScoreKey: META,
    ctx: { mantisGates: polska.mantis_gates, primaryCivilization: 'Łacińska' },
    intensity: Why.computeCivIntensity('latin', { dual: 0.704 }, [], 'pl'), lang: 'pl'
  };

  test('na danych Polski: odnośnik LEGAL_DUALISM_INDEX · pyt. 1 z treścią pytania', () => {
    const html = Why.renderWhyHtml(Why.buildWhy(baseInput));
    expect(html).toContain('LEGAL_DUALISM_INDEX · pyt. 1');
    expect(html).toContain('Czy państwo uznaje niezależną od siebie sferę praw prywatnych jednostki?');
    expect(html).toContain('Dlaczego taki wynik');
    expect(html).toContain('silne · 70 pkt');
  });
  test('natężenie pokazywane tylko w sekcji cywilizacji', () => {
    expect(Why.buildWhy({ ...baseInput, sectionKey: 'legal', activeKey: 'dualism' }).intensity).toBeNull();
  });
  test('negatywny: brak ocen pytań → komunikat zamiast pustej listy', () => {
    const html = Why.renderWhyHtml(Why.buildWhy({ ...baseInput, rawRatings: {} }));
    expect(html).toContain('Brak ocen pytań dla tej sekcji');
    expect(html).not.toContain('why-evidence');
  });
  test('negatywny (XSS): treść z modelu jest escapowana', () => {
    const html = Why.renderWhyHtml(Why.buildWhy({
      ...baseInput,
      activeLabel: '<img src=x onerror=alert(1)>',
      rawRatings: { legal_dualism_scores: { PRIVATE_RIGHTS_SPHERE: { score: 0.9, explanation: '<script>alert(1)</script>' } } }
    }));
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;');
  });
  test('negatywny: renderWhyHtml(null) → pusty string', () => {
    expect(Why.renderWhyHtml(null)).toBe('');
  });
  test('EN: nagłówki po angielsku, odnośnik „Q 1”', () => {
    const html = Why.renderWhyHtml(Why.buildWhy({ ...baseInput, lang: 'en' }));
    expect(html).toContain('Why this result');
    expect(html).toContain('LEGAL_DUALISM_INDEX · Q 1');
  });
  test('długie uzasadnienia są skracane', () => {
    expect(Why.truncate('a '.repeat(200), 20).length).toBeLessThanOrEqual(20);
    expect(Why.truncate('krótki', 20)).toBe('krótki');
  });
});
