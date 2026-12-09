import { Fragment } from "react";

type MarkdownLiteProps = {
  content: string;
};

/**
 * Minimal, dependency-free renderer for the subset of Markdown the
 * assistant prompt is instructed to produce: **bold**, "- " bullet
 * lists and paragraphs. Inline [1] / [2][3] citation markers are
 * stripped — sources are never shown to the user.
 */
export function MarkdownLite({ content }: MarkdownLiteProps) {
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
                <li key={li}>{renderInline(line.replace(/^- /, ""))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={bi}>
            {lines.map((line, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {renderInline(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function renderInline(text: string) {
  // Split on **bold** and [n] citation tokens; citation markers are dropped.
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
    if (/^\[\d+\]$/.test(token)) return <Fragment key={i} />;
    return <Fragment key={i}>{token}</Fragment>;
  });
}
