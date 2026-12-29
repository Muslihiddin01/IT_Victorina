"use client";

import { useEffect, useMemo, useState } from "react";

import { CodeEditor, CodeView } from "@/components/code-editor";
import { TripNext, type Trip } from "@/components/homework-trip";
import { Inline, RichText } from "@/components/rich-text";
import { Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { useLang } from "@/lib/i18n";
import { outputLines, valuesText, type Reply, type Verdict } from "@/lib/js/check";
import { pick, taskIn, type Task, type Topic } from "@/lib/js/define";
import type { Me } from "@/lib/types";

import { usePractice } from "./context";
import { ErrorMessage, errorLineOf, InputNote, LoadNote, OutputPanel, solvedIn, TaskChips, type Go } from "./parts";
import { useConsole } from "./use-console";

// Черновик хранится в браузере у каждого ученика отдельно: обновление страницы код не стирает.
// У гостя — только пока открыта вкладка: прогресс гостя не сохраняется, а за компьютер потом сядет другой.
type Draft = { store: Storage | null; key: string };
function draftOf(me: Me, taskId: string): Draft {
  let store: Storage | null = null;
  try {
    store = me.role === "guest" ? window.sessionStorage : window.localStorage;
  } catch {
    store = null; // приватный режим — черновик просто не сохранится
  }
  return { store, key: `quiz:js:${me.id}:${taskId}` };
}
function readDraft({ store, key }: Draft) {
  try {
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
}
function writeDraft({ store, key }: Draft, code: string | null) {
  try {
    if (code === null) store?.removeItem(key);
    else store?.setItem(key, code);
  } catch {
    // приватный режим — черновик просто не сохранится
  }
}

export function TaskView({
  topic,
  number,
  me,
  solved,
  trip,
  onSolved,
  go,
}: {
  topic: Topic;
  number: number;
  me: Me;
  solved: Map<string, string>;
  trip: Trip | null;
  onSolved: (taskId: string, code: string) => void;
  go: Go;
}) {
  const { lang, t } = useLang();
  const practice = usePractice();
  const task = topic.tasks[number - 1];
  const view = useMemo(() => taskIn(task, lang), [task, lang]);
  const draft = useMemo(() => draftOf(me, task.id), [me, task.id]);

  // Готового кода нет: ученик пишет всё сам, с пустого редактора
  const [code, setCode] = useState(() => readDraft(draft) ?? solved.get(task.id) ?? "");
  const { reply, step, start, answer, show, busy: playing } = useConsole(practice); // что вывел код
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [checking, setChecking] = useState(false);
  const busy = checking ? "check" : playing ? "run" : null;
  const [saving, setSaving] = useState<"no" | "yes" | "failed">("no");
  const [example, setExample] = useState<Reply | null>(null); // что должно получиться (считает эталон)

  useEffect(() => {
    let alive = true;
    practice.example(task, view.solution).then((result) => alive && !result.loadFailed && setExample(result));
    return () => {
      alive = false;
    };
  }, [practice, task, view.solution]);

  function change(next: string) {
    setCode(next);
    writeDraft(draft, next);
  }

  async function run() {
    if (busy) return;
    await start(code);
    setVerdict(null);
  }

  async function save(text: string) {
    if (me.role !== "student") return;
    setSaving("yes");
    try {
      await api("/api/js", { method: "POST", body: { taskId: task.id, code: text } });
      setSaving("no");
    } catch {
      setSaving("failed");
    }
  }

  async function check() {
    if (busy) return;
    setChecking(true);
    const text = code;
    const { reply: actual, verdict: result } = await practice.check(task, view.solution, text, lang);
    // В консоли — вывод кода как есть (первый запуск), как после «Запустить»
    show({ ...actual, cases: actual.cases?.slice(0, 1), calls: undefined });
    setVerdict(result);
    setChecking(false);
    if (result.ok) {
      onSolved(task.id, text);
      save(text);
    }
  }

  function reset() {
    if (code.trim() && !window.confirm(t.jsResetConfirm)) return;
    setCode("");
    writeDraft(draft, null);
    show(null);
    setVerdict(null);
  }

  const verdictError = verdict && !verdict.ok && verdict.kind === "error" ? verdict.error : null;
  // После проверки всё главное уже сказано в её итоге: консоль показывает только то, что код вывел,
  // без повтора ошибки и без «ничего не вывел»
  const shownAbove = verdict !== null;
  const errorLine = verdictError
    ? errorLineOf(practice, { compileError: verdictError }, code)
    : errorLineOf(practice, reply, code);
  const total = topic.tasks.length;

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button className="text-[15px] font-semibold text-cobalt" onClick={() => go(topic.id)}>
          ← {pick(topic.title, lang)}: {t.jsIntro.toLowerCase()}
        </button>
        <button className="text-[15px] font-semibold text-muted hover:text-ink" onClick={() => go()}>
          {t.backToTopics}
        </button>
      </div>
      <div className="mt-4">
        <TaskChips topic={topic} solved={solved} current={number} onOpen={(n) => go(topic.id, n)} />
      </div>

      <p className="mt-5 text-[15px] font-semibold text-muted">
        {t.jsTaskOf(number, total)}
        {solved.has(task.id) && <span className="text-green-edge"> · ✓</span>}
      </p>
      <h1 className="mt-1 font-display text-[26px] font-bold leading-tight">{view.title}</h1>
      {view.learn && <LearnBox text={view.learn.text} code={view.learn.code} input={task.learn?.input} />}
      <RichText text={view.text} className="mt-3 text-[17px]" />

      <LoadNote />
      <ExampleBox task={task} example={example} />
      {task.inputs && (
        <div className="mt-3">
          <InputNote input={task.inputs[0]} own="task" />
        </div>
      )}

      <div className="mt-5">
        <CodeEditor
          value={code}
          onChange={change}
          onSubmit={check}
          label={t.jsEditor}
          placeholder={pick(practice.placeholder, lang)}
          lang={practice.code}
          minLines={6}
          errorLine={errorLine}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className="btn btn-soft" disabled={busy !== null} onClick={run}>
          {busy === "run" ? <Spinner /> : "▶"} {t.jsRun}
        </button>
        <button className="btn btn-primary" disabled={busy !== null} onClick={check}>
          {busy === "check" ? <Spinner /> : "✓"} {t.jsCheck}
        </button>
        <span className="hidden text-sm text-muted sm:inline">{t.jsShortcut}</span>
        <button className="ml-auto text-[15px] font-semibold text-muted hover:text-ink" onClick={reset}>
          {t.jsReset}
        </button>
      </div>

      {verdict && (
        <div className="mt-4">
          <VerdictBox
            verdict={verdict}
            task={task}
            code={code}
            topic={topic}
            number={number}
            solved={solved}
            trip={trip}
            saving={saving}
            onRetry={() => save(solved.get(task.id) ?? code)}
            go={go}
          />
        </div>
      )}
      {reply && (
        <div className="mt-4">
          <OutputPanel reply={reply} code={code} quiet={shownAbove} step={step} onAnswer={answer} />
        </div>
      )}

      {view.hint && (
        <details className="mt-5 rounded-2xl border border-line bg-white px-4 py-3">
          <summary className="cursor-pointer font-semibold text-cobalt">💡 {t.jsHint}</summary>
          <RichText text={view.hint} className="mt-2" />
        </details>
      )}

      <div className="mt-8 grid grid-cols-2 gap-3">
        <button className="btn btn-soft" disabled={number === 1} onClick={() => go(topic.id, number - 1)}>
          ← {t.jsPrevTask}
        </button>
        {number < total ? (
          <button className="btn btn-soft" onClick={() => go(topic.id, number + 1)}>
            {t.jsNextTask} →
          </button>
        ) : (
          <button className="btn btn-soft" onClick={() => go()}>
            {t.backToTopics}
          </button>
        )}
      </div>
    </section>
  );
}

// «Новое»: что появляется в этой задаче, коротко и на примере с другими значениями.
// Что выведет пример, считает сам сайт — так вывод всегда совпадает с кодом.
function LearnBox({ text, code, input }: { text: string; code: string; input?: string[] }) {
  const { t } = useLang();
  const practice = usePractice();
  const [output, setOutput] = useState<string[] | null>(null);

  useEffect(() => {
    let alive = true;
    practice.run(code, input).then((reply) => {
      if (alive && !reply.loadFailed) setOutput(reply.cases?.[0] ? outputLines(reply.cases[0].logs, "text") : []);
    });
    return () => {
      alive = false;
    };
  }, [practice, code, input]);

  return (
    <div className="mt-4 rounded-2xl bg-sun-soft px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wider text-[#7a4f00]">💡 {t.jsLearn}</p>
      <RichText text={text} className="mt-1 text-[16px]" />
      <div className="mt-3">
        <CodeView code={code} lang={practice.code} />
      </div>
      {output && output.length > 0 && (
        <div className="mt-2 flex gap-2 text-[15px]">
          <span className="flex-none font-semibold text-[#7a4f00]">{t.jsLearnPrints}</span>
          <pre className="code-font min-w-0 whitespace-pre-wrap break-words">{output.join("\n")}</pre>
        </div>
      )}
    </div>
  );
}

// Что должно получиться со значениями из условия (считает эталон)
function ExampleBox({ task, example }: { task: Task; example: Reply | null }) {
  const { t } = useLang();
  const { format, shown } = usePractice();
  if (!example) return null;
  const expected = example.cases?.[0] ? outputLines(example.cases[0].logs, shown) : [];
  const call = task.fn ? `${task.fn}(${(task.calls?.[0] ?? []).map(format).join(", ")})` : "";
  const returned = example.calls?.[0]?.value?.text;

  return (
    <div className="mt-5 rounded-2xl bg-cobalt-soft px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wider text-cobalt-edge">
        {task.fn ? t.jsExample : t.jsShouldPrint}
      </p>
      {task.fn ? (
        <p className="code-font mt-1 break-words">
          {call} <span className="font-sans text-muted">{t.jsShouldReturn}</span> {returned ?? "…"}
        </p>
      ) : (
        <pre className="code-font mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words">
          {expected.length ? expected.join("\n") : t.jsEmpty}
        </pre>
      )}
    </div>
  );
}

function VerdictBox({
  verdict,
  task,
  code,
  topic,
  number,
  solved,
  trip,
  saving,
  onRetry,
  go,
}: {
  verdict: Verdict;
  task: Task;
  code: string;
  topic: Topic;
  number: number;
  solved: Map<string, string>;
  trip: Trip | null;
  saving: "no" | "yes" | "failed";
  onRetry: () => void;
  go: Go;
}) {
  const { t } = useLang();
  const { topics: TOPICS, format, empty, declare } = usePractice();
  const caseCount = task.inputs?.length ?? (task.vars?.length ? (task.cases?.length ?? 1) : 1);

  if (verdict.ok) {
    const topicDone = solvedIn(topic, solved) === topic.tasks.length;
    const nextOpen = topic.tasks.findIndex((item, i) => i >= number && !solved.has(item.id));
    const anyOpen = nextOpen !== -1 ? nextOpen : topic.tasks.findIndex((item) => !solved.has(item.id));
    const nextTopic = TOPICS[TOPICS.indexOf(topic) + 1];
    return (
      <div role="status" className="rounded-2xl bg-green-soft px-4 py-4 text-green-edge">
        <p className="font-display text-xl font-bold">✅ {topicDone ? `🎉 ${t.jsTopicDone}` : t.jsCorrect}</p>
        {saving === "failed" && (
          <p className="mt-2 font-semibold text-red-edge">
            {t.jsSaveFailed}{" "}
            <button className="underline" onClick={onRetry}>
              {t.jsRetry}
            </button>
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {trip ? (
            <TripNext trip={trip} busy={saving !== "no"} className="btn btn-green" />
          ) : !topicDone && anyOpen !== -1 ? (
            <button className="btn btn-green" onClick={() => go(topic.id, anyOpen + 1)}>
              {t.jsNextTask} →
            </button>
          ) : nextTopic ? (
            <button className="btn btn-green" onClick={() => go(nextTopic.id)}>
              {t.jsNextTopic} →
            </button>
          ) : (
            <button className="btn btn-green" onClick={() => go()}>
              {t.backToTopics}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div role="status" className="rounded-2xl bg-red-soft px-4 py-4 text-red-edge">
      <p className="font-display text-xl font-bold">{verdict.kind === "rule" ? t.jsRuleTitle : t.jsWrong}</p>

      {verdict.kind === "missing" && (
        <p className="mt-2 font-semibold">
          <Inline text={t.jsMissingVar(verdict.name, declare(verdict.name, verdict.value))} />
        </p>
      )}

      {verdict.kind === "output" && (
        <>
          {caseCount > 1 && <CaseLine task={task} index={verdict.caseIndex} total={caseCount} />}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Lines title={t.jsExpected} lines={verdict.expected} mark={verdict.line} />
            <Lines title={t.jsGot} lines={verdict.got} mark={verdict.line} />
          </div>
        </>
      )}

      {verdict.kind === "return" && (
        <div className="mt-2 font-semibold text-ink">
          <p className="code-font break-words">
            {task.fn}({(task.calls?.[verdict.call] ?? []).map(format).join(", ")}){" "}
            <span className="font-sans font-normal">{t.jsShouldReturn}</span> {verdict.expected}
            <span className="font-sans font-normal">, {t.jsButReturned}</span> {verdict.got}
          </p>
          {verdict.got === empty && (
            <p className="mt-2 text-red-edge">
              <Inline text={t.jsNoReturn} />
            </p>
          )}
        </div>
      )}

      {verdict.kind === "fnMissing" && (
        <p className="mt-2 font-semibold">
          <Inline text={t.jsFnMissing(task.fn ?? "")} />
        </p>
      )}

      {verdict.kind === "error" && (
        <div className="mt-2">
          {verdict.caseIndex !== null && caseCount > 1 && (
            <div className="mb-2">
              <CaseLine task={task} index={verdict.caseIndex} total={caseCount} />
            </div>
          )}
          {verdict.call !== null && (
            <p className="code-font mb-1">
              {task.fn}({(task.calls?.[verdict.call] ?? []).map(format).join(", ")})
            </p>
          )}
          <ErrorMessage error={verdict.error} code={code} />
        </div>
      )}

      {verdict.kind === "loadFailed" && <p className="mt-2 font-semibold">{t.pyLoadFailed}</p>}
      {verdict.kind === "timeout" && <p className="mt-2 font-semibold">{t.jsTimeout}</p>}
      {verdict.kind === "rule" && (
        <p className="mt-2 font-semibold">
          <Inline text={verdict.message} />
        </p>
      )}
      {verdict.kind === "broken" && <p className="mt-2 font-semibold">{t.jsBroken}</p>}
    </div>
  );
}

// Какой запуск не прошёл. Первый — код как есть, в остальных сайт поменял значения переменных ученика.
function CaseLine({ task, index, total }: { task: Task; index: number; total: number }) {
  const { t } = useLang();
  const { format } = usePractice();
  return (
    <p className="mt-1 text-[15px] font-semibold">
      {t.jsCaseOf(index + 1, total)}
      {index > 0 && (
        <>
          {" "}
          · <span className="font-normal">{task.inputs ? t.pyOtherInput : t.jsOtherValues}</span>{" "}
          <span className="code-font font-normal">
            {task.inputs ? task.inputs[index].join(", ") : valuesText(task, index, format)}
          </span>
        </>
      )}
    </p>
  );
}

// Столбик вывода; строка, где началось отличие, подсвечена
function Lines({ title, lines, mark }: { title: string; lines: string[]; mark: number }) {
  const { t } = useLang();
  const shown = lines.slice(0, 30);
  return (
    <div className="min-w-0">
      <p className="text-xs font-bold uppercase tracking-wider">{title}</p>
      <div className="code-font mt-1 max-h-72 overflow-auto rounded-xl bg-white px-3 py-2 text-ink">
        {shown.length === 0 ? (
          <p className="font-sans text-muted">{t.jsEmpty}</p>
        ) : (
          shown.map((line, i) => (
            <div
              key={i}
              className={`whitespace-pre-wrap break-words ${i === mark ? "-mx-3 bg-sun-soft px-3 font-bold" : ""}`}
            >
              {line || " "}
            </div>
          ))
        )}
        {lines.length > shown.length && <p className="text-muted">…</p>}
        {mark >= lines.length && lines.length > 0 && <div className="-mx-3 h-[1.6em] bg-sun-soft" />}
      </div>
    </div>
  );
}
