import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import type { ChatMessage, KnowledgeBase, Language } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { ChatHeader } from "./chat-header";
import { MessageBubble } from "./message-bubble";
import { SuggestedQuestions } from "./suggested-questions";
import { Composer } from "./composer";
import { SourcePanel } from "./source-panel";

type ChatShellProps = {
  title: string;
  messages: ChatMessage[];
  isGenerating: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  onRegenerate: (messageId: string) => void;
  t: Strings;
  lang: Language;
  onOpenMobileNav: () => void;
  knowledgeBases: KnowledgeBase[];
  activeKnowledgeBase: string;
  onKnowledgeBaseChange: (id: string) => void;
  activeCitation: { messageId: string; index: number } | null;
  onSelectCitation: (messageId: string, index: number) => void;
  onCloseCitation: () => void;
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
  onOpenMobileNav,
  knowledgeBases,
  activeKnowledgeBase,
  onKnowledgeBaseChange,
  activeCitation,
  onSelectCitation,
  onCloseCitation,
}: ChatShellProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, messages[messages.length - 1]?.content]);

  const activeMessage = activeCitation ? messages.find((m) => m.id === activeCitation.messageId) : undefined;
  const activeSources = activeMessage?.sources ?? [];

  return (
    <div className="flex h-full min-w-0 flex-1">
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <ChatHeader title={title} t={t} onOpenMobileNav={onOpenMobileNav} />

        <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-thin">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center gap-6 px-4 text-center">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{ backgroundColor: "var(--accent-soft)" }}
              >
                <Sparkles size={22} style={{ color: "var(--accent-strong)" }} />
              </div>
              <div>
                <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>
                  {t.welcomeTitle}
                </h2>
                <p className="mt-1.5 text-sm" style={{ color: "var(--text-secondary)" }}>
                  {t.welcomeSubtitle}
                </p>
              </div>
              <SuggestedQuestions questions={t.suggested} onSelect={onSend} />
            </div>
          ) : (
            <div className="mx-auto max-w-3xl py-4">
              {messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  t={t}
                  activeCitation={activeCitation?.messageId === m.id ? activeCitation.index : null}
                  onSelectCitation={onSelectCitation}
                  onRegenerate={m.role === "assistant" ? () => onRegenerate(m.id) : undefined}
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
        />
      </div>

      {activeCitation && activeSources.length > 0 && (
        <div className="hidden lg:block">
          <SourcePanel
            sources={activeSources}
            activeIndex={activeCitation.index - 1}
            onClose={onCloseCitation}
            onNavigate={(next) => onSelectCitation(activeCitation.messageId, next + 1)}
            t={t}
            lang={lang}
          />
        </div>
      )}

      {activeCitation && activeSources.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
          <SourcePanel
            sources={activeSources}
            activeIndex={activeCitation.index - 1}
            onClose={onCloseCitation}
            onNavigate={(next) => onSelectCitation(activeCitation.messageId, next + 1)}
            t={t}
            lang={lang}
            variant="sheet"
          />
        </div>
      )}
    </div>
  );
}
