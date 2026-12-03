import { useMemo, useState } from "react";
import {
  ChevronsLeft,
  ChevronsRight,
  FileStack,
  MoreHorizontal,
  Moon,
  Pencil,
  PlusCircle,
  Search,
  Settings,
  Sun,
  Trash2,
} from "lucide-react";
import type { Conversation, Language, ThemeMode } from "@/lib/types";
import type { Strings } from "@/lib/strings";
import { cn, groupByDate } from "@/lib/utils";
import { LogoMark } from "./logo-mark";

export type AppView = "chat" | "library" | "settings";

type AppSidebarProps = {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  view: AppView;
  onNavigate: (view: AppView) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  language: Language;
  onToggleLanguage: () => void;
  t: Strings;
};

export function AppSidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  view,
  onNavigate,
  collapsed,
  onToggleCollapsed,
  theme,
  onToggleTheme,
  language,
  onToggleLanguage,
  t,
}: AppSidebarProps) {
  const [query, setQuery] = useState("");
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null);

  const filtered = useMemo(
    () => conversations.filter((c) => c.title.toLowerCase().includes(query.toLowerCase())),
    [conversations, query]
  );

  const pinned = filtered.filter((c) => c.pinned);
  const rest = filtered.filter((c) => !c.pinned);
  const grouped = groupByDate(rest, { today: t.today, yesterday: t.yesterday, earlier: t.earlier });

  if (collapsed) {
    return (
      <div
        className="hidden h-full w-16 shrink-0 flex-col items-center gap-3 border-e py-4 lg:flex"
        style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-sidebar)" }}
      >
        <LogoMark />
        <button
          type="button"
          onClick={onNewChat}
          aria-label={t.newChat}
          title={t.newChat}
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-(--bg-hover)"
          style={{ color: "var(--accent)" }}
        >
          <PlusCircle size={19} />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("library")}
          aria-label={t.documentLibrary}
          title={t.documentLibrary}
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-(--bg-hover)"
          style={{ color: view === "library" ? "var(--accent)" : "var(--text-secondary)" }}
        >
          <FileStack size={18} />
        </button>
        <div className="flex-1" />
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={t.expandSidebar}
          title={t.expandSidebar}
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-(--bg-hover)"
          style={{ color: "var(--text-tertiary)" }}
        >
          <ChevronsRight size={17} className={language === "ar" ? "rotate-180" : ""} />
        </button>
      </div>
    );
  }

  return (
    <div
      className="hidden h-full w-72 shrink-0 flex-col border-e lg:flex"
      style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-sidebar)" }}
    >
      <SidebarBody
        {...{
          conversations: filtered,
          pinned,
          grouped,
          activeConversationId,
          onSelectConversation,
          onNewChat,
          onDeleteConversation,
          view,
          onNavigate,
          onToggleCollapsed,
          theme,
          onToggleTheme,
          language,
          onToggleLanguage,
          t,
          query,
          setQuery,
          menuOpenFor,
          setMenuOpenFor,
          showCollapse: true,
        }}
      />
    </div>
  );
}

