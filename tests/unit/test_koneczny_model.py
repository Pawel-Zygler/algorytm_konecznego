"""
Algorytm Konecznego 2.0 — zgodność danych modelu.

Reguły klasyfikacji (shared/koneczny_model.json) są osadzone w extension/services/konecznyModel.js;
logikę sprawdza Playwright (tests/pw/unit/konecznyModel.unit.spec.ts, przypadki z tests/fixtures/koneczny_model_cases.json).
"""
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]


@pytest.mark.unit
def test_model_json_and_js_bundle_in_sync():
    """Jedno źródło reguł: dane w konecznyModel.js muszą odpowiadać shared/koneczny_model.json."""
    r = subprocess.run([sys.executable, str(ROOT / "scripts/sync_koneczny_model.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
