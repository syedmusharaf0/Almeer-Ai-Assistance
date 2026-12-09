import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, Paperclip, Phone, Square, X } from "lucide-react";
import type { Strings } from "@/lib/strings";
import type { KnowledgeBase, Language } from "@/lib/types";

type Attachment = { id: string; name: string; file: File; status: "uploading" | "indexed" | "failed"; error?: string };

type ComposerProps = {
  t: Strings;
  isGenerating: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  knowledgeBases: KnowledgeBase[];
  activeKnowledgeBase: string;
  onKnowledgeBaseChange: (id: string) => void;
  onUploadFiles?: (files: File[]) => Promise<{ name: string; ok: boolean; error?: string }[]>;
  lang: Language;
  onOpenVoice?: () => void;
};

const MAX_CHARS = 2000;

export function Composer({
  t,
  isGenerating,
  onSend,
  onStop,
  knowledgeBases,
  activeKnowledgeBase,
  onKnowledgeBaseChange,
  onUploadFiles,
  lang,
  onOpenVoice,
}: ComposerProps) {
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ---- Voice input (Web Speech API: free, built into Chrome/Edge, no key) ----
  const recognitionRef = useRef<any>(null);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const baseTextRef = useRef("");

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => any) | undefined;
    setVoiceSupported(Boolean(Ctor));
    return () => {
      try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
    };
  }, []);

  function toggleVoice() {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => any) | undefined;
    if (!Ctor) return;
    if (listening) {
      try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
      setListening(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = lang === "ar" ? "ar-SA" : "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    baseTextRef.current = value;
    rec.onresult = (event: any) => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript as string;
        if (event.results[i].isFinal) finalText += transcript;
        else interim += transcript;
      }
      const base = baseTextRef.current ? `${baseTextRef.current} ` : "";
      setValue((base + finalText + interim).slice(0, MAX_CHARS));
      if (finalText) baseTextRef.current = (base + finalText).trim();
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  function handleSubmit() {
    const trimmed = value.trim();
    if (!trimmed || isGenerating) return;
    onSend(trimmed);
    setValue("");
    setAttachments([]);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const picked = Array.from(files);
    const next: Attachment[] = picked.map((f) => ({ id: crypto.randomUUID(), name: f.name, file: f, status: "uploading" }));
    setAttachments((prev) => [...prev, ...next]);
    if (!onUploadFiles) {
      setAttachments((prev) => prev.map((a) => (next.some((n) => n.id === a.id) ? { ...a, status: "failed", error: "Upload is not available" } : a)));
      return;
    }
    const results = await onUploadFiles(picked);
    setAttachments((prev) =>
      prev.map((a) => {
        const r = results.find((x) => x.name === a.name);
        if (!r) return a;
        return r.ok ? { ...a, status: "indexed" } : { ...a, status: "failed", error: r.error };
      })
    );
  }

  return (
    <div className="border-t px-4 py-3 sm:px-0" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-canvas)" }}>
      <div
        className="mx-auto flex w-full max-w-3xl flex-col gap-2 rounded-2xl border p-2 shadow-sm"
        style={{ borderColor: "var(--border-default)", backgroundColor: "var(--bg-surface)" }}
      >
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-1.5 pt-1">
            {attachments.map((a) => (
              <span
                key={a.id}
                className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
                style={{ borderColor: "var(--border-default)", color: "var(--text-secondary)" }}
                title={a.error ?? undefined}
              >
                {a.name}
                <span style={{ color: a.status === "failed" ? "var(--danger)" : "var(--accent-strong)" }}>
                  {a.status === "uploading" ? "…" : a.status === "indexed" ? "✓" : "✕"}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${a.name}`}
                  onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== a.id))}
                  className="rounded-full hover:opacity-70"
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}

        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, MAX_CHARS))}
          onKeyDown={handleKeyDown}
          placeholder={t.composerPlaceholder}
          rows={1}
          disabled={isGenerating}
          className="max-h-40 min-h-[40px] w-full resize-none bg-transparent px-2 py-1.5 text-[15px] outline-none placeholder:opacity-60 disabled:opacity-60"
          style={{ color: "var(--text-primary)" }}
          onInput={(e) => {
            const el = e.currentTarget;
            el.style.height = "auto";
            el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
          }}
        />

        {listening && (
          <p className="px-2 text-xs" style={{ color: "#c0392b" }}>
            {t.listening}
          </p>
        )}

        <div className="flex items-center justify-between px-1 pb-0.5">
          <div className="flex items-center gap-1">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.txt,.md,.csv,.docx,.html,.htm"
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              aria-label={t.attach}
              title={t.attach}
              onClick={() => fileInputRef.current?.click()}
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-(--bg-hover)"
              style={{ color: "var(--text-secondary)" }}
            >
              <Paperclip size={16} />
            </button>

            {onOpenVoice && (
              <button
                type="button"
                aria-label={t.voiceTalk}
                title={t.voiceTalk}
                onClick={onOpenVoice}
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-(--bg-hover)"
                style={{ color: "var(--text-secondary)" }}
              >
                <Phone size={16} />
              </button>
            )}

            {voiceSupported && (
              <button
                type="button"
                aria-label={listening ? t.listening : t.voiceInput}
                title={listening ? t.listening : t.voiceInput}
                onClick={toggleVoice}
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-(--bg-hover)"
                style={{ color: listening ? "#c0392b" : "var(--text-secondary)" }}
              >
                <Mic size={16} />
              </button>
            )}

            <select
              value={activeKnowledgeBase}
              onChange={(e) => onKnowledgeBaseChange(e.target.value)}
              aria-label={t.knowledgeBase}
              className="h-8 rounded-lg border bg-transparent px-2 text-xs outline-none"
              style={{ borderColor: "var(--border-default)", color: "var(--text-secondary)" }}
            >
              {knowledgeBases.map((kb) => (
                <option key={kb.id} value={kb.id}>
                  {kb.name}
                </option>
              ))}
            </select>

            {value.length > MAX_CHARS * 0.8 && (
              <span className="hidden text-xs sm:inline" style={{ color: "var(--text-tertiary)" }}>
                {value.length}/{MAX_CHARS} {t.charactersHint}
              </span>
            )}
          </div>

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label={t.stop}
              title={t.stop}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white transition-colors"
              style={{ backgroundColor: "var(--text-primary)" }}
            >
              <Square size={13} fill="currentColor" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!value.trim()}
              aria-label={t.send}
              title={t.send}
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-35"
              style={{ backgroundColor: "var(--accent)", color: "var(--text-on-accent)" }}
            >
              <ArrowUp size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
