"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";

import { InputNote, LoadNote, OutputPanel } from "@/components/code-practice/parts";
import { KEYS } from "@/components/code-practice/symbols";
import { CheckIcon } from "@/components/icons";
import { Inline } from "@/components/rich-text";
import { Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { useLang } from "@/lib/i18n";
import type { Reply } from "@/lib/js/check";
import { pick } from "@/lib/js/define";
import { tokenize } from "@/lib/js/syntax";
import { PY_PRACTICE } from "@/lib/py/practice";
import { MAX_SPEED, TYPING_PASS, type TypingMark, type TypingText, type TypingTopic } from "@/lib/py/typing";

const TAB = "    ";
const LETTERS = ["А", "Б", "В"];

function shuffled<T>(items: T[]) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Один текст: печатаем → сайт запускает код → вопрос → результат сохранён
export function TypingRound({
  topic,
  text,
  student,
  onMark,
  onBack,
  onAgain,
  onNext,
}: {
  topic: TypingTopic;
  text: TypingText;
  student: boolean;
  onMark: (textId: string, mark: TypingMark) => void;
  onBack: () => void;
  onAgain: () => void;
  onNext: (() => void) | null;
}) {
  const { lang, t } = useLang();
  const code = text.code;
  const [typed, setTyped] = useState(0); // сколько знаков напечатано верно
  const [bad, setBad] = useState<string | null>(null); // неверный знак: пока его не сотрут, дальше нельзя
  const [wrong, setWrong] = useState(0);
  const [focused, setFocused] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [reply, setReply] = useState<Reply | null>(null);
  const startedAt = useRef<number | null>(null);

  const done = typed === code.length;
  const accuracy = Math.floor((code.length / (code.length + wrong)) * 100);
  const passed = done && accuracy >= TYPING_PASS;

  function type(input: string) {
    if (done || bad !== null || !input) return;
    const now = performance.now();
    startedAt.current ??= now;
    let at = typed;
    for (const ch of input) {
      if (at === code.length) break;
      // Телефон ставит «умные» кавычки — это та же клавиша
      const plain = ch === "“" || ch === "”" ? '"' : ch === "’" || ch === "‘" ? "'" : ch;
      if (plain !== code[at]) {
        setBad(ch);
        setWrong(wrong + 1);
        break;
      }
      at += 1;
    }
    setTyped(at);
    if (at === code.length) {
      setSpeed(Math.min(MAX_SPEED, Math.round((code.length * 60000) / Math.max(now - startedAt.current, 1))));
      PY_PRACTICE.run(code, text.input).then(setReply);
    }
  }

  function onKey(event: KeyboardEvent) {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (bad !== null) setBad(null);
      else if (!done) setTyped(Math.max(0, typed - 1));
    } else if (event.key === "Tab" && !event.shiftKey && !done) {
      // Tab — отступ. Shift + Tab работает как обычно: с клавиатуры можно уйти из поля
      event.preventDefault();
      type(code.startsWith(TAB, typed) ? TAB : "\t");
    }
  }

  return (
    <section className="mt-6">
      <button className="text-[15px] font-semibold text-cobalt" onClick={onBack}>
        ← {t.ptToList}
      </button>
      <p className="mt-4 text-[15px] font-semibold text-muted">{pick(topic.title, lang)}</p>
      <h1 className="mt-1 font-display text-[28px] font-bold leading-tight">{pick(text.title, lang)}</h1>
      {!done && <p className="mt-2 text-[17px] leading-relaxed text-muted">{t.ptHow}</p>}

      <label
        className={`relative mt-5 block cursor-text overflow-hidden rounded-2xl bg-[#14213d] px-4 py-4 ring-[3px] transition sm:px-6 sm:py-5 ${
          bad !== null ? "ring-red" : focused && !done ? "ring-cobalt" : "ring-transparent"
        }`}
      >
        <span className="sr-only">{t.symField}</span>
        <CodeText code={code} typed={typed} bad={bad !== null} />
        {!done && (
          <textarea
            className="absolute inset-0 size-full cursor-text resize-none opacity-0"
            value=""
            onChange={(event) => type(event.target.value)}
            onKeyDown={onKey}
            onPaste={(event) => event.preventDefault()}
            onDrop={(event) => event.preventDefault()}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoFocus
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
        )}
      </label>

      {!done && (
        <>
          <div className="mt-4 flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2" aria-live="polite">
            {bad !== null ? (
              /[Ѐ-ӿ№]/.test(bad) ? (
                <p className="rounded-2xl bg-sun-soft px-4 py-3 font-semibold text-[#7a4f00]">
                  {t.symLayout} {t.ptErase}
                </p>
              ) : (
                <p className="rounded-2xl bg-red-soft px-4 py-3 font-semibold text-red-edge">{t.ptErase}</p>
              )
            ) : !focused ? (
              <p className="font-semibold text-cobalt">{t.typingTap}</p>
            ) : (
              <NextKey code={code} at={typed} />
            )}
          </div>
          <p className="mt-2 text-sm tabular-nums text-muted">
            {t.ptNow(Math.round((typed / code.length) * 100), wrong)}
          </p>
        </>
      )}

      {done && (
        <div className="mt-5 space-y-6">
          <div role="status" className={`rounded-2xl px-5 py-4 ${passed ? "bg-green-soft text-green-edge" : "bg-sun-soft text-[#7a4f00]"}`}>
            <p className="font-display text-xl font-bold">{t.ptAccuracy(accuracy)}</p>
            <p className="mt-1 font-semibold">
              {t.ptSpeed(speed)} · {t.ptMistakes(wrong)}
            </p>
            {!passed && <p className="mt-2 font-semibold">{t.ptNotPassed(TYPING_PASS)}</p>}
          </div>

          <LoadNote />
          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold">{t.ptRan}</h2>
            {text.input && <InputNote input={text.input} />}
            {reply ? <OutputPanel reply={reply} code={code} /> : <Spinner />}
          </div>

          {passed ? (
            <Question text={text} student={student} mark={{ accuracy, speed }} onMark={onMark} onAgain={onAgain} onNext={onNext} onBack={onBack} />
          ) : (
            <button className="btn btn-primary w-full text-lg" onClick={onAgain}>
              {t.again}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

// Код: напечатанное — цветное, остальное — серое, как подсказка в пустом поле
function CodeText({ code, typed, bad }: { code: string; typed: number; bad: boolean }) {
  const kinds = useMemo(() => tokenize(code, "python").flatMap((token) => [...token.text].map(() => token.kind)), [code]);
  return (
    <pre className="code-font whitespace-pre-wrap break-words !text-[17px] !leading-[1.75] text-[#6f7fa8] sm:!text-[20px]">
      {[...code].map((ch, i) => {
        if (i < typed) {
          const color = kinds[i] === "space" || kinds[i] === "name" ? "text-[#e8edf8]" : `tok-${kinds[i]}`;
          return (
            <span key={i} className={color}>
              {ch}
            </span>
          );
        }
        if (i > typed) return <span key={i}>{ch}</span>;
        const mark = bad ? "rounded-[3px] bg-red text-white" : "rounded-[3px] bg-sun text-[#14213d]";
        // Конец строки не видно, поэтому на его месте стоит знак Enter
        return ch === "\n" ? (
          <span key={i}>
            <span className={`${mark} px-1`}>↵</span>
            {"\n"}
          </span>
        ) : (
          <span key={i} className={mark}>
            {ch}
          </span>
        );
      })}
    </pre>
  );
}

// Какие клавиши нажать: только для символов, Enter и отступа — буквы ученик найдёт сам
function NextKey({ code, at }: { code: string; at: number }) {
  const { t } = useLang();
  const ch = code[at];
  const indent = code.startsWith(TAB, at) && (at === 0 || code[at - 1] === "\n" || code.startsWith(TAB, at - 4));
  const [key, shift] = ch === "\n" ? ["Enter ↵", false] : indent ? ["Tab ⇥", false] : (KEYS[ch] ?? [null, false]);
  if (!key) return null;
  return (
    <p className="flex items-center gap-2 text-lg">
      {shift && (
        <>
          <span className="keycap h-[2.2em] px-4 text-base">Shift</span>
          <span className="font-bold text-muted">+</span>
        </>
      )}
      <span className={`keycap h-[2.2em] ${key.length > 1 ? "px-4 text-base" : "w-[2.2em]"}`}>{key}</span>
      {indent && <span className="text-[15px] text-muted">{t.ptIndent}</span>}
    </p>
  );
}

// «Что изменится, если…»: один вопрос. После ответа попытка засчитана — и при ошибке тоже, но учитель её видит.
function Question({
  text,
  student,
  mark,
  onMark,
  onAgain,
  onNext,
  onBack,
}: {
  text: TypingText;
  student: boolean;
  mark: { accuracy: number; speed: number };
  onMark: (textId: string, mark: TypingMark) => void;
  onAgain: () => void;
  onNext: (() => void) | null;
  onBack: () => void;
}) {
  const { lang, t } = useLang();
  const { change, input, was, options, why } = text.ask;
  const [shown] = useState(() => shuffled(options));
  const [chosen, setChosen] = useState<string | null>(null);
  const [saving, setSaving] = useState<"no" | "yes" | "failed">("no");
  const right = chosen === options[0];

  async function save(answer: boolean) {
    if (!student) return;
    setSaving("yes");
    try {
      await api("/api/py-typing", { method: "POST", body: { textId: text.id, ...mark, right: answer } });
      setSaving("no");
    } catch {
      setSaving("failed");
    }
  }

  function answer(option: string) {
    const ok = option === options[0];
    setChosen(option);
    onMark(text.id, { ...mark, right: ok });
    save(ok);
  }

  const before = change && text.code.split("\n").find((line) => line.includes(change[0]))!.trim();
  return (
    <section>
      <h2 className="font-display text-xl font-bold">{t.ptQuestion}</h2>
      {change ? (
        <div className="mt-3 space-y-1 text-[17px]">
          <p>
            {t.ptWas} <code className="inline-code">{before}</code>
          </p>
          <p>
            {t.ptBecame} <code className="inline-code">{before!.replace(change[0], () => change[1])}</code>
          </p>
        </div>
      ) : (
        <p className="mt-3 text-[17px]">
          {t.ptOtherInput} <code className="inline-code">{input!.join(", ")}</code>
        </p>
      )}
      <p className="mt-3 text-[17px] font-semibold">
        <Inline text={was ? t.ptAskLine(was) : t.ptAskAll} />
      </p>

      <div className="mt-4 space-y-3">
        {shown.map((option, i) => {
          const state = chosen === null ? undefined : option === options[0] ? "right" : option === chosen ? "wrong" : undefined;
          return (
            <button key={option} className="option" data-state={state} disabled={chosen !== null} onClick={() => answer(option)}>
              <span className="option-letter">{state === "right" ? <CheckIcon className="size-5" /> : LETTERS[i]}</span>
              <span className="code-font whitespace-pre-wrap">{option}</span>
            </button>
          );
        })}
      </div>

      {chosen === null ? (
        student && <p className="mt-3 text-[15px] text-muted">{t.ptAnswerToSave}</p>
      ) : (
        <>
          <div role="status" className={`mt-5 rounded-2xl px-4 py-3 ${right ? "bg-green-soft text-green-edge" : "bg-red-soft text-red-edge"}`}>
            <p className="font-display text-lg font-bold">{right ? t.right : t.wrong}</p>
            <p className="mt-1 leading-relaxed text-ink">
              <Inline text={pick(why, lang)} />
            </p>
          </div>
          {saving === "failed" && (
            <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-red-soft px-4 py-3 font-semibold text-red-edge">
              {t.ptSaveFailed}
              <button className="btn btn-sm btn-soft" onClick={() => save(right)}>
                {t.ptSaveAgain}
              </button>
            </div>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button className="btn btn-soft" onClick={onAgain}>
              {t.again}
            </button>
            <button className="btn btn-primary" disabled={saving === "yes"} onClick={onNext ?? onBack}>
              {onNext ? t.ptNext : t.ptToList} →
            </button>
          </div>
        </>
      )}
    </section>
  );
}
