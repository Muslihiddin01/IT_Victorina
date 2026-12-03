"use client";

import { useEffect, useMemo, useState } from "react";

import { CodeEditor, CodeView } from "@/components/code-editor";
import { Inline, RichText } from "@/components/rich-text";
import { Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { useLang } from "@/lib/i18n";
import {
  checkRequest,
  exampleRequest,
  formatValue,
  judge,
  outputLines,
  runRequest,
  type Reply,
  type Verdict,
} from "@/lib/js/check";
import { pick, taskIn, TOPICS, type Task, type Topic } from "@/lib/js/course";
import { runCode } from "@/lib/js/runner";
import type { Me } from "@/lib/types";

import { ErrorMessage, errorLineOf, OutputPanel, solvedIn, TaskChips, type Go } from "./parts";

// Черновик хранится в браузере у каждого ученика отдельно: обновление страницы код не стирает
function draftKey(userId: string, taskId: string) {
  return `quiz:js:${userId}:${taskId}`;
}
function readDraft(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeDraft(key: string, code: string | null) {
  try {
    if (code === null) localStorage.removeItem(key);
    else localStorage.setItem(key, code);
  } catch {
    // приватный режим — черновик просто не сохранится
  }
}

export function TaskView({
  topic,
  number,
  me,
  solved,
  onSolved,
  go,
}: {
  topic: Topic;
  number: number;
  me: Me;
  solved: Map<string, string>;
  onSolved: (taskId: string, code: string) => void;
  go: Go;
}) {
  const { lang, t } = useLang();
  const task = topic.tasks[number - 1];
  const view = useMemo(() => taskIn(task, lang), [task, lang]);
  const key = draftKey(me.id, task.id);
  const inputs = task.inputs ?? [];

  const [code, setCode] = useState(() => readDraft(key) ?? solved.get(task.id) ?? view.starter);
  const [reply, setReply] = useState<Reply | null>(null); // что вывел код на примере
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [busy, setBusy] = useState<"run" | "check" | null>(null);
  const [saving, setSaving] = useState<"no" | "yes" | "failed">("no");
  const [example, setExample] = useState<Reply | null>(null); // что должно получиться (считает эталон)

  useEffect(() => {
    let alive = true;
    runCode(exampleRequest(task, view.solution)).then((result) => alive && setExample(result));
    return () => {
      alive = false;
    };
  }, [task, view.solution]);

  function change(next: string) {
    setCode(next);
    writeDraft(key, next);
  }

  async function run() {
    if (busy) return;
    setBusy("run");
    setReply(await runCode(runRequest(task, code)));
    setVerdict(null);
    setBusy(null);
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
    setBusy("check");
    const text = code;
    const [expected, actual] = await Promise.all([
      runCode(checkRequest(task, view.solution)),
      runCode(checkRequest(task, text)),
    ]);
    // В консоли — вывод кода на примере (первый набор данных), как после «Запустить»
    setReply({ ...actual, cases: actual.cases?.slice(0, 1), calls: undefined });
    const result = judge(task, lang, text, expected, actual);
    setVerdict(result);
    setBusy(null);
    if (result.ok) {
      onSolved(task.id, text);
      save(text);
    }
  }

  function reset() {
    if (code !== view.starter && !window.confirm(t.jsResetConfirm)) return;
    setCode(view.starter);
    writeDraft(key, null);
    setReply(null);
    setVerdict(null);
  }

  const verdictError = verdict && !verdict.ok && verdict.kind === "error" ? verdict.error : null;
  // После проверки всё главное уже сказано в её итоге: консоль показывает только то, что код вывел,
  // без повтора ошибки и без «ничего не вывел»
  const shownAbove = verdict !== null;
  const errorLine = verdictError
    ? errorLineOf({ compileError: verdictError }, code, inputs)
    : errorLineOf(reply, code, inputs);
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
      {view.learn && <LearnBox text={view.learn.text} code={view.learn.code} />}
      <RichText text={view.text} className="mt-3 text-[17px]" />

      <ExampleBox task={task} example={example} />

      <div className="mt-5">
        <CodeEditor
          value={code}
          onChange={change}
          onSubmit={check}
          label={t.jsEditor}
          placeholder={t.jsPlaceholder}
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
            saving={saving}
            onRetry={() => save(solved.get(task.id) ?? code)}
            go={go}
          />
        </div>
      )}
      {reply && (
        <div className="mt-4">
          <OutputPanel reply={reply} code={code} inputs={inputs} quiet={shownAbove} />
        </div>
      )}

      {view.hint && (
        <details className="mt-5 rounded-2xl border-[1.5px] border-line bg-white px-4 py-3">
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
function LearnBox({ text, code }: { text: string; code: string }) {
  const { t } = useLang();
  const [output, setOutput] = useState<string[] | null>(null);

  useEffect(() => {
    let alive = true;
    runCode(runRequest(null, code)).then((reply) => {
      if (alive) setOutput(reply.cases?.[0] ? outputLines(reply.cases[0].logs, "text") : []);
    });
    return () => {
      alive = false;
    };
  }, [code]);

  return (
    <div className="mt-4 rounded-2xl bg-sun-soft px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wider text-[#7a4f00]">💡 {t.jsLearn}</p>
      <RichText text={text} className="mt-1 text-[16px]" />
      <div className="mt-3">
        <CodeView code={code} />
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

// «Дано» и что должно получиться на этих данных
function ExampleBox({ task, example }: { task: Task; example: Reply | null }) {
  const { t } = useLang();
  const inputs = task.inputs ?? [];
  const values = task.cases?.[0] ?? [];
  const expected = example?.cases?.[0] ? outputLines(example.cases[0].logs, "text") : null;
  const call = task.fn ? `${task.fn}(${(task.calls?.[0] ?? []).map(formatValue).join(", ")})` : "";
  const returned = example?.calls?.[0]?.value?.text;
  if (!inputs.length && !example) return null;

  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      {inputs.length > 0 && (
        <div className="rounded-2xl border-[1.5px] border-line bg-white px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">{t.jsGiven}</p>
          <pre className="code-font mt-1 whitespace-pre-wrap break-words">
            {inputs.map((name, i) => `${name} = ${formatValue(values[i])}`).join("\n")}
          </pre>
          <p className="mt-2 text-sm leading-snug text-muted">{t.jsGivenHint}</p>
        </div>
      )}
      {example && (
        <div className={`rounded-2xl bg-cobalt-soft px-4 py-3 ${inputs.length ? "" : "sm:col-span-2"}`}>
          <p className="text-xs font-bold uppercase tracking-wider text-cobalt-edge">
            {task.fn ? t.jsExample : t.jsShouldPrint}
          </p>
          {task.fn ? (
            <p className="code-font mt-1 break-words">
              {call} <span className="font-sans text-muted">{t.jsShouldReturn}</span> {returned ?? "…"}
            </p>
          ) : (
            <pre className="code-font mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words">
              {expected?.length ? expected.join("\n") : t.jsEmpty}
            </pre>
          )}
        </div>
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
  saving: "no" | "yes" | "failed";
  onRetry: () => void;
  go: Go;
}) {
  const { t } = useLang();
  const inputs = task.inputs ?? [];
  const caseCount = task.cases?.length ?? 1;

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
          {!topicDone && anyOpen !== -1 ? (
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

  const values = (index: number) =>
    inputs.length ? inputs.map((name, i) => `${name} = ${formatValue(task.cases?.[index]?.[i])}`).join(", ") : "";

  return (
    <div role="status" className="rounded-2xl bg-red-soft px-4 py-4 text-red-edge">
      <p className="font-display text-xl font-bold">{verdict.kind === "rule" ? t.jsRuleTitle : t.jsWrong}</p>

      {verdict.kind === "output" && (
        <>
          {caseCount > 1 && (
            <p className="mt-1 text-[15px] font-semibold">
              {t.jsCaseOf(verdict.caseIndex + 1, caseCount)}
              {inputs.length > 0 && <span className="code-font font-normal"> · {values(verdict.caseIndex)}</span>}
            </p>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Lines title={t.jsExpected} lines={verdict.expected} mark={verdict.line} />
            <Lines title={t.jsGot} lines={verdict.got} mark={verdict.line} />
          </div>
        </>
      )}

      {verdict.kind === "return" && (
        <div className="mt-2 font-semibold text-ink">
          <p className="code-font break-words">
            {task.fn}({(task.calls?.[verdict.call] ?? []).map(formatValue).join(", ")}){" "}
            <span className="font-sans font-normal">{t.jsShouldReturn}</span> {verdict.expected}
            <span className="font-sans font-normal">, {t.jsButReturned}</span> {verdict.got}
          </p>
          {verdict.got === "undefined" && (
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
          {verdict.caseIndex !== null && inputs.length > 0 && caseCount > 1 && (
            <p className="mb-1 text-[15px] font-semibold">
              {t.jsCaseOf(verdict.caseIndex + 1, caseCount)}
              <span className="code-font font-normal"> · {values(verdict.caseIndex)}</span>
            </p>
          )}
          {verdict.call !== null && (
            <p className="code-font mb-1">
              {task.fn}({(task.calls?.[verdict.call] ?? []).map(formatValue).join(", ")})
            </p>
          )}
          <ErrorMessage error={verdict.error} code={code} inputs={inputs} />
        </div>
      )}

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
