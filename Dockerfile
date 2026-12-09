# ---- Stage 1: build the React frontend ----
FROM node:20-alpine AS frontend
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY public ./public
COPY src ./src
RUN npm run build

# ---- Stage 2: Python backend serving API + built frontend ----
FROM python:3.11-slim

RUN useradd -m -u 1000 user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    HF_HOME=/home/user/.cache/huggingface \
    XDG_CACHE_HOME=/home/user/.cache \
    PYTHONUNBUFFERED=1 \
    OMP_NUM_THREADS=1 \
    OPENBLAS_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 \
    TOKENIZERS_PARALLELISM=false \
    MALLOC_ARENA_MAX=2 \
    ORT_ENABLE_CPU_MEM_ARENA=0
WORKDIR /home/user/app

COPY requirements.txt .
USER user
RUN pip install --no-cache-dir -r requirements.txt

# Pre-download embedding models into the image so first startup is fast
# and never depends on a runtime download succeeding.
RUN python -c "from fastembed import TextEmbedding, SparseTextEmbedding; TextEmbedding(model_name='sentence-transformers/all-MiniLM-L6-v2'); SparseTextEmbedding(model_name='Qdrant/bm25'); print('embedding models ready')"

COPY --chown=user app ./app
COPY --chown=user data ./data
COPY --from=frontend --chown=user /build/dist ./dist

EXPOSE 7860
# One worker: embedded Qdrant and in-memory chat history are per-process.
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}
