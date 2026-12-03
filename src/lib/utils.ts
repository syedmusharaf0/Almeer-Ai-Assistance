import { clsx, type ClassValue } from "clsx";
import type { Conversation, Language } from "@/lib/types";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

export function formatRelativeTime(isoDate: string, lang: Language): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const rtf = new Intl.RelativeTimeFormat(lang === "ar" ? "ar" : "en", { numeric: "auto" });
  if (minutes < 1) return rtf.format(0, "minute");
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (hours < 24) return rtf.format(-hours, "hour");
  if (days < 30) return rtf.format(-days, "day");
  return date.toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function groupByDate(
  conversations: Conversation[],
  labels: { today: string; yesterday: string; earlier: string }
): { label: string; items: Conversation[] }[] {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const today = startOfDay(new Date());
  const yesterday = today - 24 * 60 * 60 * 1000;

  const groups: Record<string, Conversation[]> = {
    [labels.today]: [],
    [labels.yesterday]: [],
    [labels.earlier]: [],
  };

  for (const conversation of conversations) {
    const time = startOfDay(new Date(conversation.updatedAt));
    if (time >= today) groups[labels.today].push(conversation);
    else if (time >= yesterday) groups[labels.yesterday].push(conversation);
    else groups[labels.earlier].push(conversation);
  }

  return [labels.today, labels.yesterday, labels.earlier]
    .map((label) => ({ label, items: groups[label] }))
    .filter((group) => group.items.length > 0);
}
