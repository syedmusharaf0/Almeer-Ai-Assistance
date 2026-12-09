"""FastAPI service for the Nebras RAG assistant.

Serves the built React frontend (dist/) and the chat API from the same
origin on port 7860, which is what a Hugging Face Docker Space expects.
LangSmith tracing is automatic when LANGSMITH_API_KEY is set.
"""
import json
import logging
import re
import secrets
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from langchain_core.messages import AIMessageChunk, HumanMessage
from langgraph.checkpoint.memory import MemorySaver

from app.config import get_settings
from app.graph import build_graph
from app.ingestion import find_pdfs, ingest, load_documents, split_documents
from app.schemas import ChatRequest, ChatResponse, Source
from app.uploads import ingest_upload
from app.voice import mint_voice_token
from app.vectorstore import collection_size, get_vectorstore

logger = logging.getLogger("nebras")

DIST_DIR = Path(__file__).resolve().parent.parent / "dist"


def create_llm():
    """Groq chat model, or None when no key is configured (extractive fallback)."""
    s = get_settings()
    if not s.groq_api_key:
        logger.warning(
            "GROQ_API_KEY is not set -> answers will be extractive. "
            "Add it in Space Settings -> Variables and secrets for AI answers."
        )
        return None
    from langchain_groq import ChatGroq

    return ChatGroq(
        api_key=s.groq_api_key,
        model=s.groq_model,
        temperature=s.llm_temperature,
        max_tokens=s.llm_max_tokens,
        max_retries=2,
        timeout=60,
    )


def _startup() -> dict:
    """Blocking startup work (model loading, optional first ingestion)."""
    s = get_settings()
    store = get_vectorstore()  # also creates the collection if missing
    # Ingest when empty OR partial (e.g. a previous deploy OOM-killed mid-ingestion).
    # Deterministic chunk IDs make re-ingestion an update, never a duplicate.
    expected = len(split_documents(load_documents(find_pdfs())))
    if collection_size() < expected:
        if s.auto_ingest:
            logger.info("Collection has %d/%d chunks -> running ingestion", collection_size(), expected)
            ingest()
        else:
            logger.warning("Collection incomplete and AUTO_INGEST=false. Run: python -m app.ingestion")
    retriever = store.as_retriever(search_kwargs={"k": s.retrieval_k})
    return {"retriever": retriever}


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()  # also wires LangSmith env vars
    logging.basicConfig(level=settings.log_level, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    if settings.langsmith_enabled:
        logger.info("LangSmith tracing enabled (project: %s)", settings.langsmith_project)
    app.state.graph = None
    app.state.startup_error = None
    try:
        parts = await run_in_threadpool(_startup)
        # MemorySaver keeps chat memory in-process.
        app.state.graph = build_graph(parts["retriever"], create_llm(), MemorySaver())
        logger.info("Nebras RAG assistant ready")
    except Exception as exc:  # never crash the Space: UI + /health must still load
        logger.exception("Startup failed; serving UI in degraded mode")
        app.state.startup_error = str(exc)
    yield


app = FastAPI(
    title="Nebras RAG Assistant",
    description="Hybrid-search RAG (Qdrant) orchestrated with LangGraph, answered by Groq, traced with LangSmith.",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def verify_api_key(x_api_key: str | None = Header(default=None)) -> None:
    expected = get_settings().api_key
    if expected and not secrets.compare_digest(x_api_key or "", expected):
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


def _sources(docs, answer: str = "") -> list[Source]:
    """Only the sources the answer actually cites ([1], [2], ...).

    Greetings and general answers cite nothing, so they show no source
    cards instead of five irrelevant knowledge-base pages.
    """
    cited = []
    for match in re.findall(r"\[(\d+)\]", answer or ""):
        n = int(match)
        if 1 <= n <= len(docs or []) and n not in cited:
            cited.append(n)
    out = []
    for n in cited:
        d = docs[n - 1]
        out.append(
            Source(
                index=n,
                source=d.metadata.get("source", "unknown"),
                page=d.metadata.get("page_number"),
                snippet=d.page_content[:400].replace("\n", " "),
            )
        )
    return out


def _run_args(req: ChatRequest) -> tuple[dict, dict, str]:
    session_id = req.session_id or str(uuid.uuid4())
    inputs = {"messages": [HumanMessage(content=req.question)]}
    config = {
        "configurable": {"thread_id": session_id},
        "run_name": "nebras-rag-chat",
        "tags": ["nebras", "rag"],
        "metadata": {"session_id": session_id},
    }
    return inputs, config, session_id


def _require_graph(request: Request):
    graph = getattr(request.app.state, "graph", None)
    if graph is None:
        raise HTTPException(
            status_code=503,
            detail="The assistant is still starting or failed to initialise. Check /health and the Space logs.",
        )
    return graph


@app.get("/health")
async def health(request: Request):
    settings = get_settings()
    try:
        chunks = await run_in_threadpool(collection_size)
    except Exception:
        chunks = 0
    ready = getattr(request.app.state, "graph", None) is not None
    return {
        "status": "ok" if ready else "degraded",
        "indexed_chunks": chunks,
        "groq_configured": bool(settings.groq_api_key),
        "groq_model": settings.groq_model,
        "langsmith_tracing": settings.langsmith_enabled,
        "langsmith_project": settings.langsmith_project if settings.langsmith_enabled else None,
        "startup_error": getattr(request.app.state, "startup_error", None),
    }


@app.post("/chat", response_model=ChatResponse, dependencies=[Depends(verify_api_key)])
async def chat(req: ChatRequest, request: Request):
    graph = _require_graph(request)
    inputs, config, session_id = _run_args(req)
    try:
        result = await graph.ainvoke(inputs, config=config)
    except Exception:
        logger.exception("Chat request failed")
        raise HTTPException(status_code=500, detail="The assistant failed to process your request.")
    return ChatResponse(
        answer=result["messages"][-1].content,
        session_id=session_id,
        sources=_sources(result.get("documents"), result["messages"][-1].content),
    )


@app.post("/chat/stream", dependencies=[Depends(verify_api_key)])
async def chat_stream(req: ChatRequest, request: Request):
    """Server-Sent Events: {"token": ...} chunks, then {"sources": [...], "session_id": ...}, then [DONE]."""
    graph = _require_graph(request)
    inputs, config, session_id = _run_args(req)

    def sse(payload: dict | str) -> str:
        data = payload if isinstance(payload, str) else json.dumps(payload, ensure_ascii=False)
        return f"data: {data}\n\n"

    async def events():
        streamed, final_state = False, None
        stage_sent = set()
        try:
            # Real pipeline stages, emitted as the graph actually reaches them.
            yield sse({"stage": 0})
            async for mode, payload in graph.astream(inputs, config=config, stream_mode=["messages", "values"]):
                if mode == "messages":
                    chunk, meta = payload
                    if (
                        meta.get("langgraph_node") == "generate"
                        and isinstance(chunk, AIMessageChunk)
                        and isinstance(chunk.content, str)
                        and chunk.content
                    ):
                        if 3 not in stage_sent:
                            stage_sent.add(3)
                            yield sse({"stage": 3})
                        streamed = True
                        yield sse({"token": chunk.content})
                else:
                    final_state = payload
                    if isinstance(payload, dict):
                        if "standalone_question" in payload and 1 not in stage_sent:
                            stage_sent.add(1)
                            yield sse({"stage": 1})
                        if "documents" in payload and 2 not in stage_sent:
                            stage_sent.add(2)
                            n = len(payload.get("documents") or [])
                            yield sse({"stage": 2, "detail": f"{n} passages found"})

            if final_state is None:
                raise RuntimeError("graph produced no state")
            yield sse({"stage": 4})
            if not streamed:  # e.g. extractive / no-context reply is not produced by the LLM
                yield sse({"token": final_state["messages"][-1].content})
            sources = [s.model_dump() for s in _sources(final_state.get("documents"), final_state["messages"][-1].content)]
            yield sse({"sources": sources, "session_id": session_id})
        except Exception:
            logger.exception("Streaming chat failed")
            yield sse({"error": "The assistant failed to process your request."})
        yield sse("[DONE]")

    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})


