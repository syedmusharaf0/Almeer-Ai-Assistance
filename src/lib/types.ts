export type Language = "en" | "ar";

export type ThemeMode = "light" | "dark";

export type FileType = "pdf" | "docx" | "txt" | "md" | "csv" | "other";

export type DocumentStatus = "uploading" | "processing" | "indexed" | "failed";

export type Conversation = {
  id: string;
  title: string;
  updatedAt: string;
  messageCount: number;
  pinned?: boolean;
};

export type KnowledgeBase = {
  id: string;
  name: string;
  documentCount: number;
};

export type SourceDocument = {
  id: string;
  citationIndex?: number;
  title: string;
  fileType: FileType;
  section?: string;
  page?: number;
  snippet: string;
  relevanceScore?: number;
  updatedAt: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  status?: "streaming" | "complete" | "error";
  sources?: SourceDocument[];
  noSourceFound?: boolean;
};

export type LibraryDocument = {
  id: string;
  title: string;
  fileType: FileType;
  sizeLabel: string;
  owner: string;
  status: DocumentStatus;
  progress?: number;
  pageCount?: number;
  updatedAt: string;
};
