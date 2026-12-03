---
title: Almeer Assistant
emoji: 💬
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# Almeer Assistant — RAG Chatbot

A professional RAG assistant for Almeer Saudi. The React frontend and the
FastAPI backend run together in **one** Hugging Face Docker Space on port
7860 — upload every file in this folder and it works.

```
PDF -> pypdf -> recursive chunks -> Qdrant (dense bge-small + sparse BM25, RRF)
question -> LangGraph (rewrite -> retrieve -> generate) -> Groq answer + cited sources
LangSmith tracing: automatic when LANGSMITH_API_KEY is set
```

## Deploy on Hugging Face (one upload)

1. Create a new Space -> **Space SDK: Docker**.
2. Upload **all files in this folder, keeping the folder structure**
   (`src/`, `app/`, `data/`, `public/`, `Dockerfile`, `README.md`, ...).
   Do not upload `node_modules/` or `dist/` — the Docker build creates them.
3. In the Space, go to **Settings -> Variables and secrets** and add:
   - `GROQ_API_KEY` — required for AI-generated answers
     (free key: https://console.groq.com/keys)
   - `LANGSMITH_API_KEY` — optional, enables LangSmith tracing
     (project name defaults to `almeer-rag-assistant`)
4. Wait for the build to finish, then open the Space. First start indexes
   the PDF in `data/` automatically (embedded Qdrant, no external database
   needed). Check `https://<your-space>.hf.space/health` — it should show
   `"status": "ok"` with `indexed_chunks` greater than 0.

Without `GROQ_API_KEY` the app still runs and answers extractively from
the retrieved chunks, so you can verify the deployment before adding keys.

## Project structure

```
src/            React + TypeScript + Vite + Tailwind frontend
  components/   chat, documents, layout
  lib/          types, strings (EN/AR), api client, utils
  data/         starter conversations/documents
app/            FastAPI backend
  main.py       API (/chat, /chat/stream, /health) + serves the frontend
  graph.py      LangGraph workflow (rewrite -> retrieve -> generate)
  ingestion.py  PDF -> chunks -> Qdrant
  vectorstore.py Qdrant hybrid store (FastEmbed dense + BM25 sparse)
  config.py     settings from environment variables
  schemas.py    request/response models
data/           AlMeer_Saudi_RAG_Knowledge_Base.pdf (the knowledge base)
Dockerfile      multi-stage: builds frontend, then runs backend on 7860
requirements.txt pinned Python dependencies (no torch — FastEmbed/ONNX)
```

## Run locally

```bash
cp .env.example .env        # fill in GROQ_API_KEY (and LANGSMITH_API_KEY)
npm ci && npm run build     # builds dist/
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 7860
```

Open http://localhost:7860 — API docs at http://localhost:7860/docs.

## Notes

- Answers are grounded only in the knowledge-base PDF, with inline
  citations `[1]`, `[2]` that open the source panel.
- English / Arabic (RTL) UI, light/dark themes, document library view.
- Optional Qdrant Cloud: set `QDRANT_URL` + `QDRANT_API_KEY` secrets.
  Otherwise embedded Qdrant is used and re-ingested on each restart.
- To update the knowledge base, replace the PDF in `data/` and restart
  the Space (or run `python -m app.ingestion --recreate`).
