import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import type { SourceDocument } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { FileIcon } from "@/components/documents/file-icon";
import { formatRelativeTime } from "@/lib/utils";
import type { Language } from "@/lib/types";

type SourcePanelProps = {
  sources: SourceDocument[];
  activeIndex: number;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  t: Strings;
  lang: Language;
  variant?: "panel" | "sheet";
};

export function SourcePanel({ sources, activeIndex, onClose, onNavigate, t, lang, variant = "panel" }: SourcePanelProps) {
  const source = sources[activeIndex];
  if (!source) return null;

  return (
    <aside
      className={
        variant === "panel"
          ? "flex h-full w-[340px] shrink-0 flex-col border-s"
          : "flex max-h-[80vh] w-full flex-col rounded-t-2xl border-t"
      }
      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-default)" }}
      aria-label={t.sourcePanelTitle}
    >
      <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: "var(--border-subtle)" }}>
        <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
          {t.sourcePanelTitle} {activeIndex + 1}/{sources.length}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => onNavigate(activeIndex - 1)}
            aria-label={t.previous}
            className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover) disabled:opacity-30"
            style={{ color: "var(--text-secondary)" }}
          >
            <ChevronLeft size={16} className={lang === "ar" ? "rotate-180" : ""} />
          </button>
          <button
            type="button"
            disabled={activeIndex === sources.length - 1}
            onClick={() => onNavigate(activeIndex + 1)}
            aria-label={t.next}
            className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover) disabled:opacity-30"
            style={{ color: "var(--text-secondary)" }}
          >
            <ChevronRight size={16} className={lang === "ar" ? "rotate-180" : ""} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="ms-1 flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover)"
            style={{ color: "var(--text-secondary)" }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-4">
        <div className="mb-3 flex items-start gap-2.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: "var(--bg-muted)" }}
          >
            <FileIcon type={source.fileType} size={18} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              {source.title}
            </p>
            <p className="text-xs uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
              {source.fileType}
            </p>
          </div>
        </div>

        <dl className="mb-4 grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg border p-3 text-xs" style={{ borderColor: "var(--border-subtle)" }}>
          {source.section && (
            <div className="col-span-2">
              <dt style={{ color: "var(--text-tertiary)" }}>{t.section}</dt>
              <dd className="font-medium" style={{ color: "var(--text-primary)" }}>
                {source.section}
              </dd>
            </div>
          )}
          {source.page && (
            <div>
              <dt style={{ color: "var(--text-tertiary)" }}>{t.page}</dt>
              <dd className="font-medium" style={{ color: "var(--text-primary)" }}>
                {source.page}
              </dd>
            </div>
          )}
          {source.relevanceScore !== undefined && (
            <div>
              <dt style={{ color: "var(--text-tertiary)" }}>{t.relevance}</dt>
              <dd className="font-medium" style={{ color: "var(--text-primary)" }}>
                {Math.round(source.relevanceScore * 100)}%
              </dd>
            </div>
          )}
          <div className="col-span-2">
            <dt style={{ color: "var(--text-tertiary)" }}>{t.updated}</dt>
            <dd className="font-medium" style={{ color: "var(--text-primary)" }}>
              {formatRelativeTime(source.updatedAt, lang)}
            </dd>
          </div>
        </dl>

        <p className="mb-1 text-xs font-medium" style={{ color: "var(--text-tertiary)" }}>
          {t.sourcesLabel}
        </p>
        <blockquote
          className="rounded-lg border-s-2 px-3 py-2.5 text-sm leading-relaxed"
          style={{ borderColor: "var(--gold)", backgroundColor: "var(--gold-soft)", color: "var(--text-primary)" }}
        >
          {source.snippet}
        </blockquote>
      </div>

      <div className="border-t p-3" style={{ borderColor: "var(--border-subtle)" }}>
        <button
          type="button"
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-(--bg-hover)"
          style={{ borderColor: "var(--border-default)", color: "var(--text-primary)" }}
        >
          <ExternalLink size={14} />
          {t.openDocument}
        </button>
      </div>
    </aside>
  );
}
