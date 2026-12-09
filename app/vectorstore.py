"""Qdrant connection + hybrid (dense + sparse BM25, fused with RRF) vector store.

Dense embeddings run through FastEmbed (ONNX) instead of
sentence-transformers/torch: same bge-small model, a fraction of the
image size and memory, which is what makes the Space build reliably.
"""
import logging
from functools import lru_cache

from langchain_core.embeddings import Embeddings
from langchain_qdrant import FastEmbedSparse, QdrantVectorStore, RetrievalMode
from qdrant_client import QdrantClient, models

from app.config import get_settings

logger = logging.getLogger(__name__)


class FastEmbedDense(Embeddings):
    """LangChain Embeddings wrapper around fastembed's TextEmbedding."""

    def __init__(self, model_name: str):
        from fastembed import TextEmbedding  # lazy: downloads the model on first use

        logger.info("Loading dense model %s", model_name)
        self._model = TextEmbedding(model_name=model_name, threads=1)

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [vector.tolist() for vector in self._model.embed(texts, batch_size=4)]

    def embed_query(self, text: str) -> list[float]:
        return next(iter(self._model.embed([text]))).tolist()


@lru_cache(maxsize=1)
def get_client() -> QdrantClient:
    """One shared client per process (embedded local mode allows only one)."""
    s = get_settings()
    if s.qdrant_url:
        logger.info("Connecting to Qdrant at %s", s.qdrant_url)
        return QdrantClient(url=s.qdrant_url, api_key=s.qdrant_api_key, timeout=30, check_compatibility=False)
    logger.info("Using embedded Qdrant at %s", s.qdrant_path)
    return QdrantClient(path=s.qdrant_path)


@lru_cache(maxsize=1)
def get_dense_embeddings() -> FastEmbedDense:
    return FastEmbedDense(get_settings().dense_model)


@lru_cache(maxsize=1)
def get_sparse_embeddings():
    s = get_settings()
    logger.info("Loading sparse model %s", s.sparse_model)
    return FastEmbedSparse(model_name=s.sparse_model, batch_size=4, threads=1)


def ensure_collection(recreate: bool = False) -> None:
    """Create the collection (named dense + sparse vectors) if it doesn't exist."""
    s, client = get_settings(), get_client()
    name = s.qdrant_collection

    if recreate and client.collection_exists(name):
        client.delete_collection(name)
        logger.info("Deleted collection '%s'", name)

    if not client.collection_exists(name):
        dim = len(get_dense_embeddings().embed_query("dimension probe"))
        client.create_collection(
            collection_name=name,
            vectors_config={
                s.dense_vector_name: models.VectorParams(size=dim, distance=models.Distance.COSINE)
            },
            # IDF modifier is what makes the sparse BM25 vectors behave like real BM25.
            sparse_vectors_config={
                s.sparse_vector_name: models.SparseVectorParams(modifier=models.Modifier.IDF)
            },
        )
        logger.info("Created collection '%s' (dense dim=%d)", name, dim)


def get_vectorstore() -> QdrantVectorStore:
    s = get_settings()
    ensure_collection()
    return QdrantVectorStore(
        client=get_client(),
        collection_name=s.qdrant_collection,
        embedding=get_dense_embeddings(),
        sparse_embedding=get_sparse_embeddings(),
        retrieval_mode=RetrievalMode.HYBRID,
        vector_name=s.dense_vector_name,
        sparse_vector_name=s.sparse_vector_name,
    )


def collection_size() -> int:
    s, client = get_settings(), get_client()
    if not client.collection_exists(s.qdrant_collection):
        return 0
    return client.count(s.qdrant_collection, exact=True).count
