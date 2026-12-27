"use client";

import { useRef, useState, type ChangeEvent } from "react";

import { useLang } from "@/lib/i18n";

// Разминка перед Python: где на клавиатуре скобки, кавычки, # и двоеточие.
// Сначала — по одному символу с подсказкой, какие клавиши нажать, потом — настоящие строки кода.
// Ничего не сохраняется: можно проходить сколько угодно раз.

// Символ → клавиша на английской раскладке; true — вместе с Shift
export const KEYS: Record<string, [key: string, shift: boolean]> = {
  "(": ["9", true],
  ")": ["0", true],
  "[": ["[", false],
  "]": ["]", false],
  "{": ["[", true],
  "}": ["]", true],
  '"': ["'", true],
  "'": ["'", false],
  "#": ["3", true],
  ":": [";", true],
  "=": ["=", false],
  "+": ["=", true],
  "-": ["-", false],
  _: ["-", true],
  "*": ["8", true],
  "/": ["/", false],
  "%": ["5", true],
  "<": [",", true],
  ">": [".", true],
  ",": [",", false],
  "!": ["1", true],
};
const LINES = ['print("Hi")', "age = 12", "x = [1, 2]", "if age >= 18:", 'f"{age}"', "# hello", "a = b + 5 * 2", "for i in range(5):"];

function shuffled<T>(items: T[]) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function SymbolsCard({ onOpen }: { onOpen: () => void }) {
  const { t } = useLang();
  return (
    <button
      className="flex w-full items-center gap-4 rounded-[20px] bg-cobalt p-4 text-left text-white shadow-[0_5px_0_var(--color-cobalt-edge)] transition active:translate-y-1 active:shadow-none"
      onClick={onOpen}
    >
      <span className="flex gap-1 text-[15px]" aria-hidden>
        <span className="keycap size-[1.9em] -rotate-6">(</span>
        <span className="keycap size-[1.9em] rotate-6">)</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-bold leading-snug">{t.symTitle}</span>
        <span className="block text-[15px] text-white/85">{t.symLead}</span>
      </span>
    </button>
  );
}

export function SymbolsWarmUp({ onBack }: { onBack: () => void }) {
  const [round, setRound] = useState(0);
  return <Round key={round} onBack={onBack} onAgain={() => setRound(round + 1)} />;
}

function Round({ onBack, onAgain }: { onBack: () => void; onAgain: () => void }) {
  const { t } = useLang();
  const [targets] = useState(() => [...shuffled(Object.keys(KEYS)), ...LINES]);
  const [step, setStep] = useState(0); // какой символ или строка сейчас
  const [typed, setTyped] = useState(0); // сколько символов строки уже набрано
  const [wrong, setWrong] = useState(0);
  const [miss, setMiss] = useState<"no" | "key" | "layout">("no");
  const [seconds, setSeconds] = useState(0);
  const startedAt = useRef<number | null>(null);

  const symbols = Object.keys(KEYS).length;
  const target = targets[step];
  const done = target === undefined;
  const next = done ? "" : target[typed];

  function type(event: ChangeEvent<HTMLInputElement>) {
    const text = event.target.value;
    if (done || !text) return;
    const now = performance.now();
    startedAt.current ??= now;
    let at = step;
    let pos = typed;
    let mistakes = 0;
    let problem: typeof miss = "no";
    for (const ch of text) {
      const goal = targets[at];
      if (goal === undefined) break;
      // Телефон ставит «умные» кавычки — это та же клавиша
      const plain = ch === "“" || ch === "”" ? '"' : ch === "’" || ch === "‘" ? "'" : ch;
      if (plain === goal[pos]) {
        problem = "no";
        pos += 1;
        if (pos === goal.length) {
          at += 1;
          pos = 0;
        }
      } else {
        mistakes += 1;
        // Кириллица или № вместо # — включена русская или таджикская раскладка
        problem = /[Ѐ-ӿ№]/.test(ch) ? "layout" : "key";
      }
    }
    setStep(at);
    setTyped(pos);
    setWrong(wrong + mistakes);
    setMiss(problem);
    if (targets[at] === undefined) setSeconds(Math.round((now - startedAt.current) / 1000));
  }

  return (
    <section className="mt-6">
      <button className="text-[15px] font-semibold text-cobalt" onClick={onBack}>
        ← {t.symToTopics}
      </button>
      <h1 className="mt-3 font-display text-[28px] font-bold leading-tight">{t.symTitle}</h1>

      {done ? (
        <div role="status" className="mt-6 rounded-2xl bg-green-soft px-5 py-5 text-green-edge">
          <p className="font-display text-xl font-bold">✅ {t.symDone}</p>
          <p className="mt-1 font-semibold">{t.symResult(seconds, wrong)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-green" onClick={onBack}>
              {t.symToTopics} →
            </button>
            <button className="btn btn-soft" onClick={onAgain}>
              {t.symAgain}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-2 text-lg leading-relaxed text-muted">{step < symbols ? t.symHow : t.symLines}</p>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-green transition-[width]" style={{ width: `${(step / targets.length) * 100}%` }} />
          </div>

          <label className="panel relative mt-5 block cursor-text px-5 py-8 text-center focus-within:border-cobalt">
            <span className="sr-only">{t.symField}</span>
            <span
              className={`code-font block whitespace-pre-wrap break-words font-bold ${
                target.length === 1 ? "!text-[72px] !leading-none" : "!text-[26px] !leading-snug sm:!text-[34px]"
              }`}
            >
              <span className="text-green-edge">{target.slice(0, typed)}</span>
              <span className={miss !== "no" ? "rounded bg-red-soft text-red-edge" : target.length > 1 ? "rounded bg-sun-soft" : ""}>
                {next}
              </span>
              <span className="text-muted">{target.slice(typed + 1)}</span>
            </span>
            <input
              className="absolute inset-0 size-full cursor-text opacity-0"
              value=""
              onChange={type}
              autoFocus
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </label>

          <div className="mt-5 flex min-h-12 items-center justify-center gap-2 text-lg">
            {KEYS[next] && (
              <>
                {KEYS[next][1] && (
                  <>
                    <span className="keycap h-[2.2em] px-4 text-base">Shift</span>
                    <span className="font-bold text-muted">+</span>
                  </>
                )}
                <span className="keycap size-[2.2em]">{KEYS[next][0]}</span>
                {KEYS[next][1] && <span className="text-[15px] text-muted">{t.symTogether}</span>}
              </>
            )}
          </div>
          {miss === "layout" && (
            <p role="alert" className="mt-4 rounded-2xl bg-sun-soft px-4 py-3 text-center font-semibold text-[#7a4f00]">
              {t.symLayout}
            </p>
          )}
        </>
      )}
    </section>
  );
}
