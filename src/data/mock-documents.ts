import type { LibraryDocument } from "@/lib/types";

export const mockDocuments: LibraryDocument[] = [
  {
    id: "nebras-knowledge-base",
    title: "Nebras_Master_RAG_Corpus.pdf",
    fileType: "pdf",
    sizeLabel: "98 KB",
    owner: "Nebras Team",
    status: "indexed",
    pageCount: 24,
    updatedAt: new Date().toISOString(),
  },
];
