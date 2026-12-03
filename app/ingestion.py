"""PDF -> clean text -> recursive chunks -> Qdrant (hybrid vectors).

Run manually:
    python -m app.ingestion --recreate
"""
import argparse
import gc
import logging
import re
import uuid
from pathlib import Path

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader

from app.config import get_settings
from app.vectorstore import ensure_collection, get_vectorstore

logger = logging.getLogger(__name__)


def find_pdfs() -> list[Path]:
    """Knowledge-base files in DATA_DIR: PDF preferred, .txt fallback.

    The .txt version (same content, [[PAGE n]] markers) exists so the
    project can live in a Git repository without binary files.
    """
    s = get_settings()
    data_dir = Path(s.data_dir)
    data_dir.mkdir(parents=True, exist_ok=True)
    pdfs = sorted(data_dir.glob("*.pdf"))
    if pdfs:
        return pdfs
    txts = sorted(data_dir.glob("*.txt"))
    if txts:
        return txts
    raise FileNotFoundError(
        f"No knowledge-base file found in '{data_dir}'. Expected {s.pdf_filename} "
        "to be included in the uploaded files."
    )


def _clean(text: str) -> str:
    text = text.replace("\x00", "")
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", text)  # re-join hyphenated line breaks
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def load_documents(pdf_paths: list[Path]) -> list[Document]:
    docs: list[Document] = []
    for path in pdf_paths:
        if path.suffix.lower() == ".txt":
            raw = path.read_text(encoding="utf-8")
            parts = re.split(r"\[\[PAGE (\d+)\]\]", raw)
            # parts: [prefix, page_no, text, page_no, text, ...]
            for i in range(1, len(parts) - 1, 2):
                text = _clean(parts[i + 1])
                if text:
                    docs.append(
                        Document(
                            page_content=text,
                            metadata={
                                "source": path.name.replace(".txt", ".pdf"),
                                "page_number": int(parts[i]),
                            },
                        )
                    )
            continue
        reader = PdfReader(str(path))
        for index, page in enumerate(reader.pages):
            text = _clean(page.extract_text() or "")
            if not text:
                continue  # blank / image-only page
            docs.append(
                Document(
                    page_content=text,
                    metadata={"source": path.name, "page_number": index + 1},
                )
            )
    if not docs:
        raise ValueError("No extractable text found. Scanned PDFs need OCR first.")
    logger.info("Loaded %d pages from %d PDF(s)", len(docs), len(pdf_paths))
    return docs


def split_documents(docs: list[Document]) -> list[Document]:
    s = get_settings()
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=s.chunk_size,
        chunk_overlap=s.chunk_overlap,
        separators=["\n\n", "\n", ". ", "؟ ", "۔ ", " ", ""],
        add_start_index=True,
    )
    chunks = splitter.split_documents(docs)
    logger.info("Split into %d chunks (size=%d, overlap=%d)", len(chunks), s.chunk_size, s.chunk_overlap)
    return chunks


def _chunk_id(chunk: Document) -> str:
    """Deterministic ID -> re-running ingestion updates chunks instead of duplicating them."""
    key = f"{chunk.metadata['source']}:{chunk.metadata['page_number']}:{chunk.metadata['start_index']}"
    return str(uuid.uuid5(uuid.NAMESPACE_URL, key))


def ingest(recreate: bool = False) -> int:
    chunks = split_documents(load_documents(find_pdfs()))
    ensure_collection(recreate=recreate)
    store = get_vectorstore()
    # Small batches: embedding all chunks at once OOM-kills 512 MB hosts (Render free).
    for i in range(0, len(chunks), 8):
        batch = chunks[i : i + 8]
        store.add_documents(batch, ids=[_chunk_id(c) for c in batch])
        gc.collect()
        logger.info("Ingested %d/%d chunks", min(i + 8, len(chunks)), len(chunks))
    logger.info("Ingested %d chunks into '%s'", len(chunks), get_settings().qdrant_collection)
    return len(chunks)


if __name__ == "__main__":
    logging.basicConfig(level=get_settings().log_level, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    parser = argparse.ArgumentParser(description="Ingest PDFs into Qdrant")
    parser.add_argument("--recreate", action="store_true", help="drop and rebuild the collection")
    args = parser.parse_args()
    print(f"Done: {ingest(recreate=args.recreate)} chunks indexed.")
