import { useEffect, useRef } from "react";
import { NEBRAS_LOGO_MARK } from "@/lib/logo";
import type { ChatMessage, KnowledgeBase, Language } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { ChatHeader } from "./chat-header";
import { VoiceMode } from "./voice-mode";
import { MessageBubble } from "./message-bubble";
import { SuggestedQuestions } from "./suggested-questions";
import type { PipelineStage } from "@/lib/api";
import { Composer } from "./composer";

type ChatShellProps = {
  title: string;
  messages: ChatMessage[];
  isGenerating: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  onRegenerate: (messageId: string) => void;
  t: Strings;
  lang: Language; // kept for future language-aware views
  pipelineStage?: PipelineStage | null;
  onShare?: () => Promise<boolean>;
  onOpenVoice?: () => void;
  voiceOpen?: boolean;
  onCloseVoice?: () => void;
  onUploadFiles?: (files: File[]) => Promise<{ name: string; ok: boolean; error?: string }[]>;
  onOpenMobileNav: () => void;
  knowledgeBases: KnowledgeBase[];
  activeKnowledgeBase: string;
  onKnowledgeBaseChange: (id: string) => void;
};

export function ChatShell({
  title,
  messages,
  isGenerating,
  onSend,
  onStop,
  onRegenerate,
  t,
  lang,
  pipelineStage,
  onShare,
  onOpenVoice,
  voiceOpen,
  onCloseVoice,
  onUploadFiles,
  onOpenMobileNav,
  knowledgeBases,
  activeKnowledgeBase,
  onKnowledgeBaseChange,
}: ChatShellProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, messages[messages.length - 1]?.content]);

  return (
    <div className="flex h-full min-w-0 flex-1">
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <ChatHeader title={title} t={t} onOpenMobileNav={onOpenMobileNav} onShare={onShare} />

        <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-thin">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center gap-6 px-4 text-center">
              <div
                className="inline-flex items-center rounded-xl px-4 py-2"
                style={{ backgroundColor: "#ffffff" }}
              >
                <img
                  src={NEBRAS_LOGO_MARK}
                  alt="Nebras Company Ltd"
                  style={{ height: 96, width: 96, objectFit: "contain" }}
                />
              </div>
              <div>
                <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>
                  {t.welcomeTitle}
                </h2>
                <p className="mt-1.5 text-sm" style={{ color: "var(--text-secondary)" }}>
                  {t.welcomeSubtitle}
                </p>
              </div>
              <SuggestedQuestions questions={t.suggested} onSelect={onSend} t={t} />
            </div>
          ) : (
            <div className="mx-auto max-w-3xl py-4">
              {messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  t={t}
                  onRegenerate={m.role === "assistant" ? () => onRegenerate(m.id) : undefined}
                  realStage={m.status === "streaming" && m.content.length === 0 ? pipelineStage : null}
                />
              ))}
            </div>
          )}
        </div>

        <Composer
          t={t}
          isGenerating={isGenerating}
          onSend={onSend}
          onStop={onStop}
          knowledgeBases={knowledgeBases}
          activeKnowledgeBase={activeKnowledgeBase}
          onKnowledgeBaseChange={onKnowledgeBaseChange}
          onUploadFiles={onUploadFiles}
          lang={lang}
          onOpenVoice={onOpenVoice}
        />
        {voiceOpen && onCloseVoice && (
          <VoiceMode open={voiceOpen} onClose={onCloseVoice} lang={lang} t={t} />
        )}
      </div>


    </div>
  );
}
