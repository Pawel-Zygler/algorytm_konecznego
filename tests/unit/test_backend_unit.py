import json
import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend import analyzer
from backend.analyzer import calculate_koneczny_metrics, get_indices_context

client = TestClient(app)

def test_fastapi_health_endpoint():
    """Test 1: GET /api/health endpoint returns 200 OK."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data.get("status") == "ok"

def test_indices_context_loader():
    """Test 2: Verify index files are cached and loaded into memory."""
    context = get_indices_context()
    assert isinstance(context, str)
    assert len(context) > 100

def test_calculate_koneczny_metrics_math():
    """Test 3: Math averaging for scores and handling of missing (-1.0) values."""
    mock_llm_data = {
        "conscience_status_scores": {
            "no_statutory_morality_only": {"score": 1.0, "explanation": "Test explanation", "news_examples": ["Ex 1", "Ex 2", "Ex 3"]},
            "conscience_as_supreme_judge": {"score": 0.8, "explanation": "Test explanation", "news_examples": ["Ex 1", "Ex 2", "Ex 3"]},
            "missing_indicator": {"score": -1.0, "explanation": "No data", "news_examples": []}
        }
    }
    result = calculate_koneczny_metrics(mock_llm_data)
    assert result["conscience_autonomous_score"] == 0.9

def test_duty_source_and_motivation_scores():
    """Test 4: Duty Source & Motivation score calculations."""
    mock_llm_data = {
        "duty_source_scores": {
            "ethics_over_law": {"score": 1.0},
            "voluntary_action": {"score": 0.8}
        },
        "motivation_scores": {
            "truth_for_truth_sake": {"score": 0.9},
            "altruistic_faith": {"score": 0.7}
        }
    }
    result = calculate_koneczny_metrics(mock_llm_data)
    assert result["duty_source_personalistic_score"] == 0.9
    assert result["motivation_altruism_score"] == 0.8

def test_justice_nature_scores():
    """Test 5: Justice Nature score calculation."""
    mock_llm_data = {
        "justice_nature_scores": {
            "equity_over_letter": {"score": 1.0},
            "judge_conscience_role": {"score": 0.8}
        }
    }
    result = calculate_koneczny_metrics(mock_llm_data)
    assert result["justice_equity_score"] == 0.9

def test_generalia_coherence_and_poisonous_mixture_alert():
    """Test 6: Generalia 7 ethical unknowns coherence score and poisonous mixture alert."""
    # Test Personalistic dominance (sum >= 6.0)
    mock_llm_personalistic = {
        "generalia_scores": {f"gen_{i}": {"score": 1.0} for i in range(7)}
    }
    res_pers = calculate_koneczny_metrics(mock_llm_personalistic)
    assert res_pers["ethical_coherence_score"] == 7.0
    assert res_pers["mixture_alert"] is False
    assert "Personalistycznego" in res_pers["generalia_diagnosis"]

    # Test Poisonous Mixture Alert (sum between 2.5 and 5.5)
    mock_llm_mixture = {
        "generalia_scores": {
            "gen_0": {"score": 1.0},
            "gen_1": {"score": 1.0},
            "gen_2": {"score": 1.0},
            "gen_3": {"score": 1.0},
            "gen_4": {"score": 0.0},
            "gen_5": {"score": 0.0},
            "gen_6": {"score": 0.0}
        }
    }
    res_mix = calculate_koneczny_metrics(mock_llm_mixture)
    assert res_mix["ethical_coherence_score"] == 4.0
    assert res_mix["mixture_alert"] is True
    assert "mieszanka cywilizacyjna" in res_mix["generalia_diagnosis"]

def test_spirit_supremacy_aggregation():
    """Test 7: Spirit Supremacy score aggregation across 12 sub-indices."""
    mock_llm_data = {
        "legal_dualism_scores": {"ind1": {"score": 1.0}},
        "law_source_pluralism_scores": {"ind1": {"score": 0.8}},
        "aposteriori_apriori_scores": {"ind1": {"score": 0.9}},
        "organism_mechanism_scores": {"ind1": {"score": 0.7}},
        "personalism_scores": {"ind1": {"score": 1.0}},
        "family_law_autonomy_scores": {"ind1": {"score": 0.8}},
        "church_independence_scores": {"ind1": {"score": 0.9}},
        "property_rights_stability_scores": {"ind1": {"score": 0.7}},
        "inheritance_continuity_scores": {"ind1": {"score": 1.0}},
        "morality_supremacy_scores": {"ind1": {"score": 0.8}},
        "public_morality_totality_scores": {"ind1": {"score": 0.9}},
        "administrative_responsibility_scores": {"ind1": {"score": 0.7}}
    }
    result = calculate_koneczny_metrics(mock_llm_data)
    assert result["spirit_supremacy_score"] == 0.85

def test_unchecked_generalia_returns_negative_coherence():
    """Test 8: Unchecked/Missing generalia returns -1.0 for ethical_coherence_score."""
    mock_empty = {}
    result = calculate_koneczny_metrics(mock_empty)
    assert result["ethical_coherence_score"] == -1.0
    assert result["generalia_diagnosis"] == "Brak danych generaliów"

def test_quincunx_hegemony_penalty():
    """Test 9: Kara za brak prymatu Dobra, gdy Dobro jest niższe od sfer materialnych (bez sprzeczności)."""
    mock_data = {
        "morality_supremacy_scores": {"ind1": {"score": 0.5}},  # Dobro = 0.5 (bez sprzeczności: > 0.2)
        "truth_science_scores": {"ind1": {"score": 0.9}},
        "health_scores": {"ind1": {"score": 0.8}},
        "work_ethos_scores": {"ind1": {"score": 0.9}},
        "beauty_art_scores": {"ind1": {"score": 0.8}}
    }
    result = calculate_koneczny_metrics(mock_data)
    assert result["quincunx_categories"]["good"] == 0.5
    assert "zwichnięcie Pięciomianu" in result["quincunx_diagnosis"]


def test_quincunx_contradiction_penalty_2_0():
    """2.0: sfera ≤ 0.2 przy innej ≥ 0.6 to sprzeczność (Prawa dziejowe, s. 163), nazwana po polsku."""
    mock_data = {
        "morality_supremacy_scores": {"ind1": {"score": 0.2}},
        "truth_science_scores": {"ind1": {"score": 0.9}},
        "health_scores": {"ind1": {"score": 0.8}},
        "work_ethos_scores": {"ind1": {"score": 0.9}},
        "beauty_art_scores": {"ind1": {"score": 0.8}}
    }
    result = calculate_koneczny_metrics(mock_data)
    assert "sprzeczność w sferze Dobro" in result["quincunx_diagnosis"]

def test_analysis_history_persistence():
    """Test 10: Verify saving analysis runs and calculating cumulative historical averages."""
    from backend import history
    test_url = "https://pl.wikipedia.org/wiki/Test_Konecznego"
    
    # Save first run with Quincunx = 0.70
    mock_res_1 = {"quincunx_coherence_score": 0.70, "ethical_coherence_score": 5.0}
    history.save_analysis(test_url, "Test Title", mock_res_1)
    
    # Save second run with Quincunx = 0.90
    mock_res_2 = {"quincunx_coherence_score": 0.90, "ethical_coherence_score": 6.0}
    history.save_analysis(test_url, "Test Title", mock_res_2)
    
    runs = history.get_history_for_url(test_url)
    assert len(runs) >= 2
    
    stats = history.get_history_stats_for_url(test_url)
    assert stats["total_runs"] >= 2
    assert stats["avg_quincunx"] == 0.80  # (0.70 + 0.90) / 2

def test_ollama_prompt_sample_text_preservation(monkeypatch):
    """Test 13: Verify call_ollama_api preserves sample text and extracts TEKST DO ANALIZY."""
    from backend.analyzer import call_ollama_api

    captured_payload = {}
    def mock_post(url, json=None, timeout=None):
        captured_payload["prompt"] = json.get("prompt")
        class MockResponse:
            status_code = 200
            def json(self):
                return {"response": '{"sacrality_law": {"score": 0.9}}'}
        return MockResponse()

    def mock_installed_models(host):
        return ["glm4:latest"]

    monkeypatch.setattr("requests.post", mock_post)
    monkeypatch.setattr("backend.analyzer.get_installed_ollama_models", mock_installed_models)

    long_prompt = "Kontekst RAG: " + ("A" * 5000) + "\nTEKST DO ANALIZY:\nUnikalny tekst polski do analizy."
    res = call_ollama_api(long_prompt, "System instruction", "ollama:glm4")
    assert res == '{"sacrality_law": {"score": 0.9}}'
    assert "Unikalny tekst polski do analizy" in captured_payload["prompt"]

def test_analyze_sample_lite_mock(monkeypatch):
    """Test 14: Verify analyze_sample_lite calls analyze_sample with existing core indices."""
    from backend import analyzer

    captured_indices = []
    def mock_analyze_sample(text, api_key=None, target_indices=None):
        captured_indices.extend(target_indices or [])
        return {
            "sacrality_score": 0.1,
            "spirit_supremacy_score": 0.95,
            "ethical_coherence_score": 7.0,
            "quincunx_coherence_score": 0.85
        }

    monkeypatch.setattr("backend.analyzer.analyze_sample", mock_analyze_sample)

    res = analyzer.analyze_sample_lite("Przykładowy tekst o prawie prywatnym.", api_key="test_key")
    assert res["mode"] == "lite"
    assert res["sacrality_score"] == 0.1
    assert res["spirit_supremacy_score"] == 0.95
    assert captured_indices == ["sacrality", "dualism", "aposteriori", "family", "church", "generalia", "quincunx"]

def test_fastapi_lite_endpoint_mock(monkeypatch):
    """Test 15: Verify /api/analyze/lite endpoint returns 200 OK and Lite schema."""
    def mock_analyze_sample_lite(text, api_key=None):
        return {
            "mode": "lite",
            "sacrality_score": 0.0,
            "spirit_supremacy_score": 0.9,
            "primary_civilization": "Łacińska",
            "civilization_diagnosis": "Cywilizacja Łacińska",
            "explanation": "Test",
            "raw_ratings": {}
        }

    monkeypatch.setattr("backend.analyzer.analyze_sample_lite", mock_analyze_sample_lite)

    response = client.post("/api/analyze/lite", json={"text": "Testowe prawo prywatne", "api_key": "test_key"})
    assert response.status_code == 200
    data = response.json()
    assert data["mode"] == "lite"
    assert data["primary_civilization"] == "Łacińska"

def test_blacklisted_model_404_skipped(monkeypatch):
    """Test 16: Verify 404 models are blacklisted in _DISABLED_GEMINI_MODELS and skipped on future requests."""
    from backend import analyzer, config

    analyzer.reset_disabled_gemini_models()
    requested_urls = []

    def mock_post(url, headers=None, json=None, timeout=None):
        requested_urls.append(url)
        class MockResp:
            def json(self): return {}
        # First model returns 404
        if "gemini-3.6-flash" in url:
            MockResp.status_code = 404
            MockResp.text = "Model no longer available"
        else:
            MockResp.status_code = 200
            MockResp.text = "OK"
            def json_ok(self):
                return {
                    "candidates": [{
                        "content": {"parts": [{"text": '{"sacrality_score": 0.0, "personalism_dualism_score": 0.9, "public_law_monism_score": 0.1, "family_law_emancipation_score": 0.9, "primary_civilization": "Łacińska", "civilization_diagnosis": "OK", "explanation": "OK"}'}]}
                    }]
                }
            MockResp.json = json_ok
        return MockResp()

    monkeypatch.setattr("requests.post", mock_post)

    # First call triggers 404 on gemini-3.6-flash and blacklists it
    res1 = analyzer.call_gemini_api("test", "sys", "key1", {})
    assert "gemini-3.6-flash" in analyzer._DISABLED_GEMINI_MODELS
    assert len([u for u in requested_urls if "gemini-3.6-flash" in u]) == 1

    # Second call should skip gemini-3.6-flash completely
    requested_urls.clear()
    res2 = analyzer.call_gemini_api("test", "sys", "key1", {})
    assert len([u for u in requested_urls if "gemini-3.6-flash" in u]) == 0

def _facts(**answers):
    """Odpowiedzi modelu na pytania o fakty (format zadania koneczny_facts)."""
    return {k: {"answer": v, "evidence_quotes": [], "explanation": ""} for k, v in answers.items()}

def test_analyze_sample_jmantis(monkeypatch):
    """Test 17: Mantis pyta 6 indeksów + pytania o fakty i klasyfikuje kluczem Konecznego (s. 234)."""
    captured_indices = []
    def mock_analyze_sample(text, api_key=None, target_indices=None):
        captured_indices.extend(target_indices or [])
        return {
            "sacrality_score": 0.05,
            "legal_dualism_score": 0.90,
            "raw_ratings": {"koneczny_facts": _facts(
                religion_governs_all_law="no", forces_supremacy="spiritual", family_emancipation="yes",
                public_law_separate="yes", public_law_under_ethics="yes")},
        }

    monkeypatch.setattr("backend.analyzer.analyze_sample", mock_analyze_sample)

    res = analyzer.analyze_sample_jmantis("Tekst o personalizmie i prawie prywatnym.", api_key="test_key")
    assert res["mode"] == "jmantis"
    assert captured_indices == ["sacrality", "dualism", "church", "conscience_status", "personalism", "public_morality"]
    assert res["civ_key"] == "latin"
    assert res["primary_civilization"] == "Łacińska"
    assert res["mantis_gates"][0]["gate"] == 1
    assert res["mantis_gates"][0]["name"].startswith("Krok 1: ")
    assert res["mantis_gates"][0]["origin"] == "text"

def test_fastapi_mantis_endpoints_mock(monkeypatch):
    """Test 18: Verify /api/analyze/mantis and /api/analyze/jmantis endpoints."""
    def mock_analyze_sample_jmantis(text, api_key=None):
        return {
            "mode": "jmantis",
            "sacrality_score": 0.1,
            "spirit_supremacy_score": 0.85,
            "legal_dualism_score": 0.90,
            "primary_civilization": "Łacińska",
            "civilization_diagnosis": "Cywilizacja Łacińska",
            "explanation": "Test",
            "mantis_gates": [{"gate": 1, "name": "Bramka 1", "decision": "Świeckość"}],
            "raw_ratings": {}
        }

    monkeypatch.setattr("backend.analyzer.analyze_sample_jmantis", mock_analyze_sample_jmantis)

    res1 = client.post("/api/analyze/mantis", json={"text": "Testowy tekst Mantis", "api_key": "test_key"})
    assert res1.status_code == 200
    assert res1.json()["mode"] == "jmantis"
    assert res1.json()["primary_civilization"] == "Łacińska"
    assert len(res1.json()["mantis_gates"]) == 1

    res2 = client.post("/api/analyze/jmantis", json={"text": "Testowy tekst jMantis", "api_key": "test_key"})
    assert res2.status_code == 200
    assert res2.json()["mode"] == "jmantis"

def test_analyze_sample_jmantis_taliban(monkeypatch):
    """Test 19 (2.0): bez odpowiedzi o wariant sakralny i przy wysokiej sakralności → wariant nierozstrzygnięty,
    a nie arabska: arabska jest niesakralna (O wielości cywilizacji, s. 208, 234)."""
    def mock_analyze_sample(text, api_key=None, target_indices=None):
        return {
            "sacrality_score": 0.95,
            "legal_dualism_score": 0.05,
            "church_independence_score": 0.05,
            "conscience_status_score": 0.05,
            "personalism_score": 0.05,
            "public_morality_totality_score": 0.05
        }

    monkeypatch.setattr("backend.analyzer.analyze_sample", mock_analyze_sample)

    res = analyzer.analyze_sample_jmantis("Talibowie wprowadzają prawo szariatu w Afganistanie.", api_key="test_key")
    assert res["mode"] == "jmantis"
    assert res["civ_key"] == "sacral"
    assert res["primary_civilization"] == "Sakralna (wariant nierozstrzygnięty)"
    assert res["mantis_gates"][0]["gate"] == 1
    assert res["mantis_gates"][0]["origin"] == "indices"


def test_analyze_sample_jmantis_arab_non_sacral(monkeypatch):
    """2.0: arabska = niesakralna, siły fizyczne → prawo prywatne → ustrój społeczny → poligamia (s. 234)."""
    def mock_analyze_sample(text, api_key=None, target_indices=None):
        return {"sacrality_score": 0.6, "raw_ratings": {"koneczny_facts": _facts(
            religion_governs_all_law="partly", forces_supremacy="physical", public_law_separate="no",
            camp_order="social", marriage_form="polygamy")}}

    monkeypatch.setattr("backend.analyzer.analyze_sample", mock_analyze_sample)
    res = analyzer.analyze_sample_jmantis("Tekst.", api_key="test_key")
    assert res["civ_key"] == "arab"
    assert res["primary_civilization"] == "Arabska"
    assert [g["fact"] for g in res["mantis_gates"]][-1] == "marriage_form"

def test_analyze_sample_jmantis_chinese(monkeypatch):
    """Test 20 (2.0): chińska = prawo prywatne + ustrój społeczny + półpoligamia (s. 234, 237)."""
    def mock_analyze_sample(text, api_key=None, target_indices=None):
        return {"sacrality_score": 0.05, "raw_ratings": {"koneczny_facts": _facts(
            religion_governs_all_law="no", forces_supremacy="physical", public_law_separate="no",
            camp_order="social", marriage_form="half_polygamy")}}

    monkeypatch.setattr("backend.analyzer.analyze_sample", mock_analyze_sample)

    res = analyzer.analyze_sample_jmantis("Tekst o konfucjanizmie, kulcie przodków i etykiecie Li w Chinach.", api_key="test_key")
    assert res["mode"] == "jmantis"
    assert res["civ_key"] == "chinese"
    assert "Chińska" in res["primary_civilization"]
    assert len(res["mantis_gates"]) == 5
    assert res["classification"]["status"] == "determined"

def test_pdf_download_headers_and_parsing(monkeypatch):
    """Test 21: Verify PDF download uses browser headers and parses extracted text."""
    import fitz
    import requests

    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((50, 72), "Projekt ustawy z druku sejmowego.")
    pdf_bytes = doc.tobytes()

    captured_headers = {}

    class MockResponse:
        status_code = 200
        content = pdf_bytes
        def raise_for_status(self):
            pass

    def mock_session_get(self, url, **kwargs):
        captured_headers.update(dict(self.headers))
        return MockResponse()

    monkeypatch.setattr(requests.Session, "get", mock_session_get)

    def mock_analyze_sample_lite(text, api_key=None):
        assert "Projekt ustawy" in text
        return {
            "mode": "lite",
            "sacrality_score": 0.0,
            "spirit_supremacy_score": 0.8,
            "primary_civilization": "Łacińska",
            "raw_ratings": {}
        }

    monkeypatch.setattr(analyzer, "analyze_sample_lite", mock_analyze_sample_lite)

    response = client.post("/api/analyze", json={
        "pdf_url": "https://orka.sejm.gov.pl/Druki10ka.nsf/0/7C7FD6F6C20FF209C1258E5100241710/%24File/3003.pdf",
        "api_key": "test_key",
        "mode": "lite"
    })

    assert response.status_code == 200
    assert "User-Agent" in captured_headers
    assert "Mozilla" in captured_headers["User-Agent"]
    assert "Accept" in captured_headers

def test_pdf_download_empty_error(monkeypatch):
    """Test 22: Verify empty PDF or scan without OCR returns 400 with helpful message."""
    import fitz
    import requests

    doc = fitz.open()
    doc.new_page()  # Empty page
    pdf_bytes = doc.tobytes()

    class MockResponse:
        status_code = 200
        content = pdf_bytes
        def raise_for_status(self):
            pass

    def mock_session_get(self, url, **kwargs):
        return MockResponse()

    monkeypatch.setattr(requests.Session, "get", mock_session_get)

    response = client.post("/api/analyze", json={
        "pdf_url": "https://example.com/empty.pdf",
        "api_key": "test_key",
        "mode": "lite"
    })

    assert response.status_code == 400
    assert "warstwy tekstowej" in response.json()["detail"]










