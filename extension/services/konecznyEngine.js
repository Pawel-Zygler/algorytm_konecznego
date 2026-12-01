/**
 * Silnik Algorytmu Konecznego 2.0 (wtyczka, tryb bez backendu). Lustro `backend/analyzer.py`.
 * Liczy wyniki indeksów (z odwróceniem wskaźników o przeciwnym kierunku), generalia, Quincunx,
 * a klasyfikację wykonuje model z `konecznyModel.js` (klucz Konecznego, O wielości cywilizacji, s. 234).
 */
import './konecznyModel.js';

const M = globalThis.KonecznyModel;

function extractScore(valInfo) {
  if (typeof valInfo === 'number' && !Number.isNaN(valInfo)) {
    return valInfo;
  }
  if (valInfo && typeof valInfo === 'object' && typeof valInfo.score === 'number') {
    return valInfo.score;
  }
  return -1.0;
}

function calcAvg(llmData, categoryKey) {
  const categoryData = llmData?.[categoryKey];
  if (!categoryData || typeof categoryData !== 'object') {
    return -1.0;
  }
  const validVals = [];
  for (const valInfo of Object.values(categoryData)) {
    const val = extractScore(valInfo);
    if (val >= 0) {
      validVals.push(val);
    }
  }
  if (validVals.length === 0) return -1.0;
  return validVals.reduce((sum, v) => sum + v, 0) / validVals.length;
}

function extractAvgFromSources(sources) {
  const vals = [];
  for (const src of sources) {
    if (!src || typeof src !== 'object') continue;
    for (const v of Object.values(src)) {
      const s = extractScore(v);
      if (s >= 0) vals.push(s);
    }
  }
  if (vals.length === 0) return -1.0;
  return vals.reduce((sum, v) => sum + v, 0) / vals.length;
}

function pickKeys(obj, keys) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const k of keys) {
    if (k in obj) out[k] = obj[k];
  }
  return out;
}

