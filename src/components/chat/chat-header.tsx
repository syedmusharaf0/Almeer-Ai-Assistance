import { useState } from "react";
import { Check, Menu, Share2 } from "lucide-react";
import type { Strings } from "@/lib/strings";

type ChatHeaderProps = {
  title: string;
  t: Strings;
  onOpenMobileNav: () => void;
  onShare?: () => Promise<boolean>;
};

export function ChatHeader({ title, t, onOpenMobileNav, onShare }: ChatHeaderProps) {
  const [shared, setShared] = useState(false);

  async function handleShare() {
    if (!onShare) return;
    const ok = await onShare();
    if (ok) {
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    }
  }

  return (
    <header
      className="flex h-14 shrink-0 items-center justify-between border-b px-3 sm:px-5"
      style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-canvas)" }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation"
          className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-(--bg-hover) lg:hidden"
          style={{ color: "var(--text-secondary)" }}
        >
          <Menu size={18} />
        </button>
        <h1 className="truncate text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleShare}
          aria-label={shared ? t.shareCopied : t.share}
          title={shared ? t.shareCopied : t.share}
          className="hidden h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors hover:bg-(--bg-hover) sm:flex"
          style={{ color: shared ? "var(--accent-strong)" : "var(--text-secondary)" }}
        >
          {shared ? <Check size={14} /> : <Share2 size={14} />}
          {shared ? t.shareCopied : t.share}
        </button>
      </div>
    </header>
  );
}
