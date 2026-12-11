"use client";

import { useMemo, useRef, type KeyboardEvent } from "react";

import { findBracketProblem, tokenize, type CodeLang } from "@/lib/js/syntax";

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = new Set([")", "]", "}"]);
const QUOTES = new Set(['"', "'", "`"]);

// Код только для чтения — с той же подсветкой, что в редакторе (примеры в задачах)
export function CodeView({ code, lang = "js" }: { code: string; lang?: CodeLang }) {
  const tokens = useMemo(() => tokenize(code, lang), [code, lang]);
  return (
    <pre className="code-font overflow-x-auto rounded-xl bg-[#14213d] px-4 py-3 text-[#e8edf8]">
      {tokens.map((token, i) =>
        token.kind === "space" || token.kind === "name" ? (
          token.text
        ) : (
          <span key={i} className={`tok-${token.kind}`}>
            {token.text}
          </span>
        ),
      )}
    </pre>
  );
}

// Редактор кода. Настоящее поле ввода (textarea) прозрачное и лежит поверх подсвеченного текста:
// так работают выделение, отмена (Ctrl+Z), вставка и клавиатура телефона.
// Помогает как VS Code: Tab — отступ, Enter сохраняет отступ, скобки и кавычки закрываются сами.
export function CodeEditor({
  value,
  onChange,
  onSubmit,
  label,
  placeholder,
  minLines = 5,
  errorLine = null,
  lang = "js",
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void; // Ctrl+Enter
  label: string;
  placeholder?: string; // подсказка в пустом редакторе
  minLines?: number;
  errorLine?: number | null;
  lang?: CodeLang; // Python: отступ 4 пробела и новый уровень после «:»
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const tokens = useMemo(() => tokenize(value, lang), [value, lang]);
  const py = lang === "python";
  const INDENT = py ? "    " : "  ";
  const DEDENT = py ? /^ {1,4}/ : /^ {1,2}/;
  const lineCount = Math.max(minLines, value.split("\n").length);

  // Вставка через execCommand: так изменение попадает в историю и Ctrl+Z его отменяет
  function insert(text: string, cursor?: number) {
    const el = area.current;
    if (!el) return;
    const start = el.selectionStart;
    const done = text ? document.execCommand("insertText", false, text) : document.execCommand("delete");
    if (!done) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
      onChange(el.value);
    }
    if (cursor !== undefined) el.setSelectionRange(start + cursor, start + cursor);
  }

  function select(start: number, end: number) {
    area.current?.setSelectionRange(start, end);
  }

  // Отступ для нескольких выделенных строк (Tab) или их уменьшение (Shift+Tab)
  function indentLines(back: boolean) {
    const el = area.current!;
    const { selectionStart: from, selectionEnd: to } = el;
    const lineStart = value.lastIndexOf("\n", from - 1) + 1;
    const lineEnd = to > from && value[to - 1] === "\n" ? to - 1 : to;
    const block = value.slice(lineStart, lineEnd);
    const lines = block.split("\n");
    const changed = lines.map((line) => (back ? line.replace(DEDENT, "") : INDENT + line)).join("\n");
    if (changed === block) return;
    select(lineStart, lineEnd);
    insert(changed);
    const firstShift = back ? lines[0].length - lines[0].replace(DEDENT, "").length : INDENT.length;
    select(Math.max(lineStart, from + (back ? -firstShift : firstShift)), lineStart + changed.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    const el = event.currentTarget;
    const { selectionStart: from, selectionEnd: to } = el;
    const before = value[from - 1] ?? "";
    const after = value[to] ?? "";
    const key = event.key;

    if (key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onSubmit?.();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (key === "Tab") {
      event.preventDefault();
      const multiline = value.slice(from, to).includes("\n");
      if (event.shiftKey || multiline) indentLines(event.shiftKey);
      else insert(INDENT);
      return;
    }

    if (key === "Enter") {
      // Новая строка с тем же отступом; после { — на шаг глубже, а } уходит на свою строку
      event.preventDefault();
      const lineStart = value.lastIndexOf("\n", from - 1) + 1;
      const indent = value.slice(lineStart, from).match(/^ */)![0];
      const opener = value.slice(lineStart, from).trimEnd().slice(-1);
      if (PAIRS[opener] && after === PAIRS[opener] && from === to) {
        insert(`\n${indent}${INDENT}\n${indent}`, 1 + indent.length + INDENT.length);
      } else {
        insert(`\n${indent}${PAIRS[opener] || (py && opener === ":") ? INDENT : ""}`);
      }
      return;
    }

    if (key === "Backspace" && from === to && from > 0) {
      // Удаляем пустую пару сразу: (|) → |
      if ((PAIRS[before] === after || (QUOTES.has(before) && before === after)) && after) {
        event.preventDefault();
        select(from - 1, from + 1);
        insert("");
        return;
      }
      // В пустом начале строки — сразу на целый отступ назад
      const lineStart = value.lastIndexOf("\n", from - 1) + 1;
      const head = value.slice(lineStart, from);
      if (head.length >= INDENT.length && /^ +$/.test(head) && head.length % INDENT.length === 0) {
        event.preventDefault();
        select(from - INDENT.length, from);
        insert("");
      }
      return;
    }

    if (key.length !== 1) return;

    // Закрывающую скобку или кавычку, которая уже стоит справа, просто перешагиваем
    if ((CLOSERS.has(key) || QUOTES.has(key)) && from === to && after === key) {
      event.preventDefault();
      select(from + 1, from + 1);
      return;
    }

    if (key === "}" && from === to) {
      const lineStart = value.lastIndexOf("\n", from - 1) + 1;
      const head = value.slice(lineStart, from);
      if (!/^ *$/.test(head)) return;
      // Редактор уже поставил } на следующей строке (после { и Enter): переходим за неё, а не ставим вторую.
      // Только когда все скобки и так закрыты — иначе ученик закрывает что-то своё
      const rest = value.slice(from);
      const next = rest.match(/^ *\n( *)\}/);
      if (next && !findBracketProblem(value)) {
        event.preventDefault();
        select(lineStart, from + rest.indexOf("\n") + 1); // пустая строка уходит целиком
        insert("");
        select(lineStart + next[1].length + 1, lineStart + next[1].length + 1);
        return;
      }
      // } в пустой строке встаёт на уровень открывающей
      if (head.length >= 2) {
        event.preventDefault();
        select(from - 2, from);
        insert("}");
      }
      return;
    }

    const freeAfter = after === "" || /[\s)\]};,]/.test(after);
    if (PAIRS[key]) {
      if (from !== to) {
        event.preventDefault();
        const selected = value.slice(from, to);
        insert(key + selected + PAIRS[key]);
        select(from + 1, from + 1 + selected.length);
      } else if (freeAfter) {
        event.preventDefault();
        insert(key + PAIRS[key], 1);
      }
      return;
    }

    if (QUOTES.has(key)) {
      if (from !== to) {
        event.preventDefault();
        const selected = value.slice(from, to);
        insert(key + selected + key);
        select(from + 1, from + 1 + selected.length);
      } else if (freeAfter && !/[\w$Ѐ-ӿ]/.test(before) && before !== key) {
        event.preventDefault();
        insert(key + key, 1);
      }
    }
  }

  return (
    <div className="code-editor code-font flex overflow-hidden rounded-2xl bg-[#14213d] text-[#e8edf8]">
      <div aria-hidden className="select-none py-3 pl-3 pr-2 text-right text-[#5c6a8f]">
        {Array.from({ length: lineCount }, (_, i) => (
          <div
            key={i}
            className={i + 1 === errorLine ? "-mr-2 rounded-l bg-[#e5484d] pr-2 font-bold text-white" : undefined}
          >
            {i + 1}
          </div>
        ))}
      </div>
      <div className="min-w-0 flex-1 overflow-x-auto">
        <div className="grid min-w-full" style={{ width: "max-content", minHeight: `calc(${minLines} * 1.6em + 1.5rem)` }}>
          <pre aria-hidden className="code-area">
            {tokens.map((token, i) =>
              token.kind === "space" || token.kind === "name" ? (
                token.text
              ) : (
                <span key={i} className={`tok-${token.kind}`}>
                  {token.text}
                </span>
              ),
            )}
            {"\n"}
          </pre>
          <textarea
            ref={area}
            className="code-area"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label={label}
            placeholder={placeholder}
            rows={1}
            cols={1}
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            enterKeyHint="enter"
          />
        </div>
      </div>
    </div>
  );
}
