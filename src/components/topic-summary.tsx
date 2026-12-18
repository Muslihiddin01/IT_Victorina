// Краткое содержание темы: строки с «- » — пункты списка, остальные — обычные абзацы
export function TopicSummary({ text, lang, className = "" }: { text: string; lang?: string; className?: string }) {
  const blocks: ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const item = /^[-•*]\s+(.*)$/.exec(line);
    const last = blocks.at(-1);
    if (item && last?.kind === "ul") last.items.push(item[1]);
    else if (item) blocks.push({ kind: "ul", items: [item[1]] });
    else blocks.push({ kind: "p", text: line });
  }
  return (
    <div lang={lang} className={`space-y-2 leading-relaxed ${className}`}>
      {blocks.map((block, index) =>
        block.kind === "p" ? (
          <p key={index}>{block.text}</p>
        ) : (
          <ul key={index} className="space-y-1.5">
            {block.items.map((item, i) => (
              <li key={i} className="flex gap-2.5">
                <span aria-hidden className="mt-[0.6em] size-1.5 flex-none rounded-full bg-cobalt" />
                <span className="min-w-0">{item}</span>
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
