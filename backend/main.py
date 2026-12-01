import os
import logging
from fastapi import FastAPI, HTTPException, Header, BackgroundTasks
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any
import requests
import fitz
import io
from backend.logging_config import setup_logging, get_uvicorn_log_config
from backend import analyzer
from backend import rag
from backend import history

# Initialize timestamped logging
setup_logging()
logger = logging.getLogger("backend.main")

app = FastAPI(
    title="Algorytm Konecznego API",
    description="Backend do analizy cywilizacyjnej próbek tekstowych według metody Feliksa Konecznego.",
    version="1.0.0"
)

# Enable CORS for Chrome Extension requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    """Warm up ChromaDB collection and ensure logging with timestamps on startup."""
    setup_logging()
    try:
        rag.get_chroma_collection()
        status = rag.get_index_status()
        logger.info(f"RAG gotowy: {status.get('indexed_files', 0)} plików, {status.get('total_chunks', 0)} fragmentów")
    except Exception as e:
        logger.warning(f"RAG startup warning: {e}")

class AnalysisRequest(BaseModel):
    text: Optional[str] = None
    pdf_url: Optional[str] = None
    url: Optional[str] = None
    title: Optional[str] = None
    api_key: Optional[str] = None
    target_indices: Optional[list[str]] = None
    mode: Optional[str] = None  # "jmantis", "lite" or "full"

class AnalysisResponse(BaseModel):
    # Pozostałe pola wyniku (generalia, Quincunx, czas itd.) przechodzą bez zmian.
    model_config = ConfigDict(extra="allow")

    sacrality_score: float
    spirit_supremacy_score: float = 0.0
    legal_dualism_score: float = 0.0
    law_source_pluralism_score: float = 0.0
    aposteriori_apriori_score: float = 0.0
    organism_mechanism_score: float = 0.0
    personalism_score: float = 0.0
    family_law_autonomy_score: float = 0.0
    church_independence_score: float = 0.0
    property_rights_stability_score: float = 0.0
    inheritance_continuity_score: float = 0.0
    morality_supremacy_score: float = 0.0
    public_morality_totality_score: float = 0.0
    administrative_responsibility_score: float = 0.0
    mode: Optional[str] = "full"
    primary_civilization: Optional[str] = None
    civilization_diagnosis: Optional[str] = None
    explanation: Optional[str] = None
    mantis_gates: Optional[list[Dict[str, Any]]] = None
    # Wersja 2.0: klasyfikator według klucza Konecznego (O wielości cywilizacji, s. 234)
    civ_key: Optional[str] = None
    classification: Optional[Dict[str, Any]] = None
    koneczny_facts_resolved: Optional[Dict[str, Any]] = None
    civ_similarity: Optional[list[Dict[str, Any]]] = None
    development_stage: Optional[Dict[str, Any]] = None
    dashboard_rows: Optional[Dict[str, Any]] = None
    time_stage: Optional[str] = None
    raw_ratings: Dict[str, Any] = {}
    history_stats: Dict[str, Any] = {}
    source_text: Optional[str] = None