function roundTo(val, decimals) {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

/**
 * Calculates all Koneczny indices, Step 2 Spirit Supremacy, Step 3 Generalia,
 * Step 4 Chyżość Historyczna, and Step 5 Quincunx Coherence Score.
 * @param {object} llmData Raw score dictionaries returned by Gemini prompts
 * @returns {object} Computed scores and diagnoses matching backend/analyzer.py
 */
export function calculateKonecznyMetrics(llmData) {
  // Wskaźniki opisujące zjawisko przeciwne (np. polygamy_exists) są odwracane przed uśrednieniem.
  const data = M.applyPolarity(llmData || {});

  const result = {
    sacrality_score: calcAvg(data, 'sacrality_scores'),
    legal_dualism_score: calcAvg(data, 'legal_dualism_scores'),
    law_source_pluralism_score: calcAvg(data, 'law_source_pluralism_scores'),
    aposteriori_apriori_score: calcAvg(data, 'aposteriori_apriori_scores'),
    organism_mechanism_score: calcAvg(data, 'organism_mechanism_scores'),
    personalism_score: calcAvg(data, 'personalism_scores'),
    family_law_autonomy_score: calcAvg(data, 'family_law_autonomy_scores'),
    church_independence_score: calcAvg(data, 'church_independence_scores'),
    property_rights_stability_score: calcAvg(data, 'property_rights_stability_scores'),
    inheritance_continuity_score: calcAvg(data, 'inheritance_continuity_scores'),
    morality_supremacy_score: calcAvg(data, 'morality_supremacy_scores'),
    public_morality_totality_score: calcAvg(data, 'public_morality_totality_scores'),
    administrative_responsibility_score: calcAvg(data, 'administrative_responsibility_scores'),
    duty_source_personalistic_score: calcAvg(data, 'duty_source_scores'),
    motivation_altruism_score: calcAvg(data, 'motivation_scores'),
    justice_equity_score: calcAvg(data, 'justice_nature_scores'),
    conscience_autonomous_score: calcAvg(data, 'conscience_status_scores'),
    time_mastery_history_score: calcAvg(data, 'time_mastery_scores'),
    work_ethos_sanctification_score: calcAvg(data, 'work_ethos_scores'),
  };

  // Step 2: Global Spirit Supremacy Score from 12 indices
  const spiritScores = [
    result.legal_dualism_score,
    result.law_source_pluralism_score,
    result.aposteriori_apriori_score,
    result.organism_mechanism_score,
    result.personalism_score,
    result.family_law_autonomy_score,
    result.church_independence_score,
    result.property_rights_stability_score,
    result.inheritance_continuity_score,
    result.morality_supremacy_score,
    result.public_morality_totality_score,
    result.administrative_responsibility_score,
  ];
  const validSpirit = spiritScores.filter((s) => s >= 0);
  result.spirit_supremacy_score = validSpirit.length > 0
    ? roundTo(validSpirit.reduce((a, b) => a + b, 0) / validSpirit.length, 2)
    : -1.0;

  // Step 3: Generalia — dwa szeregi pojęć naczelnych (O ład w historii, s. 17–19).
  // Odsetek z dostępnych pojęć (skala 0–7 dla zgodności), wymagane minimum danych.
  const generaliaData = data.generalia_scores || {};
  const genVals = Object.values(generaliaData).map(extractScore).filter((v) => v >= 0);
  const gen = M.generalia(genVals);
  result.generalia_concepts_used = gen.used;
  if (gen.used === 0) {
    result.ethical_coherence_score = -1.0;
    result.generalia_diagnosis = 'Brak danych generaliów';
    result.mixture_alert = false;
  } else {
    result.ethical_coherence_score = roundTo(gen.ratio * 7, 1);
    if (gen.series === 'personalist') {
      result.generalia_diagnosis = 'Dominacja Szeregu Personalistycznego (Cywilizacja Łacińska)';
      result.mixture_alert = false;
    } else if (gen.series === 'collectivist') {
      result.generalia_diagnosis = 'Dominacja Szeregu Gromadnościowego (cywilizacje niełacińskie w modelu Konecznego)';
      result.mixture_alert = false;
    } else if (gen.series === 'both') {
      result.generalia_diagnosis = 'Niespójność norm etycznych (wg Konecznego: mieszanka cywilizacyjna)';
      result.mixture_alert = true;
    } else {
      result.generalia_diagnosis = `Za mało danych generaliów (${gen.used}/7 pojęć, wymagane 4)`;
      result.mixture_alert = false;
    }
  }

  // Step 4: Stosunek do czasu. Wynik = średnia indeksu (bez wag bez źródła).
  // Stopień sekwencji czasomiernictwo → kalendarz → era → historyzm (O wielości, s. 214–218, 236)
  // ustala klasyfikator z pytania faktowego time_stage.
  const tmScore = result.time_mastery_history_score;
  result.time_mastery_efficiency_score = tmScore >= 0 ? roundTo(tmScore, 2) : -1.0;
  if (tmScore >= 0.65) {
    result.time_mastery_efficiency_diagnosis = 'Wysoki wskaźnik historyzmu (dorobek pokoleń wykorzystywany świadomie)';
  } else if (tmScore >= 0.35) {
    result.time_mastery_efficiency_diagnosis = 'Umiarkowany wskaźnik historyzmu';
  } else if (tmScore >= 0) {
    result.time_mastery_efficiency_diagnosis = 'Niski wskaźnik historyzmu';
  } else {
    result.time_mastery_efficiency_diagnosis = 'Brak danych dla Kroku 4';
  }

  // Step 5: QUINCUNX_COHERENCE_INDEX
  const qData = data.quincunx_scores || {};
  const healthData = data.health_scores || {};
  const truthData = data.truth_science_scores || {};
  const beautyData = data.beauty_art_scores || {};

  // I. DOBRO (Moralność)
  const dScore = extractAvgFromSources([
    pickKeys(qData, ['ethics_totality_public_private', 'good_above_law_force', 'personal_moral_accountability']),
    data.morality_supremacy_scores,
    data.public_morality_totality_scores,
    data.conscience_status_scores,
    data.duty_source_scores,
  ]);

  // II. PRAWDA (Nauka)
  const pScore = extractAvgFromSources([
    truthData,
    pickKeys(qData, ['natural_truth_pure_science', 'academic_educational_freedom']),
    data.aposteriori_apriori_scores,
    data.law_source_pluralism_scores,
  ]);

  // III. ZDROWIE (Higiena)
  const zScore = extractAvgFromSources([
    healthData,
    pickKeys(qData, ['public_scientific_health_duty', 'res_sacra_miser_ethics']),
  ]);

  // IV. DOBROBYT (Gospodarka)
  const dbScore = extractAvgFromSources([
    data.work_ethos_scores,
    data.property_rights_stability_scores,
    data.inheritance_continuity_scores,
    data.family_law_autonomy_scores,
    pickKeys(qData, ['individual_hereditary_property', 'honest_prosperity_duty']),
  ]);

  // V. PIĘKNO (Sztuka)
  const piScore = extractAvgFromSources([
    beautyData,
    pickKeys(qData, ['beauty_allegory_of_good', 'full_artistic_freedom']),
  ]);

  const q = M.quincunx({ good: dScore, truth: pScore, health: zScore, prosperity: dbScore, beauty: piScore });
  if (q.categories_used > 0) {
    result.quincunx_coherence_score = q.score;
    result.quincunx_categories = {
      good: roundTo(dScore, 2),
      truth: roundTo(pScore, 2),
      health: roundTo(zScore, 2),
      prosperity: roundTo(dbScore, 2),
      beauty: roundTo(piScore, 2),
    };
    result.quincunx_contradictions = q.contradictions;
    result.quincunx_categories_used = q.categories_used;
    const n = q.categories_used;
    const sphereNote = n < 5 ? ` (ocena z ${n}/5 sfer)` : '';
    if (!q.enough) {
      result.quincunx_diagnosis = `Za mało sfer do diagnozy (${n}/5, wymagane 4)`;
    } else if (q.contradictions.length > 0) {
      result.quincunx_diagnosis = `Niewspółmierność sfer: sprzeczność w sferze ${q.contradictions.map((c) => QUINCUNX_SPHERE_PL[c] || c).join(', ')} (wg Konecznego: mieszanka metod)${sphereNote}`;
    } else if (q.hegemony_penalty < 0.90) {
      result.quincunx_diagnosis = `Przewaga innych sfer nad Etyką (wg Konecznego: zwichnięcie Pięciomianu)${sphereNote}`;
    } else if (q.score >= 0.65) {
      result.quincunx_diagnosis = n === 5
        ? 'Współmierność 5/5 sfer Pięciomianu pod przodownictwem Etyki (model łaciński)'
        : `Współmierność sfer pod przodownictwem Etyki${sphereNote}`;
    } else {
      result.quincunx_diagnosis = `Umiarkowana Współmierność Bytu${sphereNote}`;
    }
  } else {
    result.quincunx_coherence_score = -1.0;
    result.quincunx_diagnosis = 'Brak danych dla Kroku 5 w tekście';
  }

  return result;
}

export const SACRAL_MARGIN = M.SACRAL_MARGIN;
export const SACRAL_THRESHOLD = M.SACRAL_THRESHOLD;

/** Odwraca wskaźniki o przeciwnym kierunku (do zapisania w raw_ratings). */
export function normalizeLlmData(llmData) {
  return M.applyPolarity(llmData || {});
}

/**
 * Wariant sakralny z indeksów: 'communal' | 'caste' | 'none' | 'undetermined'.
 * Używany tylko, gdy model nie odpowiedział na pytanie faktowe sacral_variant.
 */
export function classifySacralSubtype(sac, conscience, pers) {
  return M.sacralVariantFromScores(sac, conscience, pers);
}

const DIAGNOSES = {
  latin: 'Supremacja sił duchowych, emancypacja rodziny, odrębne prawo publiczne podporządkowane etyce (O wielości, s. 234, 237)',
  byzantine: 'Odrębne prawo publiczne nadrzędne wobec etyki, supremacja sił fizycznych (O wielości, s. 234, 237)',
  turanian: 'Życie publiczne na prawie prywatnym wodza, ustrój obozowy (O wielości, s. 234, 237)',
  arab: 'Życie publiczne na prawie prywatnym, ustrój społeczny, poligamia (O wielości, s. 234, 237)',
  chinese: 'Życie publiczne na prawie prywatnym (rodowym), ustrój społeczny, połowiczna poligamia (O wielości, s. 234, 237)',
  jewish: 'Religia stanowi całość prawa; wariant wspólnotowo-rodowy (O wielości, s. 208, 234)',
  brahmin: 'Religia stanowi całość prawa; wariant kastowy (O wielości, s. 208, 234, 237)',
  sacral: 'Religia stanowi całość prawa; wariant nierozstrzygnięty (brak danych albo wynik blisko progu)',
  mixed: 'Odpowiedzi należą do różnych gałęzi klucza Konecznego (wg Konecznego: mieszanka)',
  undetermined: 'Za mało danych w tekście, by przejść przez klucz klasyfikacji (O wielości, s. 234)',
};

/**
 * Klasyfikacja 2.0 według klucza Konecznego (O wielości cywilizacji, s. 234), dla wszystkich trybów.
 * Dodaje: civ_key, primary_civilization, civilization_diagnosis, classification (status, ścieżka, uwagi),
 * koneczny_facts_resolved, civ_similarity, development_stage, dashboard_rows, time_stage
 * oraz mantis_gates (ścieżka w formacie zgodnym z wersją 1.x).
 */
const QUINCUNX_SPHERE_PL = { good: 'Dobro', truth: 'Prawda', health: 'Zdrowie', prosperity: 'Dobrobyt', beauty: 'Piękno' };

export function applyKonecznyClassifier(text, metrics, llmFacts) {
  const result = { ...metrics };
  const facts = M.resolveFacts(llmFacts || metrics.koneczny_facts, result, result.raw_ratings);
  const cls = M.classify(facts);
  result.civ_key = cls.key;
  result.primary_civilization = cls.label_pl;
  result.civilization_diagnosis = DIAGNOSES[cls.key] || '';
  result.classification = { status: cls.status, path: cls.path, notes: cls.notes, model_version: M.MODEL.version };
  result.koneczny_facts_resolved = facts;
  result.civ_similarity = M.similarity(facts);
  result.development_stage = M.developmentStage(facts);
  result.dashboard_rows = M.dashboardRows(facts);
  result.time_stage = M.timeStage(facts).stage;
  result.mantis_gates = cls.path.map((p) => ({
    gate: p.step,
    name: `Krok ${p.step}: ${p.question_pl}`,
    fact: p.fact,
    answer: p.answer,
    answer_label: M.answerLabel(p.answer, 'pl'),
    origin: facts[p.fact] ? facts[p.fact].origin : 'none',
    source: p.source,
    decision: p.decision_pl,
  }));
  return result;
}

/** Zgodność wsteczna: dawna nazwa (Mantis). Klasyfikuje według klucza 2.0. */
export function applyMantisGates(text, metrics, llmFacts) {
  return { ...applyKonecznyClassifier(text, metrics, llmFacts), mode: 'jmantis' };
}
