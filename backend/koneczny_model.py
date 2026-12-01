"""Algorytm Konecznego 2.0: model metody dla backendu.

Lustro `extension/services/konecznyModel.js`. Oba czytają jedno źródło reguł:
`shared/koneczny_model.json` (klucz klasyfikacji z „O wielości cywilizacji”, Kraków 1935, s. 234;
profile s. 234–237; kroki rozwoju z „O ład w historii”, s. 14–16; kierunek wskaźników).
Wspólne przypadki testowe: `tests/fixtures/koneczny_model_cases.json` (pytest i Playwright).
"""
from __future__ import annotations

import json
import math
import pathlib
from typing import Any, Dict, Iterable, List, Optional

_MODEL_PATH = pathlib.Path(__file__).resolve().parent.parent / "shared" / "koneczny_model.json"
MODEL: Dict[str, Any] = json.loads(_MODEL_PATH.read_text(encoding="utf-8"))

T = MODEL["thresholds"]
FACTS: List[Dict[str, Any]] = MODEL["facts"]
FACT_BY_ID = {f["id"]: f for f in FACTS}
NO_DATA = "no_data"
NEAR = "near"
SACRAL_THRESHOLD: float = T["sacral"]
SACRAL_MARGIN: float = T["margin"]


def num(v: Any) -> float:
    if isinstance(v, bool):
        return -1.0
    if isinstance(v, (int, float)) and not math.isnan(float(v)):
        return float(v)
    if isinstance(v, dict) and isinstance(v.get("score"), (int, float)) and not isinstance(v.get("score"), bool):
        return float(v["score"])
    return -1.0


def is_known(answer: Any) -> bool:
    return isinstance(answer, str) and answer not in (NO_DATA, NEAR, "")


def state_from_score(score: Any, threshold: float, margin: Optional[float] = None, high: str = "yes", low: str = "no") -> str:
    s = num(score)
    if s < 0:
        return NO_DATA
    m = SACRAL_MARGIN if margin is None else margin
    if abs(s - threshold) < m - 1e-9:  # tolerancja na błąd zmiennoprzecinkowy
        return NEAR
    return high if s >= threshold else low


# ── Kierunek wskaźników ──────────────────────────────────────────────────────
def is_negative_indicator(score_key: str, indicator_key: str) -> bool:
    return indicator_key in MODEL.get("negative_indicators", {}).get(score_key, [])


def apply_polarity(llm_data: Dict[str, Any]) -> Dict[str, Any]:
    """Odwraca wskaźniki o przeciwnym kierunku (1 − x). Idempotentna; raw_score zachowuje odpowiedź modelu."""
    out: Dict[str, Any] = {}
    negatives_all = MODEL.get("negative_indicators", {})
    for score_key, block in (llm_data or {}).items():
        negatives = negatives_all.get(score_key)
        if not negatives or not isinstance(block, dict):
            out[score_key] = block
            continue
        new_block = {}
        for k, v in block.items():
            if k not in negatives or (isinstance(v, dict) and v.get("inverted") is True):
                new_block[k] = v
                continue
            s = num(v)
            if s < 0:
                new_block[k] = v
                continue
            inv = _round_half_up(1.0 - s, 3)
            if isinstance(v, dict):
                nv = dict(v)
                nv.update({"score": inv, "raw_score": s, "inverted": True})
            else:
                nv = {"score": inv, "raw_score": s, "inverted": True}
            new_block[k] = nv
        out[score_key] = new_block
    return out


# ── Fakty ────────────────────────────────────────────────────────────────────
def _fact(answer: str, origin: str, frm: Optional[str] = None) -> Dict[str, Any]:
    d = {"answer": answer, "origin": origin, "evidence": [], "explanation": ""}
    if frm:
        d["from"] = frm
    return d


