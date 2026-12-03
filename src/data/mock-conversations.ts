import type { Conversation } from "@/lib/types";

export const mockConversations: Conversation[] = [
  {
    id: "welcome",
    title: "About Almeer Saudi",
    updatedAt: new Date().toISOString(),
    messageCount: 2,
    pinned: true,
  },
];
