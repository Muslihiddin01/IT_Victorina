import { Fragment, type ReactNode } from "react";

// Простая разметка для объяснений и условий задач:
// `код` — моноширинным, **жирный**, строки с «- » — список, пустая строка — новый абзац.
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className={`space-y-3 leading-relaxed ${className}`}>
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        const groups: { list: boolean; lines: string[] }[] = [];
        for (const line of lines) {
          const list = line.startsWith("- ");
          const last = groups[groups.length - 1];
          if (last && last.list === list) last.lines.push(list ? line.slice(2) : line);
          else groups.push({ list, lines: [list ? line.slice(2) : line] });
        }
        return (
          <Fragment key={i}>
            {groups.map((group, k) =>
              group.list ? (
                <ul key={k} className="list-disc space-y-1 pl-6 marker:text-cobalt">
                  {group.lines.map((line, j) => (
                    <li key={j}>
                      <Inline text={line} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p key={k}>
                  {group.lines.map((line, j) => (
                    <Fragment key={j}>
                      {j > 0 && <br />}
                      <Inline text={line} />
                    </Fragment>
                  ))}
                </p>
              ),
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

export function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      match[1] !== undefined ? (
        <code key={match.index} className="inline-code">
          {match[1]}
        </code>
      ) : (
        <b key={match.index}>{match[2]}</b>
      ),
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
