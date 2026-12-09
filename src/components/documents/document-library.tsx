import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { DocumentStatus, Language, LibraryDocument } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { UploadDropzone } from "./upload-dropzone";
import { DocumentRow } from "./document-row";

type DocumentLibraryProps = {
  documents: LibraryDocument[];
  t: Strings;
  lang: Language;
  onUploadFiles: (files: FileList) => void;
  onRetry: (id: string) => void;
  onDelete: (id: string) => void;
};

const STATUS_FILTERS: (DocumentStatus | "all")[] = ["all", "indexed", "processing", "uploading", "failed"];

export function DocumentLibrary({ documents, t, lang, onUploadFiles, onRetry, onDelete }: DocumentLibraryProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<DocumentStatus | "all">("all");

  const filtered = useMemo(
    () =>
      documents.filter((d) => {
        const matchesQuery = d.title.toLowerCase().includes(query.toLowerCase());
        const matchesStatus = status === "all" || d.status === status;
        return matchesQuery && matchesStatus;
      }),
    [documents, query, status]
  );

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <div className="mb-5">
        <h1 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          {t.documentLibrary}
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          {t.activeKnowledgeBase}: <span style={{ color: "var(--text-primary)" }}>Nebras Knowledge Base</span>
        </p>
      </div>

      <UploadDropzone t={t} onFiles={onUploadFiles} />

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex items-center gap-2 rounded-lg border px-3 py-1.5 sm:w-72"
          style={{ borderColor: "var(--border-default)" }}
        >
          <Search size={14} style={{ color: "var(--text-tertiary)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchDocuments}
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: "var(--text-primary)" }}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className="rounded-full border px-3 py-1 text-xs font-medium transition-colors"
              style={{
                borderColor: status === s ? "var(--accent)" : "var(--border-default)",
                backgroundColor: status === s ? "var(--accent-soft)" : "transparent",
                color: status === s ? "var(--accent-strong)" : "var(--text-secondary)",
              }}
            >
              {s === "all" ? t.allStatuses : t.status[s]}
            </button>
          ))}
        </div>
      </div>

      <div
        className="mt-4 overflow-hidden rounded-xl border"
        style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
      >
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm" style={{ color: "var(--text-tertiary)" }}>
            {documents.length === 0 ? t.noDocuments : t.noResults}
          </div>
        ) : (
          filtered.map((doc) => (
            <DocumentRow key={doc.id} doc={doc} t={t} lang={lang} onRetry={onRetry} onDelete={onDelete} />
          ))
        )}
      </div>
    </div>
  );
}
