import { FileSpreadsheet, FileText, File as FileGeneric } from "lucide-react";
import type { FileType } from "@/lib/types";

export function FileIcon({ type, size = 16 }: { type: FileType; size?: number }) {
  const color =
    type === "pdf" ? "#b3432b" : type === "docx" ? "#2c4866" : type === "csv" ? "#3f7a51" : "var(--text-tertiary)";

  if (type === "csv") return <FileSpreadsheet size={size} color={color} />;
  if (type === "pdf" || type === "docx" || type === "md" || type === "txt")
    return <FileText size={size} color={color} />;
  return <FileGeneric size={size} color={color} />;
}
