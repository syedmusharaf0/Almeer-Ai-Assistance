import { Download, Eye, RotateCw, Trash2 } from "lucide-react";
import type { LibraryDocument, Language } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { FileIcon } from "./file-icon";
import { formatRelativeTime } from "@/lib/utils";

type DocumentRowProps = {
  doc: LibraryDocument;
  t: Strings;
  lang: Language;
  onRetry: (id: string) => void;
  onDelete: (id: string) => void;
};

const statusColors: Record<LibraryDocument["status"], { bg: string; fg: string }> = {
  uploading: { bg: "var(--accent-soft)", fg: "var(--accent-strong)" },
  processing: { bg: "var(--warning-soft)", fg: "var(--warning)" },
  indexed: { bg: "var(--success-soft)", fg: "var(--success)" },
  failed: { bg: "var(--danger-soft)", fg: "var(--danger)" },
};

export function DocumentRow({ doc, t, lang, onRetry, onDelete }: DocumentRowProps) {
  const colors = statusColors[doc.status];

  return (
    <div
      className="flex flex-col gap-2 border-b px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: "var(--bg-muted)" }}>
          <FileIcon type={doc.fileType} size={17} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" style={{ color: "var(--text-primary)" }}>
            {doc.title}
          </p>
          <p className="truncate text-xs" style={{ color: "var(--text-tertiary)" }}>
            {doc.owner} · {doc.sizeLabel}
            {doc.pageCount ? ` · ${doc.pageCount} ${t.pages.toLowerCase()}` : ""} · {formatRelativeTime(doc.updatedAt, lang)}
          </p>
          {(doc.status === "uploading" || doc.status === "processing") && (
            <div className="mt-1.5 h-1 w-40 max-w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-muted)" }}>
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${doc.progress ?? 10}%`, backgroundColor: "var(--accent)" }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:shrink-0">
        <span
          className="rounded-full px-2.5 py-1 text-xs font-medium"
          style={{ backgroundColor: colors.bg, color: colors.fg }}
        >
          {t.status[doc.status]}
        </span>

        <div className="flex items-center gap-0.5">
          {doc.status === "failed" ? (
            <button
              type="button"
              onClick={() => onRetry(doc.id)}
              aria-label={t.retryUpload}
              title={t.retryUpload}
              className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover)"
              style={{ color: "var(--text-secondary)" }}
            >
              <RotateCw size={14} />
            </button>
          ) : (
            <>
              <button
                type="button"
                aria-label={t.preview}
                title={t.preview}
                disabled={doc.status !== "indexed"}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover) disabled:opacity-30"
                style={{ color: "var(--text-secondary)" }}
              >
                <Eye size={14} />
              </button>
              <button
                type="button"
                aria-label={t.download}
                title={t.download}
                disabled={doc.status !== "indexed"}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover) disabled:opacity-30"
                style={{ color: "var(--text-secondary)" }}
              >
                <Download size={14} />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onDelete(doc.id)}
            aria-label={t.delete}
            title={t.delete}
            className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover)"
            style={{ color: "var(--danger)" }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
