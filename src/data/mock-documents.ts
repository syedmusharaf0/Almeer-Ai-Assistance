import type { LibraryDocument } from "@/lib/types";

export const mockDocuments: LibraryDocument[] = [
  {
    id: "almeer-knowledge-base",
    title: "AlMeer_Saudi_RAG_Knowledge_Base.pdf",
    fileType: "pdf",
    sizeLabel: "98 KB",
    owner: "Almeer Team",
    status: "indexed",
    pageCount: 24,
    updatedAt: new Date().toISOString(),
  },
];
