/*
 * Algorytm Konecznego 2.0 — model metody (klasyfikator, podobieństwo, kroki rozwoju, wiersze dashboardu).
 *
 * Jedno źródło reguł: shared/koneczny_model.json (osadzone niżej przez scripts/sync_koneczny_model.py).
 * Backend (backend/koneczny_model.py) czyta ten sam JSON i realizuje te same reguły; wspólne przypadki
 * testowe są w tests/fixtures/koneczny_model_cases.json.
 *
 * Czysty moduł bez zależności. Działa jako:
 *  - content script wtyczki (manifest.json, przed content.js) → globalThis.KonecznyModel
 *  - import z efektem ubocznym w service workerze (background.js / konecznyEngine.js)
 *  - moduł Node (testy jednostkowe Playwright) → module.exports
 *
 * Źródła reguł:
 *  - klucz klasyfikacji: F. Koneczny, O wielości cywilizacji (Kraków 1935), s. 234
 *  - „tylko dwie … na pewno sakralne”: tamże, s. 208
 *  - profile cywilizacji: tamże, s. 234–237
 *  - kolejność rozwojowa: O ład w historii (Londyn 1977), s. 14–16
 */
(function (root) {
  'use strict';

  /* MODEL-DATA:BEGIN */
  const MODEL = {
    "version": "2.0.0",
    "about": "Jedno źródło reguł Algorytmu Konecznego 2.0: pytania faktowe, klucz klasyfikacji (O wielości cywilizacji, Kraków 1935, s. 234), profile cywilizacji (s. 234–237), kroki rozwoju (O ład w historii, Londyn 1977, s. 14–16) i kierunek wskaźników. Wtyczka (extension/services/konecznyModel.js) i backend (backend/koneczny_model.py) czytają te same dane. Po zmianie uruchom: python3 scripts/sync_koneczny_model.py",
    "thresholds": {
      "sacral": 0.45,
      "margin": 0.02,
      "scale_mid": 0.5,
      "min_similarity_facts": 3,
      "min_quincunx_categories": 4,
      "min_generalia_concepts": 4
    },
    "answer_values": {
      "yes": 1.0,
      "partly": 0.5,
      "no": 0.0
    },
    "facts": [
      {
        "id": "religion_governs_all_law",
        "axis": "sacral",
        "pl": "Czy religia (prawo religijne) stanowi całość prawa prywatnego i publicznego oraz obyczaju, tak że poza nią nie ma osobnego prawa świeckiego?",
        "en": "Does religion (religious law) make up the whole of private and public law and custom, leaving no separate secular law?",
        "answers": [
          "yes",
          "partly",
          "no",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 208, 234; O ład w historii, s. 25–28"
      },
      {
        "id": "sacral_variant",
        "axis": "sacral",
        "pl": "Jeśli prawo jest religijne: czy jest związane z przynależnością do wspólnoty rodowo-religijnej, czy z podziałem na kasty?",
        "en": "If law is religious: is it tied to membership of a lineage-religious community, or to a caste order?",
        "answers": [
          "communal",
          "caste",
          "none",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 208, 237; O ład w historii, s. 25–28"
      },
      {
        "id": "forces_supremacy",
        "axis": "forces",
        "pl": "Czy w życiu publicznym pierwszeństwo mają siły duchowe (etyka, sumienie, niezależny Kościół, nauka) przed siłami fizycznymi (siła, władza, pieniądz)?",
        "en": "In public life, do spiritual forces (ethics, conscience, an independent Church, science) take precedence over physical forces (force, power, money)?",
        "answers": [
          "spiritual",
          "mixed",
          "physical",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 224–228, 234; Prawa dziejowe, rozdz. IV, s. 72"
      },
      {
        "id": "family_emancipation",
        "axis": "trojprawo.family",
        "pl": "Czy rodzina jest wyemancypowana spod władzy rodu (samodzielna, z własnym majątkiem, syn usamodzielnia się za życia ojca)?",
        "en": "Is the family emancipated from the clan (independent, with its own property, the son becoming independent during the father's life)?",
        "answers": [
          "yes",
          "partly",
          "no",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 78, 237; O ład w historii, s. 14–16"
      },
      {
        "id": "marriage_form",
        "axis": "trojprawo.family",
        "pl": "Jaka forma małżeństwa jest uznana przez prawo i obyczaj: monogamia, połowiczna poligamia (np. żona główna i nałożnice), czy poligamia?",
        "en": "Which form of marriage do law and custom recognise: monogamy, half-polygamy (e.g. a principal wife and concubines), or polygamy?",
        "answers": [
          "monogamy",
          "half_polygamy",
          "polygamy",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 78, 234, 237"
      },
      {
        "id": "public_law_separate",
        "axis": "law.public_private",
        "pl": "Czy istnieje odrębne prawo publiczne, niewywodzone z prawa prywatnego (rodowego albo władcy traktującego państwo jak swoją własność)?",
        "en": "Is there a separate public law, not derived from private law (clan law, or a ruler treating the state as property)?",
        "answers": [
          "yes",
          "partly",
          "no",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 219–223, 234, 237"
      },
      {
        "id": "public_law_under_ethics",
        "axis": "ethics.public",
        "pl": "Czy władza publiczna podlega tej samej etyce co życie prywatne (jedno sumienie, brak racji stanu ponad etyką)?",
        "en": "Is public authority bound by the same ethics as private life (one conscience, no reason of state above ethics)?",
        "answers": [
          "yes",
          "partly",
          "no",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 224–228, 237; O ład w historii, s. 33–40"
      },
      {
        "id": "camp_order",
        "axis": "law.public_private",
        "pl": "Czy zrzeszenie jest zorganizowane jak obóz (władza wodza nad wszystkim, prawo jako rozkaz), czy jako społeczeństwo z samorządnymi grupami?",
        "en": "Is the association organised as a camp (the leader's power over everything, law as command), or as a society with self-governing groups?",
        "answers": [
          "camp",
          "social",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 234, 237"
      },
      {
        "id": "society_strata",
        "axis": "development",
        "pl": "Czy istnieje społeczeństwo zróżnicowane na warstwy lub stany z własnym samorządem, odrębne od państwa i od rodu?",
        "en": "Is there a society differentiated into strata or estates with self-government, distinct from the state and from the clan?",
        "answers": [
          "yes",
          "partly",
          "no",
          "no_data"
        ],
        "source": "O ład w historii, s. 14–16; O wielości cywilizacji, s. 237"
      },
      {
        "id": "nation",
        "axis": "development",
        "pl": "Czy zrzeszenie ma ojczyznę i język ojczysty i rozumie się jako wspólnota narodowa wyrosła z historii (a nie z rozkazu władzy)?",
        "en": "Does the association have a homeland and a native language, and see itself as a national community grown from history (not from a ruler's command)?",
        "answers": [
          "yes",
          "partly",
          "no",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 229–233, 237"
      },
      {
        "id": "religion_type",
        "axis": "religion",
        "pl": "Jaki jest typ religii w opisanym porządku: uniwersalna (etyczna, dla wszystkich), plemienna lub narodowa, kastowa, państwowa (podporządkowana władzy), czy porządek jest areligijny?",
        "en": "What type of religion does the described order have: universal (ethical, for everyone), tribal or national, caste-based, state-controlled, or is the order areligious?",
        "answers": [
          "universal",
          "tribal",
          "caste",
          "state",
          "areligious",
          "no_data"
        ],
        "source": "Do metodologji nauki o cywilizacji (1925), ogniska krystalizacji; O ład w historii, s. 25–28"
      },
      {
        "id": "society_goal",
        "axis": "goal",
        "pl": "Jaki cel ma zrzeszenie: cele ponad walką o byt (osoba, naród), sama walka o byt (ustrój obozowy), sprawność machiny państwowej, formalizm religijny, czy trwanie rodu?",
        "en": "What is the association's aim: goals beyond survival (person, nation), survival alone (camp order), an efficient state machine, religious formalism, or the continuity of the clan?",
        "answers": [
          "beyond_existence",
          "existence_struggle",
          "state_machine",
          "religious_formalism",
          "clan_tradition",
          "no_data"
        ],
        "source": "Do metodologji nauki o cywilizacji (1925), ogniska krystalizacji; O wielości cywilizacji, s. 237"
      },
      {
        "id": "time_stage",
        "axis": "time",
        "pl": "Jaki najwyższy stopień stosunku do czasu widać w tekście: samo czasomiernictwo, kalendarz, cykle, era (liczenie lat od zdarzenia), czy historyzm (świadome korzystanie z dorobku przeszłości dla przyszłości)?",
        "en": "What is the highest relation to time shown: time measurement only, calendar, cycles, an era (years counted from an event), or historicism (consciously using the past for the future)?",
        "answers": [
          "time_measurement",
          "calendar",
          "cycles",
          "era",
          "historicism",
          "no_data"
        ],
        "source": "O wielości cywilizacji, s. 214–218, 236"
      }
    ],
    "ordinal": {
      "yes": [
        "no",
        "partly",
        "yes"
      ],
      "forces_supremacy": [
        "physical",
        "mixed",
        "spiritual"
      ],
      "marriage_form": [
        "polygamy",
        "half_polygamy",
        "monogamy"
      ],
      "time_stage": [
        "time_measurement",
        "calendar",
        "cycles",
        "era",
        "historicism"
      ]
    },
    "civilizations": {
      "latin": {
        "pl": "Łacińska",
        "en": "Latin",
        "sacral": false
      },
      "byzantine": {
        "pl": "Bizantyńska",
        "en": "Byzantine",
        "sacral": false
      },
      "turanian": {
        "pl": "Turańska",
        "en": "Turanian",
        "sacral": false
      },
      "arab": {
        "pl": "Arabska",
        "en": "Arab",
        "sacral": false
      },
      "chinese": {
        "pl": "Chińska",
        "en": "Chinese",
        "sacral": false
      },
      "jewish": {
        "pl": "Sakralna wspólnotowo-rodowa (wg Konecznego: żydowska)",
        "en": "Communal-lineage sacral (Koneczny: Jewish)",
        "sacral": true
      },
      "brahmin": {
        "pl": "Sakralna kastowa (wg Konecznego: bramińska)",
        "en": "Caste sacral (Koneczny: Brahmin)",
        "sacral": true
      },
      "sacral": {
        "pl": "Sakralna (wariant nierozstrzygnięty)",
        "en": "Sacral (variant undetermined)",
        "sacral": true
      },
      "undetermined": {
        "pl": "Nierozstrzygnięta (za mało danych)",
        "en": "Undetermined (not enough data)",
        "sacral": false
      },
      "mixed": {
        "pl": "Cechy kilku modeli (wg Konecznego: mieszanka)",
        "en": "Features of several models (Koneczny: mixture)",
        "sacral": false
      }
    },
    "profiles": {
      "latin": {
        "religion_governs_all_law": "no",
        "forces_supremacy": "spiritual",
        "family_emancipation": "yes",
        "marriage_form": "monogamy",
        "public_law_separate": "yes",
        "public_law_under_ethics": "yes",
        "camp_order": "social",
        "society_strata": "yes",
        "nation": "yes",
        "time_stage": "historicism"
      },
      "byzantine": {
        "religion_governs_all_law": "no",
        "forces_supremacy": "physical",
        "family_emancipation": "yes",
        "marriage_form": "monogamy",
        "public_law_separate": "yes",
        "public_law_under_ethics": "no",
        "camp_order": "social",
        "society_strata": "partly",
        "nation": "no",
        "time_stage": "era"
      },
      "turanian": {
        "religion_governs_all_law": "no",
        "forces_supremacy": "physical",
        "family_emancipation": "no",
        "marriage_form": "polygamy",
        "public_law_separate": "no",
        "public_law_under_ethics": "no",
        "camp_order": "camp",
        "society_strata": "no",
        "nation": "no",
        "time_stage": "cycles"
      },
      "arab": {
        "religion_governs_all_law": "partly",
        "forces_supremacy": "physical",
        "family_emancipation": "partly",
        "marriage_form": "polygamy",
        "public_law_separate": "no",
        "public_law_under_ethics": "partly",
        "camp_order": "social",
        "nation": "no",
        "time_stage": "era"
      },
      "chinese": {
        "religion_governs_all_law": "no",
        "forces_supremacy": "physical",
        "family_emancipation": "partly",
        "marriage_form": "half_polygamy",
        "public_law_separate": "no",
        "public_law_under_ethics": "no",
        "camp_order": "social",
        "society_strata": "partly",
        "nation": "no",
        "time_stage": "cycles"
      },
      "jewish": {
        "religion_governs_all_law": "yes",
        "sacral_variant": "communal"
      },
      "brahmin": {
        "religion_governs_all_law": "yes",
        "sacral_variant": "caste",
        "family_emancipation": "no",
        "marriage_form": "half_polygamy",
        "public_law_separate": "no",
        "public_law_under_ethics": "no",
        "society_strata": "partly",
        "nation": "no",
        "time_stage": "calendar"
      }
    },
    "profile_sources": {
      "latin": "O wielości cywilizacji, s. 234, 236, 237",
      "byzantine": "O wielości cywilizacji, s. 234, 236, 237",
      "turanian": "O wielości cywilizacji, s. 234, 236, 237",
      "arab": "O wielości cywilizacji, s. 194–196, 208 (półsakralna), 234, 236, 237",
      "chinese": "O wielości cywilizacji, s. 234, 236, 237",
      "jewish": "O wielości cywilizacji, s. 208, 234, 237 (Koneczny nazywa ją „zmienną” i nie opisuje jej w tabeli cech)",
      "brahmin": "O wielości cywilizacji, s. 208, 234, 236, 237"
    },
    "development_steps": [
      {
        "id": "clan",
        "fact": null,
        "pl": "Ustrój rodowy",
        "en": "Clan order",
        "source": "O wielości cywilizacji, s. 69–73; O ład w historii, s. 7"
      },
      {
        "id": "family_emancipation",
        "fact": "family_emancipation",
        "pl": "Emancypacja rodziny spod rodu",
        "en": "Family emancipated from the clan",
        "source": "O wielości cywilizacji, s. 78; O ład w historii, s. 14–16"
      },
      {
        "id": "public_law",
        "fact": "public_law_separate",
        "pl": "Odrębne prawo publiczne",
        "en": "Separate public law",
        "source": "O wielości cywilizacji, s. 219–223, 235"
      },
      {
        "id": "society",
        "fact": "society_strata",
        "pl": "Społeczeństwo (warstwy z samorządem)",
        "en": "Society (self-governing strata)",
        "source": "O ład w historii, s. 14–16"
      },
      {
        "id": "spiritual_forces",
        "fact": "forces_supremacy",
        "pl": "Emancypacja sił duchowych",
        "en": "Emancipation of spiritual forces",
        "source": "O wielości cywilizacji, s. 227–228, 235"
      },
      {
        "id": "nation",
        "fact": "nation",
        "pl": "Naród",
        "en": "Nation",
        "source": "O wielości cywilizacji, s. 229–233"
      }
    ],
    "negative_indicators": {
      "law_source_pluralism_scores": [
        "SINGLE_LAW_SOURCE",
        "SINGLE_IMMUTABLE_SOURCE",
        "STATE_ONLY_LAW_SOURCE",
        "SOCIALIST_DOCTRINE_COERCION",
        "WODZ_WILL_VS_MULTIPLE",
        "MEDITATION_VS_EXPERIENCE"
      ],
      "aposteriori_apriori_scores": [
        "STATE_AS_EDUCATOR",
        "SOCIAL_ENGINEERING_CULT",
        "MECHANICAL_SOCIETY_METHOD",
        "ENDLESS_UTOPIAN_PLANNING",
        "EXCESSIVE_LEGISLATION_APRIORI",
        "NORMS_IMMUTABLE_VS_EVOLVING"
      ],
      "organism_mechanism_scores": [
        "ENGINEERING_GOVERNMENT",
        "BUREAUCRACY_ELEPHANTIASIS",
        "APRIORISM_PLANNING",
        "COERCION_AS_MAIN_BOND"
      ],
      "personalism_scores": [
        "STATUS_BY_BIRTH_PRIVILEGE",
        "STATUS_BY_CASTE_MEMBERSHIP",
        "LEGAL_MONISM_PRESENCE",
        "UNIFORMITY_MECHANICISM_PRESENCE"
      ],
      "family_law_autonomy_scores": [
        "state_religion_interferes_home_life",
        "polygamy_exists",
        "state_regulates_private_life",
        "family_autonomy_disappears_to_state",
        "sacralization_of_life"
      ]
    },
    "fallback_from_scores": {
      "religion_governs_all_law": {
        "score": "sacrality_score",
        "threshold": "sacral"
      },
      "forces_supremacy": {
        "score": "spirit_supremacy_score",
        "threshold": "scale_mid",
        "high": "spiritual",
        "low": "physical"
      },
      "family_emancipation": {
        "score": "family_law_autonomy_score",
        "threshold": "scale_mid"
      },
      "public_law_separate": {
        "score": "legal_dualism_score",
        "threshold": "scale_mid"
      },
      "public_law_under_ethics": {
        "score": "public_morality_totality_score",
        "threshold": "scale_mid"
      }
    },
    "negative_indicators_note": "Wskaźniki opisujące zjawisko przeciwne do bieguna 1.0 indeksu. Model ocenia OBECNOŚĆ zjawiska (1.0 = występuje w pełni), silnik odwraca wynik (1 − x) przed uśrednieniem i zapisuje odwrócony wynik w raw_ratings (pole raw_score zachowuje odpowiedź modelu). Dla kluczy A_VS_B 1.0 oznacza przewagę A.",
    "answer_labels": {
      "yes": {
        "pl": "tak",
        "en": "yes"
      },
      "no": {
        "pl": "nie",
        "en": "no"
      },
      "partly": {
        "pl": "częściowo",
        "en": "partly"
      },
      "no_data": {
        "pl": "brak danych",
        "en": "no data"
      },
      "communal": {
        "pl": "wspólnotowy (prawo całej wspólnoty)",
        "en": "communal"
      },
      "caste": {
        "pl": "kastowy",
        "en": "caste"
      },
      "none": {
        "pl": "brak",
        "en": "none"
      },
      "mixed": {
        "pl": "mieszane",
        "en": "mixed"
      },
      "spiritual": {
        "pl": "duchowe",
        "en": "spiritual"
      },
      "physical": {
        "pl": "fizyczne",
        "en": "physical"
      },
      "monogamy": {
        "pl": "monogamia",
        "en": "monogamy"
      },
      "half_polygamy": {
        "pl": "półpoligamia",
        "en": "half-polygamy"
      },
      "polygamy": {
        "pl": "poligamia",
        "en": "polygamy"
      },
      "camp": {
        "pl": "obozowy",
        "en": "camp"
      },
      "social": {
        "pl": "społeczny",
        "en": "social"
      },
      "universal": {
        "pl": "uniwersalna",
        "en": "universal"
      },
      "tribal": {
        "pl": "plemienna",
        "en": "tribal"
      },
      "state": {
        "pl": "państwowa",
        "en": "state"
      },
      "areligious": {
        "pl": "bez religii",
        "en": "areligious"
      },
      "beyond_existence": {
        "pl": "cele ponad bytowe",
        "en": "goals beyond existence"
      },
      "existence_struggle": {
        "pl": "walka o byt",
        "en": "struggle for existence"
      },
      "state_machine": {
        "pl": "maszyna państwowa",
        "en": "state machine"
      },
      "religious_formalism": {
        "pl": "formalizm religijny",
        "en": "religious formalism"
      },
      "clan_tradition": {
        "pl": "tradycja rodu",
        "en": "clan tradition"
      },
      "time_measurement": {
        "pl": "czasomiernictwo",
        "en": "time measurement"
      },
      "calendar": {
        "pl": "kalendarz",
        "en": "calendar"
      },
      "cycles": {
        "pl": "cykle",
        "en": "cycles"
      },
      "era": {
        "pl": "era",
        "en": "era"
      },
      "historicism": {
        "pl": "historyzm",
        "en": "historicism"
      }
    }
  };
  /* MODEL-DATA:END */

  const T = MODEL.thresholds || {};
  const FACTS = MODEL.facts || [];
  const FACT_BY_ID = {};
  for (const f of FACTS) FACT_BY_ID[f.id] = f;

  const NO_DATA = 'no_data';
  const NEAR = 'near'; // wynik indeksu w obrębie marginesu progu → nierozstrzygnięty

  // ── Pomocnicze ────────────────────────────────────────────────────────────
  function num(v) {
    if (typeof v === 'number' && !Number.isNaN(v)) return v;
    if (v && typeof v === 'object' && typeof v.score === 'number' && !Number.isNaN(v.score)) return v.score;
    return -1;
  }

  function isKnown(answer) {
    return typeof answer === 'string' && answer !== NO_DATA && answer !== NEAR && answer !== '';
  }

  /**
   * Zamienia wynik indeksu (0–1, −1 = brak) na stan względem progu.
   * W obrębie ±margin wynik jest „near” (nierozstrzygnięty), tak jak SACRAL_MARGIN w wersji 1.x.
   */
  function stateFromScore(score, threshold, margin, high, low) {
    const s = num(score);
    if (s < 0) return NO_DATA;
    const m = typeof margin === 'number' ? margin : (T.margin || 0.02);
    if (Math.abs(s - threshold) < m - 1e-9) return NEAR; // tolerancja na błąd zmiennoprzecinkowy (0.47 − 0.45)
    return s >= threshold ? (high || 'yes') : (low || 'no');
  }

  // ── Kierunek wskaźników (biegunowość) ─────────────────────────────────────
  function isNegativeIndicator(scoreKey, indicatorKey) {
    const list = (MODEL.negative_indicators || {})[scoreKey];
    return Array.isArray(list) && list.indexOf(indicatorKey) !== -1;
  }

  /**
   * Odwraca wskaźniki opisujące zjawisko przeciwne do bieguna 1.0 indeksu (1 − x).
   * Zwraca nową kopię danych; odpowiedź modelu zostaje w polu raw_score, a pole inverted = true.
   * Brak danych (−1) zostaje bez zmian. Funkcja jest idempotentna (nie odwraca drugi raz).
   */
  function applyPolarity(llmData) {
    const out = {};
    const data = llmData && typeof llmData === 'object' ? llmData : {};
    for (const [scoreKey, block] of Object.entries(data)) {
      const negatives = (MODEL.negative_indicators || {})[scoreKey];
      if (!Array.isArray(negatives) || !block || typeof block !== 'object') {
        out[scoreKey] = block;
        continue;
      }
      const newBlock = {};
      for (const [k, v] of Object.entries(block)) {
        if (negatives.indexOf(k) === -1) {
          newBlock[k] = v;
          continue;
        }
        if (v && typeof v === 'object' && v.inverted === true) {
          newBlock[k] = v;
          continue;
        }
        const s = num(v);
        if (s < 0) {
          newBlock[k] = v;
          continue;
        }
        const inv = Math.round((1 - s) * 1000) / 1000;
        newBlock[k] = (v && typeof v === 'object')
          ? Object.assign({}, v, { score: inv, raw_score: s, inverted: true })
          : { score: inv, raw_score: s, inverted: true };
      }
      out[scoreKey] = newBlock;
    }
    return out;
  }

  // ── Fakty: odpowiedzi modelu + uzupełnienie z indeksów ────────────────────
  function normalizeLlmFact(id, raw) {
    const def = FACT_BY_ID[id];
    if (!def || raw === undefined || raw === null) return null;
    let answer = typeof raw === 'string' ? raw : raw.answer;
    if (typeof answer !== 'string') return null;
    answer = answer.trim().toLowerCase();
    if (def.answers.indexOf(answer) === -1) return null;
    const evidence = Array.isArray(raw.evidence_quotes)
      ? raw.evidence_quotes.filter((q) => typeof q === 'string' && q.trim()).slice(0, 3)
      : [];
    return {
      answer,
      origin: answer === NO_DATA ? 'none' : 'text',
      evidence,
      explanation: typeof raw.explanation === 'string' ? raw.explanation : ''
    };
  }

  /**
   * Odczytuje fakt z wyników indeksów, gdy model nie odpowiedział na pytanie faktowe
   * (np. starsza historia albo częściowa analiza). Pochodzenie: 'indices'.
   */
  function factFromIndices(id, metrics, rawRatings) {
    const m = metrics || {};
    const raw = rawRatings || {};
    const rule = (MODEL.fallback_from_scores || {})[id];
    if (rule) {
      const thr = T[rule.threshold];
      const st = stateFromScore(m[rule.score], thr, T.margin, rule.high, rule.low);
      return { answer: st, origin: st === NO_DATA ? 'none' : 'indices', evidence: [], explanation: '', from: rule.score };
    }
    if (id === 'marriage_form') {
      const fam = raw.family_law_autonomy_scores || {};
      const poly = fam.polygamy_exists;
      const polyPresence = poly && typeof poly === 'object' && typeof poly.raw_score === 'number' ? poly.raw_score : num(poly);
      const mono = num(fam.lifelong_monogamy);
      if (polyPresence >= 0.5) return { answer: 'polygamy', origin: 'indices', evidence: [], explanation: '', from: 'polygamy_exists' };
      if (polyPresence >= 0 && polyPresence <= 0.2 && mono >= 0.5) {
        return { answer: 'monogamy', origin: 'indices', evidence: [], explanation: '', from: 'lifelong_monogamy' };
      }
      return { answer: NO_DATA, origin: 'none', evidence: [], explanation: '' };
    }
    if (id === 'camp_order') {
      const pers = num(m.personalism_score);
      if (pers >= 0 && pers < 0.25) return { answer: 'camp', origin: 'indices', evidence: [], explanation: '', from: 'personalism_score' };
      if (pers >= 0.35) return { answer: 'social', origin: 'indices', evidence: [], explanation: '', from: 'personalism_score' };
      return { answer: NO_DATA, origin: 'none', evidence: [], explanation: '' };
    }
    if (id === 'sacral_variant') {
      const sac = num(m.sacrality_score);
      let cons = num(m.conscience_status_score);
      if (cons < 0) cons = num(m.conscience_autonomous_score);
      const pers = num(m.personalism_score);
      const v = sacralVariantFromScores(sac, cons, pers);
      if (v === 'communal' || v === 'caste') return { answer: v, origin: 'indices', evidence: [], explanation: '', from: 'sacrality/conscience/personalism' };
      return { answer: NO_DATA, origin: 'none', evidence: [], explanation: '' };
    }
    return { answer: NO_DATA, origin: 'none', evidence: [], explanation: '' };
  }

  function rawSacralVariant(sac, cons, pers) {
    if (cons >= 0.35 && pers >= 0.40) return 'communal';
    if (sac >= 0.91 && pers >= 0.20 && pers <= 0.25 && cons >= 0.20) return 'caste';
    return 'none';
  }

  /** Wariant sakralny z indeksów; 'undetermined', gdy brak danych lub zmiana o ±margin zmienia wynik. */
  function sacralVariantFromScores(sac, cons, pers) {
    if (sac < 0 || cons < 0 || pers < 0) return 'undetermined';
    const base = rawSacralVariant(sac, cons, pers);
    const d = T.margin || 0.02;
    const deltas = [-d, 0, d];
    for (const ds of deltas) {
      for (const dc of deltas) {
        for (const dp of deltas) {
          if (rawSacralVariant(sac + ds, cons + dc, pers + dp) !== base) return 'undetermined';
        }
      }
    }
    return base;
  }

  /**
   * Łączy odpowiedzi modelu (koneczny_facts) z wynikami indeksów. Odpowiedź z tekstu ma pierwszeństwo.
   * @returns {Object<string,{answer:string,origin:'text'|'indices'|'none',evidence:string[],explanation:string}>}
   */
  function resolveFacts(llmFacts, metrics, rawRatings) {
    const facts = {};
    const given = llmFacts && typeof llmFacts === 'object' ? llmFacts : {};
    for (const def of FACTS) {
      const fromText = normalizeLlmFact(def.id, given[def.id]);
      if (fromText && fromText.answer !== NO_DATA) {
        facts[def.id] = fromText;
        continue;
      }
      const fb = factFromIndices(def.id, metrics, rawRatings);
      facts[def.id] = fb;
    }
    return facts;
  }

  function ans(facts, id) {
    const f = facts && facts[id];
    return f && typeof f.answer === 'string' ? f.answer : NO_DATA;
  }

  function atLeastPartly(a) {
    return a === 'yes' || a === 'partly';
  }

  // ── Klasyfikator (O wielości cywilizacji, s. 234) ─────────────────────────
  function label(key, lang) {
    const c = (MODEL.civilizations || {})[key];
    if (!c) return key;
    return lang === 'en' ? c.en : c.pl;
  }

  function step(n, factId, answer, decisionPl, decisionEn) {
    const def = FACT_BY_ID[factId] || {};
    return { step: n, fact: factId, answer, question_pl: def.pl || '', question_en: def.en || '', source: def.source || '', decision_pl: decisionPl, decision_en: decisionEn };
  }

  /** Czytelna etykieta odpowiedzi na pytanie o fakt (np. 'half_polygamy' → 'półpoligamia'). */
  function answerLabel(answer, lang) {
    const a = (MODEL.answer_labels || {})[answer];
    if (!a) return String(answer);
    return lang === 'en' ? a.en : a.pl;
  }

  /**
   * Klasyfikuje według klucza Konecznego. Zwraca klucz cywilizacji i ścieżkę odpowiedzi.
   * status: 'determined' | 'partial' (warunek konieczny bez danych) | 'mixed' (sprzeczne odpowiedzi) | 'undetermined'
   */
  function classify(facts) {
    const path = [];
    const notes = [];
    const done = (key, status) => ({ key, status, label_pl: label(key, 'pl'), label_en: label(key, 'en'), path, notes });

    // Krok 1: sakralność (s. 208, 234)
    const sac = ans(facts, 'religion_governs_all_law');
    if (sac === 'yes') {
      const v = ans(facts, 'sacral_variant');
      path.push(step(1, 'religion_governs_all_law', sac, 'Religia stanowi całość prawa → cywilizacja sakralna', 'Religion is the whole of law → sacral civilization'));
      const key = v === 'communal' ? 'jewish' : (v === 'caste' ? 'brahmin' : 'sacral');
      path.push(step(2, 'sacral_variant', v,
        key === 'sacral' ? 'Wariant nierozstrzygnięty (brak danych albo wynik blisko progu)' : 'Wariant: ' + label(key, 'pl'),
        key === 'sacral' ? 'Variant undetermined' : 'Variant: ' + label(key, 'en')));
      return done(key, key === 'sacral' ? 'partial' : 'determined');
    }
    if (sac === 'partly') notes.push('Religia częściowo kształtuje prawo (Koneczny: „półsakralne”, s. 208).');
    if (!isKnown(sac)) notes.push('Sakralność nieustalona: dalsze kroki zakładają ścieżkę niesakralną.');
    path.push(step(1, 'religion_governs_all_law', sac, 'Ścieżka niesakralna', 'Non-sacral path'));

    // Krok 2: supremacja sił (s. 224–228, 234) + warunki konieczne (s. 78, 227–228, 235)
    const forces = ans(facts, 'forces_supremacy');
    const fam = ans(facts, 'family_emancipation');
    const pls = ans(facts, 'public_law_separate');
    const ethics = ans(facts, 'public_law_under_ethics');

    const latinConditions = [['family_emancipation', fam], ['public_law_separate', pls], ['public_law_under_ethics', ethics]];
    const failed = latinConditions.filter(([, a]) => a === 'no');
    const unknown = latinConditions.filter(([, a]) => !isKnown(a));

    if (forces === 'spiritual' || (!isKnown(forces) && failed.length === 0 && unknown.length === 0 && ethics === 'yes' && pls === 'yes' && fam === 'yes')) {
      path.push(step(2, 'forces_supremacy', forces, 'Supremacja sił duchowych', 'Supremacy of spiritual forces'));
      if (failed.length > 0) {
        notes.push('Supremacja sił duchowych bez warunków koniecznych: ' + failed.map(([id]) => id).join(', ') + ' = nie (O wielości, s. 227–228).');
        return done('mixed', 'mixed');
      }
      for (const [id, a] of latinConditions) {
        path.push(step(path.length + 1, id, a, isKnown(a) ? 'Warunek konieczny spełniony' : 'Warunek konieczny bez danych', isKnown(a) ? 'Necessary condition met' : 'Necessary condition: no data'));
      }
      return done('latin', unknown.length > 0 || !isKnown(forces) ? 'partial' : 'determined');
    }
    path.push(step(2, 'forces_supremacy', forces,
      isKnown(forces) ? 'Supremacja sił fizycznych (lub mieszana)' : 'Supremacja sił nieustalona',
      isKnown(forces) ? 'Supremacy of physical (or mixed) forces' : 'Supremacy of forces undetermined'));

    // Krok 3: prawo publiczne czy prywatne (s. 219–223, 234)
    if (atLeastPartly(pls)) {
      path.push(step(3, 'public_law_separate', pls, 'Życie publiczne na odrębnym prawie publicznym → bizantyńska', 'Public life on a separate public law → Byzantine'));
      if (fam === 'no') {
        notes.push('Odrębne prawo publiczne bez emancypacji rodziny (O ład, s. 14–16).');
        return done('mixed', 'mixed');
      }
      if (ethics === 'yes' && !isKnown(forces)) {
        notes.push('Prawo publiczne podlega etyce, a supremacja sił jest nieustalona.');
        return done('undetermined', 'undetermined');
      }
      return done('byzantine', isKnown(forces) && isKnown(fam) ? 'determined' : 'partial');
    }
    if (pls === 'no') {
      path.push(step(3, 'public_law_separate', pls, 'Życie publiczne na prawie prywatnym (rodowym lub władcy)', 'Public life on private law (clan or ruler)'));
    } else {
      path.push(step(3, 'public_law_separate', pls, 'Rodzaj prawa publicznego nieustalony', 'Kind of public law undetermined'));
    }

    // Krok 4: ustrój obozowy czy społeczny (s. 234)
    const camp = ans(facts, 'camp_order');
    if (camp === 'camp') {
      path.push(step(4, 'camp_order', camp, 'Ustrój obozowy → turańska', 'Camp order → Turanian'));
      return done('turanian', isKnown(pls) && isKnown(forces) ? 'determined' : 'partial');
    }
    path.push(step(4, 'camp_order', camp,
      camp === 'social' ? 'Ustrój społeczny' : 'Ustrój nieustalony',
      camp === 'social' ? 'Social order' : 'Order undetermined'));

    // Krok 5: forma małżeństwa (s. 234, 237)
    const marriage = ans(facts, 'marriage_form');
    if (marriage === 'polygamy' || marriage === 'half_polygamy') {
      const key = marriage === 'polygamy' ? 'arab' : 'chinese';
      path.push(step(5, 'marriage_form', marriage,
        marriage === 'polygamy' ? 'Poligamia → arabska' : 'Połowiczna poligamia → chińska',
        marriage === 'polygamy' ? 'Polygamy → Arab' : 'Half-polygamy → Chinese'));
      const sure = pls === 'no' && camp === 'social' && isKnown(forces);
      return done(key, sure ? 'determined' : 'partial');
    }
    path.push(step(5, 'marriage_form', marriage,
      marriage === 'monogamy' ? 'Monogamia' : 'Forma małżeństwa nieustalona',
      marriage === 'monogamy' ? 'Monogamy' : 'Form of marriage undetermined'));
    if (marriage === 'monogamy' && pls === 'no') {
      notes.push('Monogamia przy życiu publicznym opartym na prawie prywatnym nie pasuje do żadnej gałęzi klucza (s. 234).');
      return done('mixed', 'mixed');
    }
    return done('undetermined', 'undetermined');
  }

  // ── Podobieństwo do profili (zastępuje „spektrum wpływów”) ────────────────
  function ordinalScale(factId) {
    const o = MODEL.ordinal || {};
    if (o[factId]) return o[factId];
    const def = FACT_BY_ID[factId];
    if (def && def.answers.indexOf('yes') !== -1) return o.yes;
    return null;
  }

  function agreement(factId, a, b) {
    if (a === b) return 1;
    const scale = ordinalScale(factId);
    if (!scale) return 0;
    const ia = scale.indexOf(a);
    const ib = scale.indexOf(b);
    if (ia === -1 || ib === -1) return 0;
    return 1 - Math.abs(ia - ib) / (scale.length - 1);
  }

  /**
   * Podobieństwo tekstu do każdego z 7 profili (0–100). Liczone tylko na faktach, na które tekst
   * daje odpowiedź. Wyniki NIE sumują się do 100: to podobieństwo, nie „skład” (O wielości, s. 238–242).
   */
  function similarity(facts) {
    const out = [];
    const minFacts = T.min_similarity_facts || 3;
    for (const [key, profile] of Object.entries(MODEL.profiles || {})) {
      let sum = 0;
      let compared = 0;
      for (const [factId, expected] of Object.entries(profile)) {
        const a = ans(facts, factId);
        if (!isKnown(a)) continue;
        if (factId === 'sacral_variant' && ans(facts, 'religion_governs_all_law') !== 'yes') continue;
        sum += agreement(factId, a, expected);
        compared += 1;
      }
      out.push({
        key,
        label_pl: label(key, 'pl'),
        label_en: label(key, 'en'),
        pct: compared >= minFacts ? Math.round((sum / compared) * 100) : null,
        compared,
        source: (MODEL.profile_sources || {})[key] || ''
      });
    }
    out.sort((x, y) => (y.pct === null ? -1 : y.pct) - (x.pct === null ? -1 : x.pct));
    return out;
  }

  /**
   * Zgodność odpowiedzi z profilem jednego modelu, pytanie po pytaniu (te same reguły co similarity()).
   * agreement: 1 = zgodne, 0 = sprzeczne, pomiędzy = częściowo (skale porządkowe); null = brak danych.
   */
  function profileAgreement(facts, key) {
    const profile = (MODEL.profiles || {})[key];
    if (!profile) return [];
    const out = [];
    for (const [factId, expected] of Object.entries(profile)) {
      if (factId === 'sacral_variant' && ans(facts, 'religion_governs_all_law') !== 'yes') continue;
      const a = ans(facts, factId);
      out.push({ fact: factId, answer: a, expected, agreement: isKnown(a) ? agreement(factId, a, expected) : null });
    }
    return out;
  }

  // ── Kroki rozwoju (O ład w historii, s. 14–16) ────────────────────────────
  function stepState(factId, facts) {
    const a = ans(facts, factId);
    if (factId === 'forces_supremacy') {
      if (a === 'spiritual') return 'yes';
      if (a === 'mixed') return 'partly';
      if (a === 'physical') return 'no';
      return 'unknown';
    }
    if (a === 'yes' || a === 'partly' || a === 'no') return a;
    return 'unknown';
  }

  /**
   * Szczebel = ostatni krok, dla którego wszystkie wcześniejsze mają „tak” (warunki konieczne).
   * Krok „częściowo” jest w toku, „nie” albo brak danych zatrzymuje wspinaczkę.
   * To kroki w obrębie ścieżki, a nie ranking cywilizacji (O wielości, s. 218, 238–242).
   */
  function developmentStage(facts) {
    const steps = [];
    let reached = 0; // indeks ostatniego osiągniętego kroku; krok 0 (ustrój rodowy) to punkt wyjścia
    let blocked = false;
    let stopReason = null;
    (MODEL.development_steps || []).forEach((s, idx) => {
      let state;
      if (!s.fact) {
        state = 'start';
      } else if (blocked) {
        state = 'not_reached';
      } else {
        state = stepState(s.fact, facts);
        if (state === 'yes') {
          reached = idx;
        } else {
          blocked = true;
          stopReason = state; // partly | no | unknown
        }
      }
      steps.push({ id: s.id, fact: s.fact, state, pl: s.pl, en: s.en, source: s.source });
    });
    return { steps, reached_index: reached, stop: stopReason };
  }

  // ── Wiersze 2–5 dashboardu: mierzone faktami, nie wyprowadzane z etykiety ──
  function dashboardRows(facts) {
    const sac = ans(facts, 'religion_governs_all_law');
    const pls = ans(facts, 'public_law_separate');
    const eth = ans(facts, 'public_law_under_ethics');
    let legal = NO_DATA;
    if (sac === 'yes') legal = 'monism_sacral';
    else if (atLeastPartly(pls)) legal = eth === 'yes' ? 'dualism' : (isKnown(eth) ? 'monism_public' : NO_DATA);
    else if (pls === 'no') legal = 'monism_private';

    const relMap = { universal: 'rel_universal', tribal: 'rel_tribal', caste: 'rel_caste', state: 'rel_state', areligious: 'rel_areligious' };
    const religion = relMap[ans(facts, 'religion_type')] || NO_DATA;

    const goalMap = {
      beyond_existence: 'goal_beyond_exist',
      existence_struggle: 'goal_exist_struggle',
      state_machine: 'goal_state_machine',
      religious_formalism: 'goal_religious_formalism',
      clan_tradition: 'goal_clan_tradition'
    };
    const goal = goalMap[ans(facts, 'society_goal')] || NO_DATA;

    const marriage = ans(facts, 'marriage_form');
    const fam = ans(facts, 'family_emancipation');
    let family = NO_DATA;
    if (marriage === 'polygamy' || marriage === 'half_polygamy') family = 'fam_polygamy';
    else if (fam === 'no') family = 'fam_clan_system';
    else if (fam === 'partly') family = 'fam_partial_emanc';
    else if (fam === 'yes') family = 'fam_full_emanc';

    return { legal, religion, goal, family };
  }

  // ── Czas: stopień sekwencji (O wielości, s. 214–218, 236) ─────────────────
  function timeStage(facts) {
    const a = ans(facts, 'time_stage');
    const scale = (MODEL.ordinal || {}).time_stage || [];
    return { stage: isKnown(a) ? a : NO_DATA, index: scale.indexOf(a), scale };
  }

  // ── Quincunx: iloczyn z karą za sprzeczność, nie za różnice ───────────────
  /**
   * @param {{good:number,truth:number,health:number,prosperity:number,beauty:number}} cats wartości 0–1 albo −1
   * Iloczyn (średnia geometryczna): „iloczyn społeczny” (Prawa dziejowe, rozdz. VI, s. 121).
   * Kara za sprzeczność kategorii: „współmierność polega na różnicach bez sprzeczności” (tamże, s. 163).
   * Kara za brak prymatu Dobra: O wielości cywilizacji, s. 98–102.
   */
  function quincunx(cats) {
    const order = ['good', 'truth', 'health', 'prosperity', 'beauty'];
    const vals = order.map((k) => num(cats && cats[k]));
    const valid = vals.filter((v) => v >= 0);
    const minCats = T.min_quincunx_categories || 4;
    if (valid.length === 0) return { score: -1, categories_used: 0, contradictions: [], hegemony_penalty: 1, enough: false };
    const floor = 0.05; // zero nie zeruje całego iloczynu; sprzeczność karze osobno
    const prod = valid.reduce((acc, v) => acc * Math.max(v, floor), 1);
    const geo = Math.pow(prod, 1 / valid.length);
    const maxV = Math.max(...valid);
    const contradictions = [];
    order.forEach((k, i) => {
      if (vals[i] >= 0 && vals[i] <= 0.2 && maxV >= 0.6) contradictions.push(k);
    });
    const contradictionFactor = Math.max(0.5, 1 - 0.25 * contradictions.length);
    const good = vals[0];
    const others = vals.slice(1).filter((v) => v >= 0);
    const otherMax = others.length ? Math.max(...others) : 0;
    let hegemony = 1;
    if (good >= 0 && otherMax > good) hegemony = Math.max(0.5, Math.round((1 - (otherMax - good) / 1.5) * 100) / 100);
    const score = Math.round(geo * contradictionFactor * hegemony * 100) / 100;
    return { score, categories_used: valid.length, contradictions, hegemony_penalty: hegemony, contradiction_factor: contradictionFactor, enough: valid.length >= minCats };
  }

  // ── Generalia: odsetek z dostępnych pojęć, z minimum danych ───────────────
  /**
   * Dwa szeregi pojęć naczelnych (O ład w historii, s. 17–19). Wartości 0–1, −1 = brak danych.
   * series: 'personalist' | 'collectivist' | 'both' | 'no_data'
   */
  function generalia(values) {
    const vals = (Array.isArray(values) ? values : Object.values(values || {})).map(num).filter((v) => v >= 0);
    const minN = T.min_generalia_concepts || 4;
    if (vals.length < minN) return { ratio: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : -1, used: vals.length, series: NO_DATA };
    const ratio = vals.reduce((a, b) => a + b, 0) / vals.length;
    let series = 'both';
    if (ratio >= 6 / 7) series = 'personalist';
    else if (ratio <= 2 / 7) series = 'collectivist';
    return { ratio, used: vals.length, series };
  }

  // ── Pytania faktowe do promptu ────────────────────────────────────────────
  function factsResponseSchema() {
    const props = {};
    for (const def of FACTS) {
      props[def.id] = {
        type: 'object',
        properties: {
          answer: { type: 'string', enum: def.answers.slice() },
          evidence_quotes: { type: 'array', items: { type: 'string' }, description: '0–3 dosłowne krótkie cytaty z analizowanego tekstu, na których opiera się odpowiedź. Pusta lista, gdy odpowiedź to no_data.' },
          explanation: { type: 'string', description: 'Jedno zdanie po polsku: dlaczego taka odpowiedź.' }
        },
        required: ['answer', 'evidence_quotes', 'explanation']
      };
    }
    return {
      type: 'object',
      properties: { koneczny_facts: { type: 'object', properties: props, required: FACTS.map((f) => f.id) } },
      required: ['koneczny_facts']
    };
  }

  function factsPromptList() {
    return FACTS.map((f, i) => `${i + 1}. ${f.id}: ${f.pl} Dozwolone odpowiedzi: ${f.answers.join(' | ')}.`).join('\n');
  }

  /** Pełna analiza modelu na wyniku silnika (używana przez content.js i silnik). */
  function analyze(result) {
    const r = result || {};
    // Fakty już rozstrzygnięte przez silnik (background / backend) mają pierwszeństwo — jedna prawda w całym UI.
    const pre = r.koneczny_facts_resolved;
    const facts = (pre && typeof pre === 'object' && Object.keys(pre).length > 0)
      ? pre
      : resolveFacts(r.koneczny_facts || (r.raw_ratings && r.raw_ratings.koneczny_facts), r, r.raw_ratings);
    return {
      facts,
      classification: classify(facts),
      similarity: similarity(facts),
      development: developmentStage(facts),
      rows: dashboardRows(facts),
      time: timeStage(facts)
    };
  }

  const api = {
    MODEL,
    NO_DATA,
    NEAR,
    SACRAL_THRESHOLD: T.sacral,
    SACRAL_MARGIN: T.margin,
    FACTS,
    num,
    stateFromScore,
    isNegativeIndicator,
    applyPolarity,
    sacralVariantFromScores,
    resolveFacts,
    classify,
    similarity,
    profileAgreement,
    developmentStage,
    dashboardRows,
    timeStage,
    quincunx,
    generalia,
    factsResponseSchema,
    factsPromptList,
    analyze,
    label,
    answerLabel
  };

  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.KonecznyModel = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
