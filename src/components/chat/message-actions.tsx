import { useState } from "react";
import { Check, Copy, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import type { Strings } from "@/lib/strings";

type MessageActionsProps = {
  content: string;
  t: Strings;
  onRegenerate?: () => void;
};

export function MessageActions({ content, t, onRegenerate }: MessageActionsProps) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable — fail silently in this design-only build.
    }
  }

  const iconBtn =
    "inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-(--bg-hover)";

  return (
    <div className="mt-1.5 flex items-center gap-0.5 text-(--text-tertiary)" style={{ color: "var(--text-tertiary)" }}>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={t.copy}
        title={copied ? t.copied : t.copy}
        className={iconBtn}
        style={{ color: "inherit" }}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>
      {onRegenerate && (
        <button
          type="button"
          onClick={onRegenerate}
          aria-label={t.regenerate}
          title={t.regenerate}
          className={iconBtn}
          style={{ color: "inherit" }}
        >
          <RotateCcw size={14} />
        </button>
      )}
      <button
        type="button"
        onClick={() => setFeedback(feedback === "up" ? null : "up")}
        aria-label={t.goodResponse}
        aria-pressed={feedback === "up"}
        title={t.goodResponse}
        className={iconBtn}
        style={{ color: feedback === "up" ? "var(--accent)" : "inherit" }}
      >
        <ThumbsUp size={14} />
      </button>
      <button
        type="button"
        onClick={() => setFeedback(feedback === "down" ? null : "down")}
        aria-label={t.badResponse}
        aria-pressed={feedback === "down"}
        title={t.badResponse}
        className={iconBtn}
        style={{ color: feedback === "down" ? "var(--danger)" : "inherit" }}
      >
        <ThumbsDown size={14} />
      </button>
    </div>
  );
}
