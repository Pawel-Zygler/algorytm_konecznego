"""
Testy kontraktu API (ISTQB: analiza wartości brzegowych wejścia) dla /api/analyze.

Tabela decyzyjna klasyfikatora przeniesiona do tests/unit/test_koneczny_model.py (wersja 2.0:
klucz Konecznego, O wielości cywilizacji, Kraków 1935, s. 234 — wspólne przypadki z wtyczką).
"""

import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend import analyzer

client = TestClient(app)


class TestApiContractBVA:
    """Tests input contract boundaries (BVA) for FastAPI endpoint /api/analyze."""

    @pytest.mark.unit
    def test_empty_request_body_returns_400(self):
        """BVA (Empty input): Request with neither text, url, nor pdf_url must fail with 400 Bad Request."""
        response = client.post("/api/analyze", json={})
        assert response.status_code == 400
        assert "nie może być pusty" in response.json().get("detail", "")

    @pytest.mark.unit
    def test_blank_whitespace_text_returns_400(self):
        """BVA (Whitespace-only text): Request with '   ' must return 400."""
        response = client.post("/api/analyze", json={"text": "   \n\t  "})
        assert response.status_code == 400
        assert "nie może być pusty" in response.json().get("detail", "")

    @pytest.mark.unit
    def test_missing_api_key_returns_401(self, monkeypatch):
        """Security/Contract: When no GEMINI_API_KEY exists in env/request, returns 401 Unauthorized."""
        monkeypatch.setenv("GEMINI_API_KEY", "")
        monkeypatch.setattr(analyzer.config, "GEMINI_API_KEY", "")
        response = client.post("/api/analyze", json={"text": "Krótki tekst testowy", "api_key": ""})
        assert response.status_code == 401
        assert "Brak klucza API Gemini" in response.json().get("detail", "")
