import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Strings } from "@/lib/strings";
import type { Language } from "@/lib/types";
import { NEBRAS_LOGO_MARK } from "@/lib/logo";
import { VoiceSession, type VoiceState } from "@/lib/voice";

type VoiceModeProps = {
  open: boolean;
  onClose: () => void;
  lang: Language;
  t: Strings;
};

export function VoiceMode({ open, onClose, lang, t }: VoiceModeProps) {
  const [state, setState] = useState<VoiceState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [youText, setYouText] = useState("");
  const [nebrasText, setNebrasText] = useState("");
  const sessionRef = useRef<VoiceSession | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setYouText("");
    setNebrasText("");
    const session = new VoiceSession(lang, {
      onState: (s) => setState(s),
      onTranscript: (who, text) => {
        if (who === "you") setYouText(text);
        else setNebrasText(text);
      },
      onError: (message) => {
        setError(message);
        setState("error");
      },
    });
    sessionRef.current = session;
    session.start().catch((err: Error) => {
      setError(err.message || "Voice is not available right now.");
      setState("error");
    });
    return () => {
      void sessionRef.current?.stop();
      sessionRef.current = null;
    };
  }, [open, lang]);

  if (!open) return null;

  const stateLabel =
    state === "connecting"
      ? t.voiceConnecting
      : state === "listening"
        ? t.voiceListening
        : state === "speaking"
          ? t.voiceSpeaking
          : state === "error"
            ? t.voiceError
            : t.voiceTapToTalk;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{ backgroundColor: "var(--bg-canvas)" }}
      role="dialog"
      aria-label={t.voiceTalk}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border transition-colors hover:bg-(--bg-hover)"
        style={{ borderColor: "var(--border-default)", color: "var(--text-secondary)" }}
      >
        <X size={18} />
      </button>

      <div className="flex flex-col items-center gap-7 px-4">
        <button
          type="button"
          aria-label={t.voiceTalk}
          className={`flex h-48 w-48 items-center justify-center overflow-hidden rounded-full shadow-lg ${
            state === "listening" ? "animate-pulse" : ""
          }`}
          style={{
            backgroundColor: "#ffffff",
            boxShadow: "0 0 60px rgba(0,0,0,0.15)",
            transform: state === "speaking" ? "scale(1.06)" : "scale(1)",
            transition: "transform 0.4s ease",
          }}
        >
          <img src={NEBRAS_LOGO_MARK} alt="Nebras Company Ltd" className="h-full w-full object-cover" />
        </button>

        <p className="text-center text-[15px]" style={{ color: "var(--text-secondary)" }}>
          <b style={{ color: "var(--text-primary)" }}>Nebras</b> — {stateLabel}
        </p>

        <div className="min-h-[54px] w-full max-w-xl text-center text-[17px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
          {error ? (
            <span style={{ color: "#c0392b" }}>{error}</span>
          ) : nebrasText ? (
            <span>
              <span className="mb-1 block text-xs uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                {t.voiceNebrasSays}
              </span>
              {nebrasText}
            </span>
          ) : youText ? (
            <span>
              <span className="mb-1 block text-xs uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                {t.voiceYouSaid}
              </span>
              {youText}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-6 py-3 text-[15px] font-medium text-white"
          style={{ backgroundColor: "#dc2626" }}
        >
          ✕ {t.voiceEnd}
        </button>
      </div>

      <p className="absolute bottom-5 text-xs" style={{ color: "var(--text-secondary)" }}>
        {t.voicePoweredBy}
      </p>
    </div>
  );
}
