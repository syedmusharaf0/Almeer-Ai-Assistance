import type { SourceDocument } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { FileIcon } from "@/components/documents/file-icon";

type SourceCardProps = {
  source: SourceDocument;
  index: number;
  active?: boolean;
  onSelect: () => void;
  t: Strings;
};

export function SourceCard({ source, index, active, onSelect, t }: SourceCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full min-w-0 items-start gap-2.5 rounded-lg border px-3 py-2.5 text-start transition-colors"
      style={{
        borderColor: active ? "var(--accent)" : "var(--border-default)",
        backgroundColor: active ? "var(--accent-soft)" : "var(--bg-surface)",
      }}
    >
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-medium"
        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent-strong)" }}
      >
        {index}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1.5 truncate text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>
          <FileIcon type={source.fileType} size={13} />
          <span className="truncate">{source.title}</span>
        </span>
        <span className="truncate text-xs" style={{ color: "var(--text-tertiary)" }}>
          {source.section ?? (source.page ? `${t.page} ${source.page}` : "")}
        </span>
      </span>
    </button>
  );
}
