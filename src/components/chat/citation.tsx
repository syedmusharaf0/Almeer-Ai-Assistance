import { cn } from "@/lib/utils";

type CitationProps = {
  index: number;
  active?: boolean;
  onSelect: () => void;
};

export function Citation({ index, active, onSelect }: CitationProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Open source ${index}`}
      className={cn(
        "mx-0.5 inline-flex h-5 min-w-5 translate-y-[-1px] items-center justify-center rounded-full px-1 align-middle text-[11px] font-medium transition-colors hover:opacity-80"
      )}
      style={{
        backgroundColor: active ? "var(--accent)" : "var(--accent-soft)",
        color: active ? "var(--text-on-accent)" : "var(--accent-strong)",
      }}
    >
      {index}
    </button>
  );
}
