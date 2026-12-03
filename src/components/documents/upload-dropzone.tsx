import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import type { Strings } from "@/lib/strings";

type UploadDropzoneProps = {
  t: Strings;
  onFiles: (files: FileList) => void;
};

export function UploadDropzone({ t, onFiles }: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
      }}
      className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors"
      style={{
        borderColor: isDragging ? "var(--accent)" : "var(--border-default)",
        backgroundColor: isDragging ? "var(--accent-soft)" : "var(--bg-surface)",
      }}
    >
      <UploadCloud size={28} style={{ color: "var(--text-tertiary)" }} />
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
        {t.uploadTitle}{" "}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="font-medium underline underline-offset-2"
          style={{ color: "var(--accent-strong)" }}
        >
          {t.browseFiles}
        </button>
      </p>
      <p className="text-xs" style={{ color: "var(--text-tertiary)" }}>
        {t.supportedTypes}
      </p>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        accept=".pdf,.docx,.txt,.md,.csv"
        onChange={(e) => e.target.files && onFiles(e.target.files)}
      />
    </div>
  );
}
