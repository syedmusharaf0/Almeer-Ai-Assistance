import type { ChatMessage, FileType, SourceDocument } from "@/lib/types";

/**
 * Chat client for the Nebras FastAPI backend.
 *
 * By default the frontend and backend are served from the same origin
 * (single Hugging Face Docker Space), so requests go to /chat/stream.
 * Set VITE_API_BASE_URL at build time only if the backend is deployed
 * separately.
 */
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

type ApiSource = {
  index?: number;
  source: string;
  page: number | null;
  snippet: string;
};

function fileTypeFromName(name: string): FileType {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf" || ext === "docx" || ext === "txt" || ext === "md" || ext === "csv") return ext;
  return "other";
}

export function mapApiSourceToSourceDocument(source: ApiSource, index: number): SourceDocument {
  return {
    id: `${source.source}-${source.page ?? "na"}-${index}`,
    citationIndex: index + 1,
    title: source.source,
    fileType: fileTypeFromName(source.source),
    page: source.page ?? undefined,
    snippet: source.snippet,
    updatedAt: new Date().toISOString(),
  };
}

export type PipelineStage = { index: number; detail?: string };

export async function sendMessage(
  question: string,
  sessionId: string | null,
  onPartial: (partial: string) => void,
  onStage?: (stage: PipelineStage) => void
): Promise<{ message: ChatMessage; sessionId: string | null }> {
  const response = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, session_id: sessionId }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`Chat request failed with status ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answer = "";
  let sources: SourceDocument[] = [];
  let returnedSessionId: string | null = sessionId;
  let streamError: string | null = null;

  const handleEvent = (raw: string) => {
    const line = raw.trim();
    if (!line.startsWith("data:")) return;
    const data = line.slice("data:".length).trim();
    if (!data || data === "[DONE]") return;
    let payload: { token?: string; sources?: ApiSource[]; session_id?: string; error?: string; stage?: number; detail?: string };
    try {
      payload = JSON.parse(data);
    } catch {
      return;
    }
    if (payload.error) streamError = payload.error;
    if (typeof payload.stage === "number") onStage?.({ index: payload.stage, detail: payload.detail });
    if (typeof payload.token === "string") {
      answer += payload.token;
      onPartial(answer);
    }
    if (payload.sources) {
      sources = payload.sources.map((src) => mapApiSourceToSourceDocument(src, (src.index ?? 1) - 1));
    }
    if (payload.session_id) returnedSessionId = payload.session_id;
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const event of events) handleEvent(event);
  }
  if (buffer.trim()) handleEvent(buffer);

  if (streamError && !answer) {
    throw new Error(streamError);
  }

  const message: ChatMessage = {
    id: crypto.randomUUID(),
    role: "assistant",
    content: answer,
    createdAt: new Date().toISOString(),
    status: "complete",
    sources,
    noSourceFound: false,
  };

  return { message, sessionId: returnedSessionId };
}

export type UploadResult = {
  documents: { name: string; pages: number; chunks: number }[];
  errors: { name: string; error: string }[];
  indexed_chunks: number;
};

/** Upload documents to the backend, which extracts, chunks and indexes them. */
export async function uploadDocuments(files: File[]): Promise<UploadResult> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  const response = await fetch(`${API_BASE_URL}/upload`, { method: "POST", body: form });
  if (!response.ok) {
    let detail = `Upload failed with status ${response.status}`;
    try {
      const payload = await response.json();
      if (typeof payload?.detail === "string") detail = payload.detail;
    } catch {
      /* keep default message */
    }
    throw new Error(detail);
  }
  return (await response.json()) as UploadResult;
}
