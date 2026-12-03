import { useState } from "react";
import { X } from "lucide-react";
import type { Conversation, Language, ThemeMode } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { SidebarBody, type AppView } from "./app-sidebar";

type MobileNavigationProps = {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  view: AppView;
  onNavigate: (view: AppView) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  language: Language;
  onToggleLanguage: () => void;
  t: Strings;
};

export function MobileNavigation(props: MobileNavigationProps) {
  const { open, onClose } = props;
  const [query, setQuery] = useState("");
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null);

  if (!open) return null;

  const filtered = props.conversations.filter((c) => c.title.toLowerCase().includes(query.toLowerCase()));
  const pinned = filtered.filter((c) => c.pinned);
  const grouped = [{ label: props.t.today, items: filtered.filter((c) => !c.pinned) }].filter(
    (g) => g.items.length > 0
  );

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      <div
        className="relative flex h-full w-80 max-w-[85%] flex-col"
        style={{ backgroundColor: "var(--bg-sidebar)" }}
        role="dialog"
        aria-modal="true"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={props.t.close}
          className="absolute end-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-lg hover:bg-(--bg-hover)"
          style={{ color: "var(--text-secondary)" }}
        >
          <X size={18} />
        </button>
        <SidebarBody
          conversations={filtered}
          pinned={pinned}
          grouped={grouped}
          activeConversationId={props.activeConversationId}
          onSelectConversation={(id) => {
            props.onSelectConversation(id);
            onClose();
          }}
          onNewChat={() => {
            props.onNewChat();
            onClose();
          }}
          onDeleteConversation={props.onDeleteConversation}
          view={props.view}
          onNavigate={(v) => {
            props.onNavigate(v);
            onClose();
          }}
          theme={props.theme}
          onToggleTheme={props.onToggleTheme}
          language={props.language}
          onToggleLanguage={props.onToggleLanguage}
          t={props.t}
          query={query}
          setQuery={setQuery}
          menuOpenFor={menuOpenFor}
          setMenuOpenFor={setMenuOpenFor}
          showCollapse={false}
        />
      </div>
    </div>
  );
}
