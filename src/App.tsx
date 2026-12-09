import { useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage, Conversation, KnowledgeBase, Language, ThemeMode } from "@/lib/types";
import { strings } from "@/lib/strings";
import { sendMessage, uploadDocuments, type PipelineStage } from "@/lib/api";
import { mockConversations } from "@/data/mock-conversations";
import { mockMessages, mockMessagesArabic } from "@/data/mock-messages";
import { mockDocuments as initialDocuments } from "@/data/mock-documents";
import { AppSidebar, type AppView } from "@/components/layout/app-sidebar";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { ChatShell } from "@/components/chat/chat-shell";
import { DocumentLibrary } from "@/components/documents/document-library";
import { SettingsView } from "@/components/layout/settings-view";
import type { LibraryDocument } from "@/lib/types";

const KNOWLEDGE_BASES: KnowledgeBase[] = [
  { id: "kb-default", name: "Nebras Knowledge Base", documentCount: 1 },
];


export default function App() {
  const [language, setLanguage] = useState<Language>("en");
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [view, setView] = useState<AppView>("chat");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const [conversations, setConversations] = useState<Conversation[]>(mockConversations);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(mockConversations[0]?.id ?? null);
  const [messagesByConversation, setMessagesByConversation] = useState<Record<string, ChatMessage[]>>({
    [mockConversations[0].id]: mockMessages,
  });

  const [documents, setDocuments] = useState<LibraryDocument[]>(initialDocuments);
  const [activeKnowledgeBase, setActiveKnowledgeBase] = useState(KNOWLEDGE_BASES[0].id);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pipelineStage, setPipelineStage] = useState<PipelineStage | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const stopRef = useRef(false);

  const t = strings[language];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("dir", language === "ar" ? "rtl" : "ltr");
    document.documentElement.setAttribute("lang", language);
  }, [language]);

  const activeMessages = useMemo(
    () => (activeConversationId ? messagesByConversation[activeConversationId] ?? [] : []),
    [activeConversationId, messagesByConversation]
  );

  const activeConversation = conversations.find((c) => c.id === activeConversationId);

  function handleNewChat() {
    const id = crypto.randomUUID();
    const conv: Conversation = {
      id,
      title: t.conversationTitle,
      updatedAt: new Date().toISOString(),
      messageCount: 0,
    };
    setConversations((prev) => [conv, ...prev]);
    setMessagesByConversation((prev) => ({ ...prev, [id]: [] }));
    setActiveConversationId(id);
    setView("chat");
    sessionIdRef.current = null;
  }

  function handleSelectConversation(id: string) {
    setActiveConversationId(id);
    setView("chat");
    // Demo: show an Arabic sample thread when the Arabic UI is active and no messages exist yet.
    setMessagesByConversation((prev) => {
      if (prev[id]) return prev;
      return { ...prev, [id]: language === "ar" ? mockMessagesArabic : [] };
    });
  }

  function handleDeleteConversation(id: string) {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    setMessagesByConversation((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (activeConversationId === id) {
      setActiveConversationId(null);
    }
  }

  async function handleSend(question: string) {
    let convId = activeConversationId;
    if (!convId) {
      convId = crypto.randomUUID();
      const conv: Conversation = {
        id: convId,
        title: question.slice(0, 48),
        updatedAt: new Date().toISOString(),
        messageCount: 0,
      };
      setConversations((prev) => [conv, ...prev]);
      setActiveConversationId(convId);
    }

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    };
    const assistantId = crypto.randomUUID();
    const placeholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
      status: "streaming",
    };

    setMessagesByConversation((prev) => ({
      ...prev,
      [convId!]: [...(prev[convId!] ?? []), userMsg, placeholder],
    }));
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, title: c.messageCount === 0 ? question.slice(0, 48) : c.title, updatedAt: new Date().toISOString(), messageCount: c.messageCount + 2 }
          : c
      )
    );

    setIsGenerating(true);
    setPipelineStage(null);
    stopRef.current = false;

    try {
      const { message, sessionId } = await sendMessage(question, sessionIdRef.current, (partial) => {
        if (stopRef.current) return;
        setMessagesByConversation((prev) => ({
          ...prev,
          [convId!]: (prev[convId!] ?? []).map((m) =>
            m.id === assistantId ? { ...m, content: partial, status: "streaming" } : m
          ),
        }));
      }, (stage) => {
        if (!stopRef.current) setPipelineStage(stage);
      });
      sessionIdRef.current = sessionId;

      setMessagesByConversation((prev) => ({
        ...prev,
        [convId!]: (prev[convId!] ?? []).map((m) => (m.id === assistantId ? { ...message, id: assistantId } : m)),
      }));
    } catch {
      setMessagesByConversation((prev) => ({
        ...prev,
        [convId!]: (prev[convId!] ?? []).map((m) => (m.id === assistantId ? { ...m, status: "error" } : m)),
      }));
    } finally {
      setIsGenerating(false);
      setPipelineStage(null);
    }
  }

  async function handleShare(): Promise<boolean> {
    const msgs = activeMessages;
    if (msgs.length === 0) return false;
    const text = msgs
      .map((m) => `${m.role === "user" ? "You" : "Nebras Assistant"}: ${m.content}`)
      .join("\n\n");
    const full = `${activeConversation?.title ?? t.conversationTitle}\n\n${text}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: activeConversation?.title ?? "Nebras Assistant", text: full });
        return true;
      }
      await navigator.clipboard.writeText(full);
      return true;
    } catch {
      try {
        await navigator.clipboard.writeText(full);
        return true;
      } catch {
        return false;
      }
    }
  }

  function handleStop() {
    stopRef.current = true;
    setIsGenerating(false);
  }

  function handleRegenerate(messageId: string) {
    if (!activeConversationId) return;
    const msgs = messagesByConversation[activeConversationId] ?? [];
    const idx = msgs.findIndex((m) => m.id === messageId);
    const priorUser = [...msgs.slice(0, idx)].reverse().find((m) => m.role === "user");
    if (!priorUser) return;
    setMessagesByConversation((prev) => ({
      ...prev,
      [activeConversationId]: msgs.filter((m) => m.id !== messageId),
    }));
    handleSend(priorUser.content);
  }

  async function handleUploadFiles(
    files: File[] | FileList
  ): Promise<{ name: string; ok: boolean; error?: string }[]> {
    const fileArray = Array.from(files);
    const results: { name: string; ok: boolean; error?: string }[] = [];
    const newDocs: LibraryDocument[] = fileArray.map((f) => ({
      id: crypto.randomUUID(),
      title: f.name,
      fileType: (f.name.split(".").pop()?.toLowerCase() as LibraryDocument["fileType"]) ?? "pdf",
      sizeLabel: `${(f.size / 1024).toFixed(0)} KB`,
      owner: t.profile,
      status: "uploading",
      progress: 30,
      updatedAt: new Date().toISOString(),
    }));
    setDocuments((prev) => [...newDocs, ...prev]);

    // Real upload: backend extracts text, chunks, embeds and indexes into
    // Qdrant, so chat answers from these files with citations.
    for (const [index, file] of fileArray.entries()) {
      const docId = newDocs[index].id;
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, status: "processing", progress: 70 } : d))
      );
      try {
        const result = await uploadDocuments([file]);
        const failed = result.errors.find((e) => e.name === file.name);
        if (failed) throw new Error(failed.error);
        results.push({ name: file.name, ok: true });
        setDocuments((prev) =>
          prev.map((d) => (d.id === docId ? { ...d, status: "indexed", progress: undefined } : d))
        );
      } catch (e) {
        results.push({ name: file.name, ok: false, error: e instanceof Error ? e.message : "Upload failed" });
        setDocuments((prev) =>
          prev.map((d) => (d.id === docId ? { ...d, status: "failed", progress: undefined } : d))
        );
      }
    }
    return results;
  }

  function handleRetryDocument(id: string) {
    // The original File object is gone after a failed upload; ask for it again
    // by removing the failed entry so the user can re-select the file.
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  }

  function handleDeleteDocument(id: string) {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  }


  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ backgroundColor: "var(--bg-canvas)" }}>
      <AppSidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        view={view}
        onNavigate={setView}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((v) => !v)}
        theme={theme}
        onToggleTheme={() => setTheme((v) => (v === "light" ? "dark" : "light"))}
        language={language}
        onToggleLanguage={() => setLanguage((v) => (v === "en" ? "ar" : "en"))}
        t={t}
      />

      <MobileNavigation
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        view={view}
        onNavigate={setView}
        theme={theme}
        onToggleTheme={() => setTheme((v) => (v === "light" ? "dark" : "light"))}
        language={language}
        onToggleLanguage={() => setLanguage((v) => (v === "en" ? "ar" : "en"))}
        t={t}
      />

      {view === "chat" && (
        <ChatShell
          title={activeConversation?.title ?? t.conversationTitle}
          messages={activeMessages}
          isGenerating={isGenerating}
          onSend={handleSend}
          onStop={handleStop}
          onRegenerate={handleRegenerate}
          t={t}
          lang={language}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          knowledgeBases={KNOWLEDGE_BASES}
          activeKnowledgeBase={activeKnowledgeBase}
          onKnowledgeBaseChange={setActiveKnowledgeBase}
          pipelineStage={pipelineStage}
          onShare={handleShare}
          onUploadFiles={handleUploadFiles}
          onOpenVoice={() => setVoiceOpen(true)}
          voiceOpen={voiceOpen}
          onCloseVoice={() => setVoiceOpen(false)}
        />
      )}

      {view === "library" && (
        <div className="flex-1 overflow-y-auto scroll-thin">
          <DocumentLibrary
            documents={documents}
            t={t}
            lang={language}
            onUploadFiles={handleUploadFiles}
            onRetry={handleRetryDocument}
            onDelete={handleDeleteDocument}
          />
        </div>
      )}

      {view === "settings" && (
        <div className="flex-1 overflow-y-auto scroll-thin">
          <SettingsView t={t} theme={theme} onThemeChange={setTheme} language={language} onLanguageChange={setLanguage} />
        </div>
      )}
    </div>
  );
}
