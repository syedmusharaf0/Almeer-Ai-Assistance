import type { Language, ThemeMode } from "@/lib/types";
import type { Strings } from "@/lib/strings";

type SettingsViewProps = {
  t: Strings;
  theme: ThemeMode;
  onThemeChange: (t: ThemeMode) => void;
  language: Language;
  onLanguageChange: (l: Language) => void;
};

export function SettingsView({ t, theme, onThemeChange, language, onLanguageChange }: SettingsViewProps) {
  const row = "flex items-center justify-between rounded-xl border px-4 py-3.5";

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <h1 className="mb-5 text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
        {t.settings}
      </h1>

      <div className="space-y-3">
        <div className={row} style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}>
          <div>
            <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              {t.theme}
            </p>
            <p className="text-xs" style={{ color: "var(--text-tertiary)" }}>
              {t.light} / {t.dark}
            </p>
          </div>
          <div className="flex overflow-hidden rounded-lg border" style={{ borderColor: "var(--border-default)" }}>
            {(["light", "dark"] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onThemeChange(mode)}
                className="px-3 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: theme === mode ? "var(--accent)" : "transparent",
                  color: theme === mode ? "var(--text-on-accent)" : "var(--text-secondary)",
                }}
              >
                {mode === "light" ? t.light : t.dark}
              </button>
            ))}
          </div>
        </div>

        <div className={row} style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}>
          <div>
            <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              {t.language}
            </p>
            <p className="text-xs" style={{ color: "var(--text-tertiary)" }}>
              English / العربية
            </p>
          </div>
          <div className="flex overflow-hidden rounded-lg border" style={{ borderColor: "var(--border-default)" }}>
            {(["en", "ar"] as Language[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onLanguageChange(l)}
                className="px-3 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: language === l ? "var(--accent)" : "transparent",
                  color: language === l ? "var(--text-on-accent)" : "var(--text-secondary)",
                }}
              >
                {l === "en" ? "English" : "العربية"}
              </button>
            ))}
          </div>
        </div>

        <div className={row} style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}>
          <div>
            <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              {t.knowledgeBase}
            </p>
            <p className="text-xs" style={{ color: "var(--text-tertiary)" }}>
              Nebras Knowledge Base · Qdrant hybrid search
            </p>
          </div>
          <span
            className="rounded-full px-2.5 py-1 text-xs font-medium"
            style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
          >
            {t.status.indexed}
          </span>
        </div>
      </div>
    </div>
  );
}
