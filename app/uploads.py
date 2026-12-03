"""User-uploaded documents -> extract text -> chunk -> embed -> Qdrant.

Uploaded chunks go into the same collection as the built-in knowledge
base, so chat answers can cite them immediately. With Qdrant Cloud they
survive restarts; with embedded Qdrant they last until the disk resets.
"""
import gc
import io
import logging
import uuid
import zipfile
from pathlib import Path
from xml.etree import ElementTree

from langchain_core.documents import Document
from pypdf import PdfReader

from app.ingestion import _clean, split_documents
from app.vectorstore import ensure_collection, get_vectorstore

logger = logging.getLogger(__name__)

SUPPORTED = {".pdf", ".txt", ".md", ".csv", ".docx"}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB per file


def _docx_text(data: bytes) -> str:
    """Extract paragraph text from a .docx (zip of XML) with stdlib only."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        xml = archive.read("word/document.xml")
    root = ElementTree.fromstring(xml)
    paragraphs = []
    for para in root.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p"):
        text = "".join(node.text or "" for node in para.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"))
        if text.strip():
            paragraphs.append(text)
    return "\n\n".join(paragraphs)


def extract_documents(filename: str, data: bytes) -> list[Document]:
    """One Document per page (PDF) or one for the whole file (others)."""
    ext = Path(filename).suffix.lower()
    if ext not in SUPPORTED:
        raise ValueError(
            f"Unsupported file type '{ext or filename}'. Supported: PDF, TXT, MD, CSV, DOCX."
        )
    if len(data) > MAX_FILE_BYTES:
        raise ValueError(f"'{filename}' is larger than 10 MB.")

    docs: list[Document] = []
    if ext == ".pdf":
        reader = PdfReader(io.BytesIO(data))
        for index, page in enumerate(reader.pages):
            text = _clean(page.extract_text() or "")
            if text:
                docs.append(
                    Document(
                        page_content=text,
                        metadata={"source": filename, "page_number": index + 1, "uploaded": True},
                    )
                )
    elif ext == ".docx":
        text = _clean(_docx_text(data))
        if text:
            docs.append(
                Document(
                    page_content=text,
                    metadata={"source": filename, "page_number": 1, "uploaded": True},
                )
            )
    else:  # txt / md / csv
        text = _clean(data.decode("utf-8", errors="replace"))
        if text:
            docs.append(
                Document(
                    page_content=text,
                    metadata={"source": filename, "page_number": 1, "uploaded": True},
                )
            )

    if not docs:
        raise ValueError(f"No extractable text found in '{filename}'. Scanned PDFs need OCR first.")
    return docs


def _upload_chunk_id(chunk: Document) -> str:
    key = (
        f"upload:{chunk.metadata['source']}:{chunk.metadata['page_number']}"
        f":{chunk.metadata.get('start_index', 0)}"
    )
    return str(uuid.uuid5(uuid.NAMESPACE_URL, key))


def ingest_upload(filename: str, data: bytes) -> dict:
    """Extract, chunk and index one uploaded file. Returns a summary dict."""
    docs = extract_documents(filename, data)
    chunks = split_documents(docs)
    ensure_collection()
    store = get_vectorstore()
    # Small batches: same 512 MB host protection as startup ingestion.
    for i in range(0, len(chunks), 8):
        batch = chunks[i : i + 8]
        store.add_documents(batch, ids=[_upload_chunk_id(c) for c in batch])
        gc.collect()
    logger.info("Uploaded '%s': %d pages -> %d chunks indexed", filename, len(docs), len(chunks))
    return {"name": filename, "pages": len(docs), "chunks": len(chunks)}
