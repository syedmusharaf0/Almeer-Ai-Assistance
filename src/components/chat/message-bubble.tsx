import { AlertCircle, Sparkles } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { MarkdownLite } from "./markdown-lite";
import { MessageActions } from "./message-actions";
import { ThinkingPipeline } from "./thinking-pipeline";
import type { PipelineStage } from "@/lib/api";

type MessageBubbleProps = {
  message: ChatMessage;
  t: Strings;
  onRegenerate?: () => void;
  realStage?: PipelineStage | null;
};

export function MessageBubble({ message, t, onRegenerate, realStage }: MessageBubbleProps) {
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
          <ThinkingPipeline t={t} realStage={realStage} />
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
            <MarkdownLite content={message.content} />
          </div>
        )}

        {message.status === "complete" && (
          <MessageActions content={message.content} t={t} onRegenerate={onRegenerate} />
        )}
      </div>
    </div>
  );
}
