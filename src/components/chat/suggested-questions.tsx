import { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { Strings } from "@/lib/strings";

type SuggestedQuestionsProps = {
  questions: readonly string[];
  onSelect: (q: string) => void;
  t: Strings;
};

const VISIBLE_COUNT = 8;

export function SuggestedQuestions({ questions, onSelect, t }: SuggestedQuestionsProps) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? questions : questions.slice(0, VISIBLE_COUNT);

  return (
    <div className="w-full">
      <div className="grid w-full gap-2 sm:grid-cols-2">
        {shown.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onSelect(q)}
            className="group flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-start text-sm transition-colors hover:bg-(--bg-hover)"
            style={{ borderColor: "var(--border-default)", color: "var(--text-primary)", backgroundColor: "var(--bg-surface)" }}
          >
            <span>{q}</span>
            <ArrowUpRight
              size={15}
              className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
              style={{ color: "var(--text-tertiary)" }}
            />
          </button>
        ))}
      </div>
      {questions.length > VISIBLE_COUNT && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium"
          style={{ color: "var(--accent-strong)" }}
        >
          {expanded ? t.showFewerQuestions : `${t.showAllQuestions} (${questions.length})`}
          <ChevronDown size={15} style={{ transform: expanded ? "rotate(180deg)" : "none" }} />
        </button>
      )}
    </div>
  );
}
