"""
Algorytm Konecznego 2.0 — testy backendu (backend/koneczny_model.py, backend/analyzer.py).

Klucz klasyfikacji: F. Koneczny, „O wielości cywilizacji”, Kraków 1935, s. 234 (sakralne tylko dwie, s. 208).
Tabela decyzyjna = wspólne przypadki z wtyczką (tests/fixtures/koneczny_model_cases.json); ta sama tabela
jest sprawdzana w Playwright (tests/pw/unit/konecznyModel.unit.spec.ts), więc JS i Python muszą dać ten sam wynik.
"""
import json
import subprocess
import sys
from pathlib import Path

import pytest

from backend import analyzer
from backend import koneczny_model as km

ROOT = Path(__file__).resolve().parents[2]
CASES = json.loads((ROOT / "tests/fixtures/koneczny_model_cases.json").read_text(encoding="utf-8"))["cases"]


def _llm(facts):
    return {k: {"answer": v, "evidence_quotes": [], "explanation": ""} for k, v in facts.items()}


@pytest.mark.unit
@pytest.mark.parametrize("case", CASES, ids=[c["name"][:3].strip() for c in CASES])
def test_decision_table_parity_with_extension(case):
    """Tabela decyzyjna (R1–R17): klucz, status, wiersze, etap rozwoju i podobieństwo jak we wtyczce."""
    facts = km.resolve_facts(_llm(case["facts"]), case.get("metrics") or {}, case.get("raw_ratings") or {})
    cls = km.classify(facts)
    exp = case["expected"]
    assert cls["key"] == exp["key"], case["name"]
    assert cls["status"] == exp["status"], case["name"]
    assert km.dashboard_rows(facts) == exp["rows"]
    dev = km.development_stage(facts)
    assert dev["reached_index"] == exp["reached_index"]
    assert dev["stop"] == exp["stop"]
    assert {s["key"]: s["pct"] for s in km.similarity(facts)} == exp["similarity"]


@pytest.mark.unit
@pytest.mark.parametrize("score,expected", [
    (0.43, "no"), (0.44, km.NEAR), (0.45, km.NEAR), (0.46, km.NEAR), (0.47, "yes"), (-1.0, "no_data"),
])
def test_bva_sacrality_threshold_from_indices(score, expected):
    """BVA: próg 0.45 z marginesem ±0.02; −1 = brak danych, nie „nie”."""
    facts = km.resolve_facts({}, {"sacrality_score": score}, {})
    assert facts["religion_governs_all_law"]["answer"] == expected


@pytest.mark.unit
def test_arab_is_non_sacral():
    """Decyzja 2026-12-01: arabska na gałęzi niesakralnej (s. 234)."""
    facts = km.resolve_facts(_llm({"religion_governs_all_law": "no", "forces_supremacy": "physical",
                                   "public_law_separate": "no", "camp_order": "social", "marriage_form": "polygamy"}), {}, {})
    cls = km.classify(facts)
    assert cls["key"] == "arab"
    assert cls["label_pl"] == "Arabska"
    assert km.MODEL["profiles"]["arab"].get("religion_governs_all_law") != "yes"


@pytest.mark.unit
@pytest.mark.parametrize("variant", ["communal", "caste", "none", "no_data"])
def test_negatywny_sacral_path_never_yields_arab(variant):
    facts = km.resolve_facts(_llm({"religion_governs_all_law": "yes", "sacral_variant": variant, "marriage_form": "polygamy"}), {}, {})
    assert km.classify(facts)["key"] != "arab"


@pytest.mark.unit
def test_polarity_inverts_negative_indicators_once():
    """bug: wskaźniki ujemne (np. polygamy_exists) były uśredniane bez odwrócenia."""
    once = km.apply_polarity({"family_law_autonomy_scores": {"polygamy_exists": {"score": 0.9}, "lifelong_monogamy": {"score": 0.8}}})
    pe = once["family_law_autonomy_scores"]["polygamy_exists"]
    assert pe["score"] == pytest.approx(0.1)
    assert pe["raw_score"] == 0.9 and pe["inverted"] is True
    assert once["family_law_autonomy_scores"]["lifelong_monogamy"] == {"score": 0.8}
    twice = km.apply_polarity(once)
    assert twice["family_law_autonomy_scores"]["polygamy_exists"]["score"] == pytest.approx(0.1)


@pytest.mark.unit
def test_metrics_apply_polarity_before_averaging():
    """Średnia indeksu rodziny liczona po odwróceniu: poligamia 0.9 (obecna) + monogamia 0.1 → 0.1, nie 0.5."""
    res = analyzer.calculate_koneczny_metrics({"family_law_autonomy_scores": {
        "polygamy_exists": {"score": 0.9}, "lifelong_monogamy": {"score": 0.1}}})
    assert res["family_law_autonomy_score"] == pytest.approx(0.1)


@pytest.mark.unit
def test_classifier_answer_from_text_wins_over_indices():
    res = analyzer.apply_koneczny_classifier({"sacrality_score": 0.95}, _llm({
        "religion_governs_all_law": "no", "forces_supremacy": "physical", "public_law_separate": "no", "camp_order": "camp"}))
    assert res["civ_key"] == "turanian"
    assert res["mantis_gates"][0]["origin"] == "text"
    assert res["mantis_gates"][0]["answer_label"] == "nie"


@pytest.mark.unit
def test_negatywny_no_data_is_undetermined_not_latin():
    res = analyzer.apply_koneczny_classifier({}, None)
    assert res["civ_key"] == "undetermined"
    assert all(s["pct"] is None for s in res["civ_similarity"])


@pytest.mark.unit
def test_generalia_needs_four_of_seven():
    assert km.generalia([1, 1, 1, -1, -1, -1, -1])["series"] == "no_data"
    assert km.generalia([1, 1, 1, 1, 1, 1, 1])["series"] == "personalist"
    assert km.generalia([0, 0, 0, 0, -1, -1, -1])["series"] == "collectivist"


@pytest.mark.unit
def test_quincunx_needs_four_of_five():
    assert km.quincunx({"good": 0.8, "truth": 0.8, "beauty": 0.8})["enough"] is False


@pytest.mark.unit
def test_model_json_and_js_bundle_in_sync():
    """Jedno źródło reguł: dane w konecznyModel.js muszą odpowiadać shared/koneczny_model.json."""
    r = subprocess.run([sys.executable, str(ROOT / "scripts/sync_koneczny_model.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


@pytest.mark.unit
def test_facts_prompt_lists_all_questions_with_sources():
    txt = km.facts_prompt_list()
    for f in km.MODEL["facts"]:
        assert f["id"] in txt
