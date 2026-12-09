import { useEffect, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import type { Strings } from "@/lib/strings";
import type { PipelineStage } from "@/lib/api";

/**
 * Live view of what the assistant is doing in the background while an
 * answer is being generated. When the backend reports real stages
 * (realStage), those drive the steps; otherwise a timer advances them
 * as a fallback so the panel never sits still.
 */
const STEP_MS = 1400;

export function ThinkingPipeline({ t, realStage }: { t: Strings; realStage?: PipelineStage | null }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => setElapsed(Date.now() - started), 100);
    return () => window.clearInterval(id);
  }, []);

  const steps = t.thinkingSteps;
  const timerStep = Math.min(Math.floor(elapsed / STEP_MS), steps.length - 1);
  const activeStep = realStage ? Math.min(realStage.index, steps.length - 1) : timerStep;

  return (
    <div
      className="rounded-xl border px-4 py-3"
      style={{ borderColor: "var(--border-default)", backgroundColor: "var(--bg-surface)" }}
      role="status"
      aria-label={t.thinkingTitle}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          {t.thinkingTitle}
        </p>
        <span className="text-xs tabular-nums" style={{ color: "var(--text-tertiary)" }}>
          {(elapsed / 1000).toFixed(1)}s
        </span>
      </div>
      <ul className="space-y-1.5">
        {steps.map((label, i) => {
          const done = i < activeStep;
          const active = i === activeStep;
          return (
            <li key={label} className="flex items-center gap-2 text-sm">
              {done ? (
                <Check size={15} style={{ color: "var(--accent-strong)" }} />
              ) : active ? (
                <LoaderCircle size={15} className="animate-spin" style={{ color: "var(--accent-strong)" }} />
              ) : (
                <span
                  className="inline-block h-[15px] w-[15px] rounded-full border"
                  style={{ borderColor: "var(--border-default)" }}
                />
              )}
              <span
                style={{
                  color: done || active ? "var(--text-primary)" : "var(--text-tertiary)",
                  fontWeight: active ? 500 : 400,
                }}
              >
                {label}
                {active && realStage?.detail ? (
                  <span style={{ color: "var(--text-tertiary)" }}> — {realStage.detail}</span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