BROWSER_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,*/*;q=0.8",
    "Accept-Language": "pl,en-US;q=0.7,en;q=0.3",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Sec-Fetch-User": "?1",
}

@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_text(request: AnalysisRequest, x_gemini_api_key: Optional[str] = Header(None)):
    text_to_analyze = ""
    
    if request.pdf_url:
        try:
            session = requests.Session()
            session.headers.update(BROWSER_HEADERS)
            res = session.get(request.pdf_url, timeout=30)
            res.raise_for_status()
            doc = fitz.open(stream=res.content, filetype="pdf")
            extracted = []
            for page in doc[:15]:  # read up to 15 pages
                extracted.append(page.get_text())
            text_to_analyze = "\n".join(extracted)
        except Exception as e:
            logger.warning(f"Błąd pobierania PDF z {request.pdf_url}: {e}")
            raise HTTPException(status_code=400, detail=f"Błąd pobierania PDF: {str(e)}")
    elif request.text:
        text_to_analyze = request.text
        
    if not text_to_analyze.strip():
        if request.pdf_url:
            raise HTTPException(
                status_code=400,
                detail="Pobrano plik PDF, lecz nie znaleziono w nim warstwy tekstowej (dokument może być skanem/obrazem bez OCR) lub jest pusty."
            )
        raise HTTPException(status_code=400, detail="Tekst wejściowy nie może być pusty.")
        
    req_key = (request.api_key or "").strip()
    hdr_key = (x_gemini_api_key or "").strip()
    env_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    
    api_key = req_key or hdr_key or env_key
    
    if not api_key:
        raise HTTPException(
            status_code=401, 
            detail="Brak klucza API Gemini. Przekaż go w polu 'api_key' żądania, nagłówku 'X-Gemini-API-Key' lub ustaw zmienną środowiskową GEMINI_API_KEY w serwerze."
        )
        
    try:
        req_mode = (request.mode or "").lower()
        if req_mode in ["jmantis", "mantis"]:
            result = analyzer.analyze_sample_jmantis(text_to_analyze, api_key=api_key)
            result["mode"] = "jmantis"
        elif req_mode == "full" or (not req_mode and request.target_indices and len(request.target_indices) > 0):
            result = analyzer.analyze_sample(text_to_analyze, api_key=api_key, target_indices=request.target_indices,
                                             include_facts=not (request.target_indices and len(request.target_indices) > 0))
            result["mode"] = "full"
        else:
            result = analyzer.analyze_sample_lite(text_to_analyze, api_key=api_key)
        
        target_url = request.url or request.pdf_url
        if target_url:
            history.save_analysis(target_url, request.title, result)
            stats = history.get_history_stats_for_url(target_url)
            result["history_stats"] = stats
        result["source_text"] = text_to_analyze
            
        return result
    except Exception as e:
        logger.exception(f"Błąd podczas analizy: {e}")
        err_msg = str(e)
        if any(keyword in err_msg for keyword in ["429", "RESOURCE_EXHAUSTED", "Quota exceeded", "rate limit", "QuotaExceeded"]):
            raise HTTPException(
                status_code=429,
                detail="⚠️ Przekroczono limit zapytań Gemini API (Quota Exceeded / 429). Darmowy limit został tymczasowo wyczerpany. Poczekaj około 30–60 sekund i spróbuj ponownie."
            )
        raise HTTPException(status_code=500, detail=f"Błąd analizy: {err_msg}")

@app.post("/api/analyze/mantis", response_model=AnalysisResponse)
@app.post("/api/analyze/jmantis", response_model=AnalysisResponse)
async def analyze_text_mantis(request: AnalysisRequest, x_gemini_api_key: Optional[str] = Header(None)):
    request.mode = "jmantis"
    return await analyze_text(request, x_gemini_api_key=x_gemini_api_key)

@app.post("/api/analyze/lite", response_model=AnalysisResponse)
async def analyze_text_lite(request: AnalysisRequest, x_gemini_api_key: Optional[str] = Header(None)):
    request.mode = "lite"
    return await analyze_text(request, x_gemini_api_key=x_gemini_api_key)

@app.get("/api/history")
async def get_url_history(url: str):
    """Retrieve historical analysis runs and cumulative statistics for a given URL."""
    items = history.get_history_for_url(url)
    stats = history.get_history_stats_for_url(url)
    return {"url": url, "history": items, "stats": stats}

@app.get("/api/history/sources")
async def get_analyzed_sources(limit: int = 50):
    """Retrieve all previously analyzed unique sources."""
    sources = history.get_all_sources(limit)
    return {"sources": sources}

@app.get("/api/health")
async def health_check():
    rag_status = rag.get_index_status()
    return {
        "status": "ok",
        "indices_count": len(os.listdir(analyzer.config.INDICES_DIR)) if os.path.exists(analyzer.config.INDICES_DIR) else 0,
        "rag_indexed_files": rag_status.get("indexed_files", 0),
        "rag_total_chunks": rag_status.get("total_chunks", 0)
    }

@app.post("/api/index-books")
async def index_books(background_tasks: BackgroundTasks, force: bool = False):
    """Triggers indexing of all PDF books into ChromaDB. Runs in the background."""
    def do_index():
        logger.info("=== Rozpoczynam indeksowanie ksiąg Konecznego ===")
        stats = rag.build_index(force=force)
        logger.info(f"=== Indeksowanie zakończone: {stats} ===")
    
    background_tasks.add_task(do_index)
    return {
        "message": "Indeksowanie uruchomione w tle. Sprawdź /api/health aby zobaczyć postęp.",
        "books_dir": rag.BOOKS_DIR
    }

@app.get("/api/rag-status")
async def rag_status():
    """Returns current status of the RAG book index."""
    return rag.get_index_status()

@app.get("/preview", response_class=HTMLResponse)
async def preview_diagrams_page():
    """Serwuje interaktywny atlas diagramów i tabel historiozoficznych do podglądu studyjnego."""
    preview_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "preview_diagrams.html")
    if os.path.exists(preview_path):
        with open(preview_path, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())
    return HTMLResponse("<h1>Brak pliku preview_diagrams.html w katalogu głównym</h1>", status_code=404)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True, log_config=get_uvicorn_log_config())