type SidebarBodyProps = {
  conversations: Conversation[];
  pinned: Conversation[];
  grouped: { label: string; items: Conversation[] }[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  view: AppView;
  onNavigate: (view: AppView) => void;
  onToggleCollapsed?: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  language: Language;
  onToggleLanguage: () => void;
  t: Strings;
  query: string;
  setQuery: (q: string) => void;
  menuOpenFor: string | null;
  setMenuOpenFor: (id: string | null) => void;
  showCollapse: boolean;
};

export function SidebarBody({
  pinned,
  grouped,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  view,
  onNavigate,
  onToggleCollapsed,
  theme,
  onToggleTheme,
  language,
  onToggleLanguage,
  t,
  query,
  setQuery,
  menuOpenFor,
  setMenuOpenFor,
  showCollapse,
}: SidebarBodyProps) {
  const row = (c: Conversation) => (
    <div key={c.id} className="group relative">
      <button
        type="button"
        onClick={() => onSelectConversation(c.id)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm transition-colors"
        style={{
          backgroundColor: activeConversationId === c.id && view === "chat" ? "var(--bg-selected)" : "transparent",
          color: "var(--text-primary)",
        }}
      >
        <span className="min-w-0 flex-1 truncate">{c.title}</span>
      </button>
      <button
        type="button"
        aria-label={t.moreActions}
        onClick={() => setMenuOpenFor(menuOpenFor === c.id ? null : c.id)}
        className="absolute end-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md opacity-0 transition-opacity group-hover:opacity-100"
        style={{ backgroundColor: "var(--bg-sidebar)", color: "var(--text-tertiary)" }}
      >
        <MoreHorizontal size={14} />
      </button>
      {menuOpenFor === c.id && (
        <div
          className="absolute end-1.5 top-8 z-10 w-36 overflow-hidden rounded-lg border py-1 shadow-md"
          style={{ borderColor: "var(--border-default)", backgroundColor: "var(--bg-surface-raised)" }}
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-1.5 text-start text-xs hover:bg-(--bg-hover)"
            style={{ color: "var(--text-primary)" }}
          >
            <Pencil size={12} /> {t.rename}
          </button>
          <button
            type="button"
            onClick={() => {
              onDeleteConversation(c.id);
              setMenuOpenFor(null);
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-start text-xs hover:bg-(--bg-hover)"
            style={{ color: "var(--danger)" }}
          >
            <Trash2 size={12} /> {t.delete}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="flex items-center gap-2 px-4 pb-1 pt-4">
        <LogoMark />
        <span className="text-[15px] font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
          {t.productName}
        </span>
        {showCollapse && onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={t.collapseSidebar}
            title={t.collapseSidebar}
            className="ms-auto flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover)"
            style={{ color: "var(--text-tertiary)" }}
          >
            <ChevronsLeft size={16} className={language === "ar" ? "rotate-180" : ""} />
          </button>
        )}
      </div>

      <div className="px-3 pb-3 pt-2">
        <button
          type="button"
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
          style={{ backgroundColor: "var(--accent)", color: "var(--text-on-accent)" }}
        >
          <PlusCircle size={15} />
          {t.newChat}
        </button>
      </div>

      <div className="px-3 pb-2">
        <div
          className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5"
          style={{ borderColor: "var(--border-default)" }}
        >
          <Search size={14} style={{ color: "var(--text-tertiary)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchConversations}
            className="w-full bg-transparent text-xs outline-none placeholder:opacity-70"
            style={{ color: "var(--text-primary)" }}
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto scroll-thin px-3 pb-2">
        {pinned.length > 0 && (
          <div className="mb-2">
            <p className="px-2.5 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
              📌 {t.today}
            </p>
            <div className="space-y-0.5">{pinned.map(row)}</div>
          </div>
        )}
        {grouped.map((group) => (
          <div key={group.label} className="mb-2">
            <p className="px-2.5 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
              {group.label}
            </p>
            <div className="space-y-0.5">{group.items.map(row)}</div>
          </div>
        ))}
      </nav>

      <div className="border-t px-3 py-2" style={{ borderColor: "var(--border-subtle)" }}>
        <button
          type="button"
          onClick={() => onNavigate("library")}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors"
          style={{
            backgroundColor: view === "library" ? "var(--bg-selected)" : "transparent",
            color: "var(--text-primary)",
          }}
        >
          <FileStack size={16} style={{ color: "var(--text-secondary)" }} />
          {t.documentLibrary}
        </button>
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors"
          style={{
            backgroundColor: view === "settings" ? "var(--bg-selected)" : "transparent",
            color: "var(--text-primary)",
          }}
        >
          <Settings size={16} style={{ color: "var(--text-secondary)" }} />
          {t.settings}
        </button>
      </div>

      <div className="flex items-center gap-2 border-t px-4 py-3" style={{ borderColor: "var(--border-subtle)" }}>
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
          style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent-strong)" }}
        >
          OA
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium" style={{ color: "var(--text-primary)" }}>
            {t.profile}
          </p>
          <p className="truncate text-[11px]" style={{ color: "var(--text-tertiary)" }}>
            {t.profileRole}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={t.theme}
          title={t.theme}
          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-(--bg-hover)"
          style={{ color: "var(--text-secondary)" }}
        >
          {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
        </button>
        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label={t.language}
          title={t.language}
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-md text-[11px] font-semibold hover:bg-(--bg-hover)"
          )}
          style={{ color: "var(--text-secondary)" }}
        >
          {language === "en" ? "ع" : "EN"}
        </button>
      </div>
    </>
  );
}
