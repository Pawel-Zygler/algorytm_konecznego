import json
import os
import shutil
import subprocess
import tempfile

import pytest

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EXT_DIR = os.path.join(REPO_ROOT, "extension")


def _run_node_esm(js_code: str) -> dict:
    """Runs an ES module test script against extension JS files in a temporary ESM directory."""
    tmp_dir = tempfile.mkdtemp(prefix="koneczny_js_test_")
    try:
        services_dst = os.path.join(tmp_dir, "services")
        shutil.copytree(os.path.join(EXT_DIR, "services"), services_dst)
        shutil.copy2(os.path.join(EXT_DIR, "background.js"), os.path.join(tmp_dir, "background.js"))
        with open(os.path.join(tmp_dir, "package.json"), "w", encoding="utf-8") as f:
            json.dump({"type": "module"}, f)

        script_path = os.path.join(tmp_dir, "runner.mjs")
        with open(script_path, "w", encoding="utf-8") as f:
            f.write(js_code)

        proc = subprocess.run(
            ["node", script_path],
            capture_output=True,
            text=True,
            check=False,
        )
        assert proc.returncode == 0, f"Node test failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}"
        last_line = proc.stdout.strip().splitlines()[-1]
        return json.loads(last_line)
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@pytest.mark.unit
def test_gemini_client_models_and_pdf_handling():
    gemini_client_path = os.path.join(EXT_DIR, "services", "geminiClient.js")
    with open(gemini_client_path, "r", encoding="utf-8") as f:
        src = f.read()
    assert "gemini-1.5-flash" not in src
    assert "gemini-3.6-flash" in src

    js_out = _run_node_esm("""
import { fetchPdfAsPart } from './services/geminiClient.js';

// Mock small PDF (<= 12 MB) -> inlineData
globalThis.fetch = async () => ({
  ok: true,
  arrayBuffer: async () => new Uint8Array([37, 80, 68, 70]).buffer, // %PDF
});
const smallPart = await fetchPdfAsPart('https://example.com/small.pdf', 'test-key');

// Mock large PDF (> 12 MB) -> Gemini Files API upload
let uploadCalled = false;
globalThis.fetch = async (url) => {
  if (url.includes('/upload/v1beta/files')) {
    uploadCalled = true;
    return {
      ok: true,
      json: async () => ({ file: { uri: 'https://generativelanguage.googleapis.com/v1beta/files/abc123' } }),
    };
  }
  return {
    ok: true,
    arrayBuffer: async () => new Uint8Array(13 * 1024 * 1024).buffer,
  };
};
const largePart = await fetchPdfAsPart('https://example.com/large.pdf', 'test-key');

console.log(JSON.stringify({ smallPart, largePart, uploadCalled }));
""")

    assert js_out["smallPart"]["inlineData"]["mimeType"] == "application/pdf"
    assert js_out["smallPart"]["inlineData"]["data"] == "JVBERg=="
    assert js_out["uploadCalled"] is True
    assert js_out["largePart"]["fileData"]["mimeType"] == "application/pdf"
    assert js_out["largePart"]["fileData"]["fileUri"].endswith("/files/abc123")


@pytest.mark.unit
def test_background_service_worker_handles_pdf_analysis_v3_only():
    """Service worker: PDF → wyłącznie zapytania v3 do Gemini → werdykt klasyfikatora v3; dawne ustawienia usunięte."""
    js_out = _run_node_esm("""
let listener = null;
const store = { apiKey: 'AIzaTestKey', modelVersion: 'v2', analysisMode: 'mantis', selectedIndices: ['sacrality'], koneczny_history: {} };
globalThis.chrome = {
  runtime: {
    onMessage: {
      addListener(fn) { listener = fn; },
    },
  },
  storage: {
    local: {
      get(keys, cb) { cb(Object.fromEntries(keys.filter((k) => k in store).map((k) => [k, store[k]]))); },
      set(obj, cb) { Object.assign(store, obj); if (cb) cb(); },
      remove(keys, cb) { [].concat(keys).forEach((k) => delete store[k]); if (cb) cb(); },
    },
  },
};

const requests = [];
globalThis.fetch = async (url, init) => {
  if (url.endsWith('.pdf')) {
    return {
      ok: true,
      arrayBuffer: async () => new Uint8Array([37, 80, 68, 70]).buffer,
    };
  }
  const body = JSON.parse(init.body);
  const keys = Object.keys(body.generationConfig.responseSchema.properties);
  requests.push(keys);
  const out = {};
  for (const k of keys) out[k] = { odp: k === 'TP_01' ? 'T' : '?', cytat: k === 'TP_01' ? 'jedna żona' : '', strona: '1' };
  return {
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }),
  };
};

await import('./background.js');
await new Promise((r) => setTimeout(r, 0));

const response = await new Promise((resolve) => {
  listener(
    {
      action: 'ANALYZE_TEXT',
      apiKey: 'AIzaTestKey',
      payload: { pdf_url: 'https://orka.sejm.gov.pl/Druk/3003.pdf', url: 'https://orka.sejm.gov.pl/Druk/3003.pdf', title: 'Druk nr 3003' },
    },
    {},
    resolve
  );
});

console.log(JSON.stringify({ response, requests, storeKeys: Object.keys(store).sort() }));
""")

    res = js_out["response"]
    assert res["ok"] is True
    data = res["data"]
    assert data["analyzed_via"] == "chrome-direct"
    assert data["title"] == "Druk nr 3003"
    v3 = data["v3"]
    assert v3["result"]["key"] in {"latin", "byzantine", "turanian", "jewish", "brahmin", "arab", "chinese", "mixed", "undetermined"}
    assert any("PDF" in n for n in v3["result"]["notes"])
    assert v3["answers"]["TP-01"]["odp"] == "T"
    # tylko zapytania v3: 7 porcji, klucze schematu to identyfikatory stwierdzeń macierzy
    assert len(js_out["requests"]) == 7
    keys = [k for r in js_out["requests"] for k in r]
    assert len(set(keys)) == 131
    assert all(len(k) == 5 and k[2] == "_" and k[:2].isupper() and k[3:].isdigit() for k in keys)
    # negatywny: brak pól dawnego silnika w wyniku
    for old in ("primary_civilization", "raw_ratings", "mantis_gates", "quincunx_coherence_score", "history_stats", "model_version"):
        assert old not in data
    # dawne ustawienia usunięte przy starcie service workera, klucz API zostaje
    assert js_out["storeKeys"] == ["apiKey"]


@pytest.mark.unit
def test_background_rejects_too_short_text():
    js_out = _run_node_esm("""
let listener = null;
globalThis.chrome = { runtime: { onMessage: { addListener(fn) { listener = fn; } } } };
let calls = 0;
globalThis.fetch = async () => { calls++; throw new Error('nie powinno być zapytania'); };
await import('./background.js');
const response = await new Promise((resolve) => {
  listener({ action: 'ANALYZE_TEXT', apiKey: 'k', payload: { text: 'za krótko', url: 'https://a', title: 't' } }, {}, resolve);
});
console.log(JSON.stringify({ response, calls }));
""")
    assert js_out["response"]["ok"] is False
    assert "Niewystarczająca" in js_out["response"]["error"]
    assert js_out["calls"] == 0
