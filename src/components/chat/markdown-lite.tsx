import { Fragment } from "react";
import { Citation } from "./citation";

type MarkdownLiteProps = {
  content: string;
  activeCitation?: number | null;
  onSelectCitation?: (index: number) => void;
};

/**
 * Minimal, dependency-free renderer for the subset of Markdown the
 * assistant prompt is instructed to produce: **bold**, "- " bullet
 * lists, paragraphs, and inline [1] / [2][3] citation markers.
 */
export function MarkdownLite({ content, activeCitation, onSelectCitation }: MarkdownLiteProps) {
  const blocks = content.split(/\n\n+/);

  return (
    <div className="space-y-3 text-[15px] leading-relaxed">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim().length > 0);
        const isList = lines.length > 0 && lines.every((l) => l.trim().startsWith("- "));

        if (isList) {
          return (
            <ul key={bi} className="ms-5 list-disc space-y-1.5">
              {lines.map((line, li) => (
                <li key={li}>{renderInline(line.replace(/^- /, ""), activeCitation, onSelectCitation)}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bi}>
            {lines.map((line, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {renderInline(line, activeCitation, onSelectCitation)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function renderInline(
  text: string,
  activeCitation?: number | null,
  onSelectCitation?: (index: number) => void
) {
  // Split on **bold** and [n] citation tokens while preserving them.
  const tokens = text.split(/(\*\*[^*]+\*\*|\[\d+\])/g).filter(Boolean);

  return tokens.map((token, i) => {
    const boldMatch = token.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return (
        <strong key={i} className="font-semibold" style={{ color: "var(--text-primary)" }}>
          {boldMatch[1]}
        </strong>
      );
    }
    const citeMatch = token.match(/^\[(\d+)\]$/);
    if (citeMatch && onSelectCitation) {
      const index = Number(citeMatch[1]);
      return (
        <Citation
          key={i}
          index={index}
          active={activeCitation === index}
          onSelect={() => onSelectCitation(index)}
        />
      );
    }
    return <Fragment key={i}>{token}</Fragment>;
  });
}