@app.post("/upload", dependencies=[Depends(verify_api_key)])
async def upload(files: list[UploadFile] = File(...)):
    """Index uploaded documents (PDF/TXT/MD/CSV/DOCX) into the knowledge base.

    Chunks land in the same Qdrant collection, so chat can answer from the
    uploaded file immediately, with citations to its name and page.
    """
    results, errors = [], []
    for file in files:
        data = await file.read()
        try:
            results.append(await run_in_threadpool(ingest_upload, file.filename or "upload", data))
        except ValueError as exc:
            errors.append({"name": file.filename, "error": str(exc)})
        except Exception:
            logger.exception("Upload failed for %s", file.filename)
            errors.append({"name": file.filename, "error": "Failed to index this file."})
    if not results and errors:
        raise HTTPException(status_code=400, detail=errors[0]["error"])
    return {
        "documents": results,
        "errors": errors,
        "indexed_chunks": await run_in_threadpool(collection_size),
    }


# ---- Frontend (built React app in dist/) ----
if (DIST_DIR / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=DIST_DIR / "assets"), name="assets")


@app.get("/voice-token")
async def voice_token():
    """Mint a short-lived Gemini Live token for the browser voice mode."""
    return mint_voice_token()


@app.get("/{full_path:path}", include_in_schema=False)
async def serve_frontend(full_path: str):
    candidate = (DIST_DIR / full_path).resolve()
    if full_path and candidate.is_file() and DIST_DIR.resolve() in candidate.parents:
        return FileResponse(candidate)
    index = DIST_DIR / "index.html"
    if index.is_file():
        return FileResponse(index)
    return {"service": "Nebras RAG Assistant", "docs": "/docs", "health": "/health"}