def normalize_llm_fact(fact_id: str, raw: Any) -> Optional[Dict[str, Any]]:
    d = FACT_BY_ID.get(fact_id)
    if d is None or raw is None:
        return None
    answer = raw if isinstance(raw, str) else (raw.get("answer") if isinstance(raw, dict) else None)
    if not isinstance(answer, str):
        return None
    answer = answer.strip().lower()
    if answer not in d["answers"]:
        return None
    evidence = []
    if isinstance(raw, dict) and isinstance(raw.get("evidence_quotes"), list):
        evidence = [q for q in raw["evidence_quotes"] if isinstance(q, str) and q.strip()][:3]
    explanation = raw.get("explanation", "") if isinstance(raw, dict) and isinstance(raw.get("explanation"), str) else ""
    return {"answer": answer, "origin": "none" if answer == NO_DATA else "text", "evidence": evidence, "explanation": explanation}


def _raw_sacral_variant(sac: float, cons: float, pers: float) -> str:
    if cons >= 0.35 and pers >= 0.40:
        return "communal"
    if sac >= 0.91 and 0.20 <= pers <= 0.25 and cons >= 0.20:
        return "caste"
    return "none"


def sacral_variant_from_scores(sac: float, cons: float, pers: float) -> str:
    """Wariant sakralny z indeksów: 'communal' | 'caste' | 'none' | 'undetermined' (próg pewności ±margin)."""
    if sac < 0 or cons < 0 or pers < 0:
        return "undetermined"
    base = _raw_sacral_variant(sac, cons, pers)
    d = SACRAL_MARGIN
    for ds in (-d, 0.0, d):
        for dc in (-d, 0.0, d):
            for dp in (-d, 0.0, d):
                if _raw_sacral_variant(sac + ds, cons + dc, pers + dp) != base:
                    return "undetermined"
    return base


