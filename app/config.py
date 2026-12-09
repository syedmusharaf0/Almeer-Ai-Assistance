"""Central configuration. Every value can be overridden via environment variables / .env.

On Hugging Face Spaces, set secrets in Settings -> Variables and secrets.
The app still starts without any secrets: chat then answers extractively
from the retrieved chunks until GROQ_API_KEY is provided.
"""
import os
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # ---- Groq (LLM) ----
    groq_api_key: str | None = None
    # Kept configurable: Groq retires models regularly (see console.groq.com/docs/deprecations)
    groq_model: str = "openai/gpt-oss-120b"
    llm_temperature: float = 0.1
    llm_max_tokens: int = 1024

    # ---- Gemini Live (voice talk mode) ----
    # Ephemeral voice tokens are minted server-side from this key; the raw key
    # never reaches the browser. Set GEMINI_API_KEY in Render -> Environment.
    gemini_api_key: str | None = None
    gemini_live_model: str = "gemini-4-live"

    # ---- LangSmith (tracing) ----
    # Tracing turns on automatically when LANGSMITH_API_KEY is set.
    langsmith_api_key: str | None = None
    langsmith_project: str = "nebras-rag-assistant"
    langsmith_endpoint: str = "https://api.smith.langchain.com"

    # ---- Qdrant ----
    # Set QDRANT_URL (+ QDRANT_API_KEY) for Qdrant Cloud / a server.
    # If QDRANT_URL is empty, embedded local mode is used (QDRANT_PATH),
    # which is re-ingested automatically on each Space restart.
    qdrant_url: str | None = None
    qdrant_api_key: str | None = None
    qdrant_path: str = "./qdrant_data"
    qdrant_collection: str = "nebras_only"
    dense_vector_name: str = "dense"
    sparse_vector_name: str = "sparse"

    # ---- Embeddings (FastEmbed / ONNX, CPU, no torch) ----
    dense_model: str = "sentence-transformers/all-MiniLM-L6-v2"  # 22M params, dim 384, smaller than bge-small; use BAAI/bge-m3 if the PDF is Arabic / bilingual
    sparse_model: str = "Qdrant/bm25"

    # ---- Ingestion ----
    data_dir: str = "data"
    pdf_filename: str = "Nebras_Master_RAG_Corpus.pdf"
    chunk_size: int = 1000
    chunk_overlap: int = 150
    auto_ingest: bool = True  # ingest at startup if the collection is empty

    # ---- Retrieval / conversation ----
    retrieval_k: int = 5
    history_window: int = 6  # previous messages sent to the LLM

    # ---- API ----
    api_key: str | None = None
    allowed_origins: str = "*"  # comma-separated list
    log_level: str = "INFO"

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def langsmith_enabled(self) -> bool:
        return bool(self.langsmith_api_key)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    settings = Settings()
    # LangChain/LangGraph read these env vars for automatic tracing.
    if settings.langsmith_api_key:
        os.environ.setdefault("LANGSMITH_TRACING", "true")
        os.environ.setdefault("LANGSMITH_API_KEY", settings.langsmith_api_key)
        os.environ.setdefault("LANGSMITH_PROJECT", settings.langsmith_project)
        os.environ.setdefault("LANGSMITH_ENDPOINT", settings.langsmith_endpoint)
        # Older LangChain versions used the LANGCHAIN_* names.
        os.environ.setdefault("LANGCHAIN_TRACING_V2", "true")
        os.environ.setdefault("LANGCHAIN_API_KEY", settings.langsmith_api_key)
        os.environ.setdefault("LANGCHAIN_PROJECT", settings.langsmith_project)
    return settings
