"use client";

import { useState } from "react";

import { CheckIcon } from "@/components/icons";
import { Inline } from "@/components/rich-text";
import { Spinner } from "@/components/ui";
import type { Reply } from "@/lib/js/check";
import { outputLines } from "@/lib/js/check";
import type { Topic } from "@/lib/js/define";
import type { ErrInfo } from "@/lib/js/errors";
import { useLang } from "@/lib/i18n";
import type { Practice } from "@/lib/practice/types";

import { usePractice } from "./context";

// Переход по практике: без темы — список тем, с темой — объяснение, с номером — задача
export type Go = (topic?: string, task?: number) => void;

export function solvedIn(topic: Topic, solved: Map<string, string>) {
  return topic.tasks.filter((task) => solved.has(task.id)).length;
}

// Номера задач темы: зелёные — решены, синяя рамка — открытая сейчас
export function TaskChips({
  topic,
  solved,
  current,
  onOpen,
}: {
  topic: Topic;
  solved: Map<string, string>;
  current?: number;
  onOpen: (number: number) => void;
}) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap gap-2">
      {topic.tasks.map((task, i) => {
        const done = solved.has(task.id);
        const active = current === i + 1;
        return (
          <button
            key={task.id}
            type="button"
            aria-label={t.jsTaskAria(i + 1, done)}
            aria-current={active ? "step" : undefined}
            onClick={() => onOpen(i + 1)}
            className={`grid size-10 place-items-center rounded-xl border-2 font-display text-[15px] font-bold transition ${
              done
                ? "border-green bg-green text-white"
                : active
                  ? "border-cobalt bg-white text-cobalt"
                  : "border-line bg-white text-muted hover:border-key-edge hover:text-ink"
            } ${active && done ? "ring-[3px] ring-key-edge" : ""}`}
          >
            {done ? <CheckIcon className="size-5" /> : i + 1}
          </button>
        );
      })}
    </div>
  );
}

// Python большой: первый раз загружается несколько секунд, на медленном интернете — дольше
export function LoadNote() {
  const { t } = useLang();
  const practice = usePractice();
  const state = practice.useLoadState();
  if (state === "ready") return null;
  return (
    <div role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-cobalt-soft px-4 py-3 text-[15px] font-semibold text-cobalt-edge">
      {state === "loading" ? (
        <>
          <Spinner /> {t.pyLoading}
        </>
      ) : (
        <>
          {t.pyLoadFailed}
          <button className="btn btn-sm btn-soft" onClick={practice.warmUp}>
            {t.pyLoadAgain}
          </button>
        </>
      )}
    </div>
  );
}

// Что сайт введёт вместо ученика, когда код спросит через input()
// own — вводит сам ученик в консоли, а это только пример, что ввести
export function InputNote({ input, own }: { input: string[]; own?: "example" | "task" }) {
  const { t } = useLang();
  return (
    <p className="text-[15px] text-muted">
      ⌨️ {own ? t.pyInputOwn : t.pyInput}{" "}
      {input.map((value, i) => (
        <span key={i}>
          {i > 0 && ", "}
          <code className="inline-code">{value}</code>
        </span>
      ))}
      {own === "task" && <>. {t.pyInputCheck}</>}
    </p>
  );
}

// Ошибка простыми словами + как её написал браузер (пригодится, чтобы привыкать к настоящим ошибкам)
export function ErrorMessage({ error, code }: { error: ErrInfo; code: string }) {
  const { lang, t } = useLang();
  const info = usePractice().explain(error, code, lang);
  return (
    <div>
      <p className="font-sans font-semibold leading-snug">
        {info.text ? <Inline text={info.text} /> : info.original}
        {info.line !== null && <span className="font-normal opacity-80"> — {t.jsLine(info.line)}</span>}
      </p>
      {info.text && info.original && <p className="mt-1 break-words text-sm opacity-70">{info.original}</p>}
    </div>
  );
}

// Строка с ошибкой, которую подсветить в редакторе
export function errorLineOf(practice: Practice, reply: Reply | null, code: string) {
  const error = reply?.compileError ?? reply?.cases?.[0]?.error;
  return error ? practice.explain(error, code, "ru").line : null;
}

// Строка консоли, где код ждёт input(): вопрос и поле для ответа
function ConsoleInput({ prompt, onAnswer }: { prompt: string; onAnswer: (value: string) => void }) {
  const { t } = useLang();
  const [value, setValue] = useState("");
  return (
    <form
      className="flex flex-wrap items-center gap-x-2 gap-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        onAnswer(value);
      }}
    >
      {prompt && <span className="whitespace-pre-wrap break-words">{prompt}</span>}
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={prompt.trim() || t.pyConsoleType}
        placeholder={t.pyConsoleType}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="code-font min-w-0 flex-1 basis-40 rounded-lg border-[1.5px] border-[#5c78d6] bg-white/10 px-3 py-1.5 text-white outline-none placeholder:font-sans placeholder:text-sm placeholder:text-[#8f9cc0] focus:border-[#9db4ff]"
      />
      <button className="btn btn-sm btn-primary font-sans">{t.pyConsoleEnter}</button>
    </form>
  );
}

// Что вывел код: как консоль браузера. quiet — ошибку уже показали выше (в итоге проверки), не повторяем
export function OutputPanel({
  reply,
  code,
  quiet = false,
  step = 0,
  onAnswer,
}: {
  reply: Reply;
  code: string;
  quiet?: boolean;
  step?: number; // сколько ответов уже ввели: на каждый input() — новое пустое поле
  onAnswer?: (value: string) => void;
}) {
  const { t } = useLang();
  const run = reply.cases?.[0];
  const waiting = Boolean(run?.waiting && onAnswer);
  // Когда код ждёт ответа, последняя строка — вопрос из input("...")
  const raw = waiting ? run!.logs.map((line) => line.text).join("") : "";
  const cut = raw.lastIndexOf("\n");
  const lines = waiting ? (cut === -1 ? [] : raw.slice(0, cut).split("\n")) : run ? outputLines(run.logs, "text") : [];
  const error = quiet ? null : (reply.compileError ?? run?.error ?? null);
  if (reply.loadFailed || (quiet && !lines.length)) return null; // о загрузке уже сказано в LoadNote
  return (
    <section aria-live="polite" className="code-font overflow-hidden rounded-2xl bg-[#0b1430] text-[#e8edf8]">
      <p className="border-b border-white/10 px-4 py-2 font-sans text-xs font-bold uppercase tracking-wider text-[#8f9cc0]">
        {t.jsOutput}
      </p>
      <div className="max-h-80 overflow-auto px-4 py-3">
        {lines.length > 0 && <pre className="whitespace-pre-wrap break-words">{lines.join("\n")}</pre>}
        {waiting ? (
          <ConsoleInput key={step} prompt={raw.slice(cut + 1)} onAnswer={onAnswer!} />
        ) : reply.timeout && !quiet ? (
          <p className="font-sans font-semibold text-[#ffb4b4]">{t.jsTimeout}</p>
        ) : error ? (
          <div className={`text-[#ffb4b4] ${lines.length ? "mt-3 border-t border-white/10 pt-3" : ""}`}>
            <ErrorMessage error={error} code={code} />
          </div>
        ) : (
          lines.length === 0 && <p className="font-sans text-[#8f9cc0]">{t.jsNoOutput}</p>
        )}
      </div>
    </section>
  );
}