def fact_from_indices(fact_id: str, metrics: Dict[str, Any], raw_ratings: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    m = metrics or {}
    raw = raw_ratings or {}
    rule = MODEL.get("fallback_from_scores", {}).get(fact_id)
    if rule:
        st = state_from_score(m.get(rule["score"]), T[rule["threshold"]], SACRAL_MARGIN, rule.get("high", "yes"), rule.get("low", "no"))
        return _fact(st, "none" if st == NO_DATA else "indices", rule["score"])
    if fact_id == "marriage_form":
        fam = raw.get("family_law_autonomy_scores", {}) or {}
        poly = fam.get("polygamy_exists")
        poly_presence = float(poly["raw_score"]) if isinstance(poly, dict) and isinstance(poly.get("raw_score"), (int, float)) else num(poly)
        mono = num(fam.get("lifelong_monogamy"))
        if poly_presence >= 0.5:
            return _fact("polygamy", "indices", "polygamy_exists")
        if 0 <= poly_presence <= 0.2 and mono >= 0.5:
            return _fact("monogamy", "indices", "lifelong_monogamy")
        return _fact(NO_DATA, "none")
    if fact_id == "camp_order":
        pers = num(m.get("personalism_score"))
        if 0 <= pers < 0.25:
            return _fact("camp", "indices", "personalism_score")
        if pers >= 0.35:
            return _fact("social", "indices", "personalism_score")
        return _fact(NO_DATA, "none")
    if fact_id == "sacral_variant":
        sac = num(m.get("sacrality_score"))
        cons = num(m.get("conscience_status_score"))
        if cons < 0:
            cons = num(m.get("conscience_autonomous_score"))
        pers = num(m.get("personalism_score"))
        v = sacral_variant_from_scores(sac, cons, pers)
        if v in ("communal", "caste"):
            return _fact(v, "indices", "sacrality/conscience/personalism")
        return _fact(NO_DATA, "none")
    return _fact(NO_DATA, "none")


def resolve_facts(llm_facts: Optional[Dict[str, Any]], metrics: Dict[str, Any], raw_ratings: Optional[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    given = llm_facts if isinstance(llm_facts, dict) else {}
    facts = {}
    for d in FACTS:
        from_text = normalize_llm_fact(d["id"], given.get(d["id"]))
        if from_text and from_text["answer"] != NO_DATA:
            facts[d["id"]] = from_text
        else:
            facts[d["id"]] = fact_from_indices(d["id"], metrics, raw_ratings)
    return facts


def _ans(facts: Dict[str, Any], fid: str) -> str:
    f = (facts or {}).get(fid)
    return f.get("answer", NO_DATA) if isinstance(f, dict) and isinstance(f.get("answer"), str) else NO_DATA


def _at_least_partly(a: str) -> bool:
    return a in ("yes", "partly")


def label(key: str, lang: str = "pl") -> str:
    c = MODEL.get("civilizations", {}).get(key)
    if not c:
        return key
    return c["en"] if lang == "en" else c["pl"]


def answer_label(answer: str, lang: str = "pl") -> str:
    a = (MODEL.get("answer_labels") or {}).get(answer)
    if not a:
        return str(answer)
    return a["en"] if lang == "en" else a["pl"]


def _step(n: int, fact_id: str, answer: str, dec_pl: str, dec_en: str) -> Dict[str, Any]:
    d = FACT_BY_ID.get(fact_id, {})
    return {"step": n, "fact": fact_id, "answer": answer, "question_pl": d.get("pl", ""), "question_en": d.get("en", ""), "source": d.get("source", ""), "decision_pl": dec_pl, "decision_en": dec_en}


def classify(facts: Dict[str, Any]) -> Dict[str, Any]:
    """Klucz Konecznego (O wielości cywilizacji, s. 234). Zgodny 1:1 z konecznyModel.classify."""
    path: List[Dict[str, Any]] = []
    notes: List[str] = []

    def done(key: str, status: str) -> Dict[str, Any]:
        return {"key": key, "status": status, "label_pl": label(key, "pl"), "label_en": label(key, "en"), "path": path, "notes": notes}

    sac = _ans(facts, "religion_governs_all_law")
    if sac == "yes":
        v = _ans(facts, "sacral_variant")
        path.append(_step(1, "religion_governs_all_law", sac, "Religia stanowi całość prawa → cywilizacja sakralna", "Religion is the whole of law → sacral civilization"))
        key = "jewish" if v == "communal" else ("brahmin" if v == "caste" else "sacral")
        path.append(_step(2, "sacral_variant", v,
                          "Wariant nierozstrzygnięty (brak danych albo wynik blisko progu)" if key == "sacral" else "Wariant: " + label(key, "pl"),
                          "Variant undetermined" if key == "sacral" else "Variant: " + label(key, "en")))
        return done(key, "partial" if key == "sacral" else "determined")
    if sac == "partly":
        notes.append("Religia częściowo kształtuje prawo (Koneczny: „półsakralne”, s. 208).")
    if not is_known(sac):
        notes.append("Sakralność nieustalona: dalsze kroki zakładają ścieżkę niesakralną.")
    path.append(_step(1, "religion_governs_all_law", sac, "Ścieżka niesakralna", "Non-sacral path"))

    forces = _ans(facts, "forces_supremacy")
    fam = _ans(facts, "family_emancipation")
    pls = _ans(facts, "public_law_separate")
    ethics = _ans(facts, "public_law_under_ethics")
    conditions = [("family_emancipation", fam), ("public_law_separate", pls), ("public_law_under_ethics", ethics)]
    failed = [c for c in conditions if c[1] == "no"]
    unknown = [c for c in conditions if not is_known(c[1])]

    if forces == "spiritual" or (not is_known(forces) and not failed and not unknown and ethics == "yes" and pls == "yes" and fam == "yes"):
        path.append(_step(2, "forces_supremacy", forces, "Supremacja sił duchowych", "Supremacy of spiritual forces"))
        if failed:
            notes.append("Supremacja sił duchowych bez warunków koniecznych: " + ", ".join(c[0] for c in failed) + " = nie (O wielości, s. 227–228).")
            return done("mixed", "mixed")
        for fid, a in conditions:
            path.append(_step(len(path) + 1, fid, a,
                              "Warunek konieczny spełniony" if is_known(a) else "Warunek konieczny bez danych",
                              "Necessary condition met" if is_known(a) else "Necessary condition: no data"))
        return done("latin", "partial" if (unknown or not is_known(forces)) else "determined")
    path.append(_step(2, "forces_supremacy", forces,
                      "Supremacja sił fizycznych (lub mieszana)" if is_known(forces) else "Supremacja sił nieustalona",
                      "Supremacy of physical (or mixed) forces" if is_known(forces) else "Supremacy of forces undetermined"))

    if _at_least_partly(pls):
        path.append(_step(3, "public_law_separate", pls, "Życie publiczne na odrębnym prawie publicznym → bizantyńska", "Public life on a separate public law → Byzantine"))
        if fam == "no":
            notes.append("Odrębne prawo publiczne bez emancypacji rodziny (O ład, s. 14–16).")
            return done("mixed", "mixed")
        if ethics == "yes" and not is_known(forces):
            notes.append("Prawo publiczne podlega etyce, a supremacja sił jest nieustalona.")
            return done("undetermined", "undetermined")
        return done("byzantine", "determined" if (is_known(forces) and is_known(fam)) else "partial")
    if pls == "no":
        path.append(_step(3, "public_law_separate", pls, "Życie publiczne na prawie prywatnym (rodowym lub władcy)", "Public life on private law (clan or ruler)"))
    else:
        path.append(_step(3, "public_law_separate", pls, "Rodzaj prawa publicznego nieustalony", "Kind of public law undetermined"))

    camp = _ans(facts, "camp_order")
    if camp == "camp":
        path.append(_step(4, "camp_order", camp, "Ustrój obozowy → turańska", "Camp order → Turanian"))
        return done("turanian", "determined" if (is_known(pls) and is_known(forces)) else "partial")
    path.append(_step(4, "camp_order", camp, "Ustrój społeczny" if camp == "social" else "Ustrój nieustalony", "Social order" if camp == "social" else "Order undetermined"))

    marriage = _ans(facts, "marriage_form")
    if marriage in ("polygamy", "half_polygamy"):
        key = "arab" if marriage == "polygamy" else "chinese"
        path.append(_step(5, "marriage_form", marriage,
                          "Poligamia → arabska" if marriage == "polygamy" else "Połowiczna poligamia → chińska",
                          "Polygamy → Arab" if marriage == "polygamy" else "Half-polygamy → Chinese"))
        sure = pls == "no" and camp == "social" and is_known(forces)
        return done(key, "determined" if sure else "partial")
    path.append(_step(5, "marriage_form", marriage, "Monogamia" if marriage == "monogamy" else "Forma małżeństwa nieustalona", "Monogamy" if marriage == "monogamy" else "Form of marriage undetermined"))
    if marriage == "monogamy" and pls == "no":
        notes.append("Monogamia przy życiu publicznym opartym na prawie prywatnym nie pasuje do żadnej gałęzi klucza (s. 234).")
        return done("mixed", "mixed")
    return done("undetermined", "undetermined")


def _ordinal_scale(fact_id: str) -> Optional[List[str]]:
    o = MODEL.get("ordinal", {})
    if fact_id in o:
        return o[fact_id]
    d = FACT_BY_ID.get(fact_id)
    if d and "yes" in d["answers"]:
        return o["yes"]
    return None


def _agreement(fact_id: str, a: str, b: str) -> float:
    if a == b:
        return 1.0
    scale = _ordinal_scale(fact_id)
    if not scale or a not in scale or b not in scale:
        return 0.0
    return 1.0 - abs(scale.index(a) - scale.index(b)) / (len(scale) - 1)


def similarity(facts: Dict[str, Any]) -> List[Dict[str, Any]]:
    out = []
    min_facts = T.get("min_similarity_facts", 3)
    for key, profile in MODEL.get("profiles", {}).items():
        total = 0.0
        compared = 0
        for fid, expected in profile.items():
            a = _ans(facts, fid)
            if not is_known(a):
                continue
            if fid == "sacral_variant" and _ans(facts, "religion_governs_all_law") != "yes":
                continue
            total += _agreement(fid, a, expected)
            compared += 1
        # Zaokrąglanie jak Math.round w JS (połówki w górę).
        pct = int(math.floor((total / compared) * 100 + 0.5)) if compared >= min_facts else None
        out.append({"key": key, "label_pl": label(key, "pl"), "label_en": label(key, "en"), "pct": pct, "compared": compared,
                    "source": MODEL.get("profile_sources", {}).get(key, "")})
    out.sort(key=lambda x: -1 if x["pct"] is None else x["pct"], reverse=True)
    return out


def _step_state(fact_id: str, facts: Dict[str, Any]) -> str:
    a = _ans(facts, fact_id)
    if fact_id == "forces_supremacy":
        return {"spiritual": "yes", "mixed": "partly", "physical": "no"}.get(a, "unknown")
    return a if a in ("yes", "partly", "no") else "unknown"


def development_stage(facts: Dict[str, Any]) -> Dict[str, Any]:
    steps = []
    reached = 0
    blocked = False
    stop = None
    for idx, s in enumerate(MODEL.get("development_steps", [])):
        if not s.get("fact"):
            state = "start"
        elif blocked:
            state = "not_reached"
        else:
            state = _step_state(s["fact"], facts)
            if state == "yes":
                reached = idx
            else:
                blocked = True
                stop = state
        steps.append({"id": s["id"], "fact": s.get("fact"), "state": state, "pl": s["pl"], "en": s["en"], "source": s["source"]})
    return {"steps": steps, "reached_index": reached, "stop": stop}


def dashboard_rows(facts: Dict[str, Any]) -> Dict[str, str]:
    sac = _ans(facts, "religion_governs_all_law")
    pls = _ans(facts, "public_law_separate")
    eth = _ans(facts, "public_law_under_ethics")
    legal = NO_DATA
    if sac == "yes":
        legal = "monism_sacral"
    elif _at_least_partly(pls):
        legal = "dualism" if eth == "yes" else ("monism_public" if is_known(eth) else NO_DATA)
    elif pls == "no":
        legal = "monism_private"
    rel_map = {"universal": "rel_universal", "tribal": "rel_tribal", "caste": "rel_caste", "state": "rel_state", "areligious": "rel_areligious"}
    goal_map = {"beyond_existence": "goal_beyond_exist", "existence_struggle": "goal_exist_struggle", "state_machine": "goal_state_machine",
                "religious_formalism": "goal_religious_formalism", "clan_tradition": "goal_clan_tradition"}
    marriage = _ans(facts, "marriage_form")
    fam = _ans(facts, "family_emancipation")
    family = NO_DATA
    if marriage in ("polygamy", "half_polygamy"):
        family = "fam_polygamy"
    elif fam == "no":
        family = "fam_clan_system"
    elif fam == "partly":
        family = "fam_partial_emanc"
    elif fam == "yes":
        family = "fam_full_emanc"
    return {"legal": legal, "religion": rel_map.get(_ans(facts, "religion_type"), NO_DATA),
            "goal": goal_map.get(_ans(facts, "society_goal"), NO_DATA), "family": family}


def time_stage(facts: Dict[str, Any]) -> str:
    a = _ans(facts, "time_stage")
    return a if is_known(a) else NO_DATA


def quincunx(cats: Dict[str, float]) -> Dict[str, Any]:
    """Iloczyn (Prawa dziejowe, s. 121), kara za sprzeczność (tamże, s. 163), prymat Dobra (O wielości, s. 98–102)."""
    order = ["good", "truth", "health", "prosperity", "beauty"]
    vals = [num((cats or {}).get(k)) for k in order]
    valid = [v for v in vals if v >= 0]
    min_cats = T.get("min_quincunx_categories", 4)
    if not valid:
        return {"score": -1.0, "categories_used": 0, "contradictions": [], "hegemony_penalty": 1.0, "enough": False}
    prod = 1.0
    for v in valid:
        prod *= max(v, 0.05)
    geo = prod ** (1.0 / len(valid))
    max_v = max(valid)
    contradictions = [k for k, v in zip(order, vals) if 0 <= v <= 0.2 and max_v >= 0.6]
    contradiction_factor = max(0.5, 1.0 - 0.25 * len(contradictions))
    good = vals[0]
    others = [v for v in vals[1:] if v >= 0]
    other_max = max(others) if others else 0.0
    hegemony = 1.0
    if good >= 0 and other_max > good:
        hegemony = max(0.5, _round_half_up(1.0 - (other_max - good) / 1.5, 2))
    score = _round_half_up(geo * contradiction_factor * hegemony, 2)
    return {"score": score, "categories_used": len(valid), "contradictions": contradictions, "hegemony_penalty": hegemony,
            "contradiction_factor": contradiction_factor, "enough": len(valid) >= min_cats}


def _round_half_up(x: float, nd: int) -> float:
    f = 10 ** nd
    return math.floor(x * f + 0.5) / f


def generalia(values: Iterable[Any]) -> Dict[str, Any]:
    vals = [num(v) for v in values]
    vals = [v for v in vals if v >= 0]
    min_n = T.get("min_generalia_concepts", 4)
    if len(vals) < min_n:
        return {"ratio": (sum(vals) / len(vals)) if vals else -1.0, "used": len(vals), "series": NO_DATA}
    ratio = sum(vals) / len(vals)
    series = "both"
    if ratio >= 6 / 7:
        series = "personalist"
    elif ratio <= 2 / 7:
        series = "collectivist"
    return {"ratio": ratio, "used": len(vals), "series": series}


def facts_response_schema() -> Dict[str, Any]:
    props = {}
    for d in FACTS:
        props[d["id"]] = {
            "type": "object",
            "properties": {
                "answer": {"type": "string", "enum": list(d["answers"])},
                "evidence_quotes": {"type": "array", "items": {"type": "string"}},
                "explanation": {"type": "string"},
            },
            "required": ["answer", "evidence_quotes", "explanation"],
        }
    return {"type": "object", "properties": {"koneczny_facts": {"type": "object", "properties": props, "required": [d["id"] for d in FACTS]}},
            "required": ["koneczny_facts"]}


def facts_prompt_list() -> str:
    return "\n".join(f"{i + 1}. {d['id']}: {d['pl']} Dozwolone odpowiedzi: {' | '.join(d['answers'])}." for i, d in enumerate(FACTS))


def polarity_note(score_key: str, indicators: Iterable[str]) -> str:
    negatives = MODEL.get("negative_indicators", {}).get(score_key, [])
    inds = list(indicators)
    present = [k for k in inds if k in negatives]
    note = ""
    if present:
        note += "\nWskaźniki opisujące zjawisko (oceń jego OBECNOŚĆ: 1.0 = zjawisko występuje w pełni, 0.0 = nie występuje): " + ", ".join(present) + "."
    if any("_VS_" in k or "_vs_" in k for k in inds):
        note += "\nDla wskaźników w postaci A_VS_B: 1.0 = przeważa A, 0.0 = przeważa B."
    return note


def analyze(result: Dict[str, Any]) -> Dict[str, Any]:
    r = result or {}
    raw = r.get("raw_ratings") or {}
    pre = r.get("koneczny_facts_resolved")
    facts = pre if isinstance(pre, dict) and pre else resolve_facts(r.get("koneczny_facts") or raw.get("koneczny_facts"), r, raw)
    return {"facts": facts, "classification": classify(facts), "similarity": similarity(facts),
            "development": development_stage(facts), "rows": dashboard_rows(facts), "time": time_stage(facts)}
