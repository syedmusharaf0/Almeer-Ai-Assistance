import { ArrowUpRight } from "lucide-react";

type SuggestedQuestionsProps = {
  questions: readonly string[];
  onSelect: (q: string) => void;
};

export function SuggestedQuestions({ questions, onSelect }: SuggestedQuestionsProps) {
  return (
    <div className="grid w-full gap-2 sm:grid-cols-2">
      {questions.map((q) => (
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
  );
}
