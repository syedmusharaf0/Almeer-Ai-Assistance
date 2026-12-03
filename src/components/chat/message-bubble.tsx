import { AlertCircle, Sparkles } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { MarkdownLite } from "./markdown-lite";
import { MessageActions } from "./message-actions";
import { SourceCard } from "./source-card";

type MessageBubbleProps = {
  message: ChatMessage;
  t: Strings;
  activeCitation: number | null;
  onSelectCitation: (messageId: string, index: number) => void;
  onRegenerate?: () => void;
};

export function MessageBubble({ message, t, activeCitation, onSelectCitation, onRegenerate }: MessageBubbleProps) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end px-4 py-2 sm:px-0">
        <div
          className="max-w-[75%] rounded-2xl rounded-ee-md px-4 py-2.5 text-[15px] leading-relaxed"
          style={{ backgroundColor: "var(--accent)", color: "var(--text-on-accent)" }}
        >
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 px-4 py-3 sm:px-0">
      <div
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: "var(--accent-soft)" }}
        aria-hidden
      >
        <Sparkles size={14} style={{ color: "var(--accent-strong)" }} />
      </div>

      <div className="min-w-0 max-w-[85%] flex-1">
        {message.status === "streaming" && message.content.length === 0 ? (
          <div className="flex items-center gap-1 py-1" role="status" aria-label={t.thinking}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="typing-dot h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--text-tertiary)", animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        ) : message.status === "error" ? (
          <div
            className="flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm"
            style={{ borderColor: "var(--danger)", backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{t.errorAnswer}</span>
          </div>
        ) : (
          <div style={{ color: "var(--text-primary)" }}>
            <MarkdownLite
              content={message.content}
              activeCitation={activeCitation}
              onSelectCitation={(i) => onSelectCitation(message.id, i)}
            />
          </div>
        )}

        {message.noSourceFound && message.status === "complete" && (
          <p className="mt-2 text-xs italic" style={{ color: "var(--text-tertiary)" }}>
            {t.noSourceFound}
          </p>
        )}

        {message.sources && message.sources.length > 0 && message.status !== "streaming" && (
          <div className="mt-3">
            <p className="mb-1.5 text-xs font-medium" style={{ color: "var(--text-tertiary)" }}>
              {t.sourcesLabel}
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {message.sources.map((s, i) => (
                <SourceCard
                  key={s.id}
                  source={s}
                  index={i + 1}
                  active={activeCitation === i + 1}
                  onSelect={() => onSelectCitation(message.id, i + 1)}
                  t={t}
                />
              ))}
            </div>
          </div>
        )}

        {message.status === "complete" && (
          <MessageActions content={message.content} t={t} onRegenerate={onRegenerate} />
        )}
      </div>
    </div>
  );
}
