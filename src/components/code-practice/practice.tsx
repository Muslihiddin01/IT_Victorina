"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { CodeEditor } from "@/components/code-editor";
import { HomeworkBar, useHomeworkTrip } from "@/components/homework-trip";
import { CheckIcon } from "@/components/icons";
import { RichText } from "@/components/rich-text";
import { useMe } from "@/components/student-shell";
import { ErrorText, PageLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { RU_TEXT, useLang } from "@/lib/i18n";
import { pick, type Topic } from "@/lib/js/define";
import type { Practice } from "@/lib/practice/types";
import type { JsSolved } from "@/lib/types";

import { PracticeContext, usePractice } from "./context";
import { errorLineOf, InputNote, LoadNote, OutputPanel, solvedIn, TaskChips, type Go } from "./parts";
import { TaskView } from "./task-view";
import { useConsole } from "./use-console";

// extra — раздел перед темами со своей страницей (у Python — разминка по символам)
type Extra = { topic: string; card: (open: () => void) => ReactNode; page: (back: () => void) => ReactNode };

export function CodePractice({ practice, extra }: { practice: Practice; extra?: Extra }) {
  const params = useSearchParams();
  const { t, err } = useLang();
  const me = useMe();
  const [solved, setSolved] = useState<Map<string, string> | null>(null); // задача → код верного решения
  const [error, setError] = useState("");

  useEffect(() => {
    practice.warmUp(); // поток для запуска кода готовим заранее
    api<{ solved: JsSolved[] }>("/api/js")
      .then((data) => setSolved(new Map(data.solved.map((item) => [item.taskId, item.code]))))
      .catch((e) => {
        setError(e instanceof Error ? e.message : RU_TEXT.error);
        setSolved(new Map());
      });
  }, [practice]);

  // Переходы — через адрес страницы: «Назад» в браузере работает, обновление не сбрасывает место
  const go = useCallback<Go>((topic, task) => {
    const query = new URLSearchParams(topic ? { topic } : {});
    if (topic && task) query.set("task", String(task));
    const hw = new URLSearchParams(window.location.search).get("hw"); // пришёл из домашки — не теряем её
    if (hw) query.set("hw", hw);
    window.history.pushState(null, "", `${practice.path}${query.size ? `?${query}` : ""}`);
    window.scrollTo({ top: 0 });
  }, [practice]);

  const markSolved = useCallback((taskId: string, code: string) => {
    setSolved((current) => new Map(current).set(taskId, code));
  }, []);

  const topic = practice.topics.find((item) => item.id === params.get("topic"));
  const number = Number(params.get("task"));
  const task = topic && Number.isInteger(number) && number >= 1 && number <= topic.tasks.length ? number : 0;
  const trip = useHomeworkTrip((id) => solved?.has(id) ?? false, topic?.tasks[task - 1]?.id);

  if (!me) return <PageLoader />;

  if (extra && params.get("topic") === extra.topic) return extra.page(() => go());

  return (
    <PracticeContext value={practice}>
      {me.role === "admin" && (
        <p className="mt-4 rounded-2xl bg-sun-soft px-4 py-3 text-[15px] font-semibold text-[#7a4f00]">{t.jsTeacherNote}</p>
      )}
      {trip && <HomeworkBar trip={trip} />}
      {error && (
        <div className="mt-4">
          <ErrorText>{err(error)}</ErrorText>
        </div>
      )}
      {!solved ? (
        <PageLoader />
      ) : !topic ? (
        <TopicList solved={solved} go={go} card={extra?.card(() => go(extra.topic))} />
      ) : task ? (
        <TaskView
          key={`${topic.id}-${task}`}
          topic={topic}
          number={task}
          me={me}
          solved={solved}
          trip={trip}
          onSolved={markSolved}
          go={go}
        />
      ) : (
        <TopicIntro key={topic.id} topic={topic} solved={solved} go={go} />
      )}
    </PracticeContext>
  );
}

function TopicList({ solved, go, card }: { solved: Map<string, string>; go: Go; card?: ReactNode }) {
  const { lang, t } = useLang();
  const { topics: TOPICS, title, lead } = usePractice();
  const tasks = TOPICS.reduce((sum, topic) => sum + topic.tasks.length, 0);
  const done = TOPICS.reduce((sum, topic) => sum + solvedIn(topic, solved), 0);
  const passed = TOPICS.filter((topic) => solvedIn(topic, solved) === topic.tasks.length).length;
  return (
    <section className="mt-6">
      <Link href="/practice" className="text-[15px] font-semibold text-cobalt">
        ← {t.navPractice}
      </Link>
      <h1 className="mt-3 font-display text-[28px] font-bold leading-tight">{pick(title, lang)}</h1>
      <p className="mt-2 text-lg leading-relaxed text-muted">{pick(lead, lang)}</p>
      <p className="mt-3 text-[15px] font-semibold text-ink">
        {passed === TOPICS.length ? `🎉 ${t.jsAllDone}` : t.jsProgress(passed, TOPICS.length, done, tasks)}
      </p>

      {card && <div className="mt-6">{card}</div>}
      <ol className={`${card ? "mt-3" : "mt-6"} space-y-3`}>
        {TOPICS.map((topic, i) => {
          const done = solvedIn(topic, solved);
          const total = topic.tasks.length;
          const complete = done === total;
          return (
            <li key={topic.id}>
              <button
                className="flex w-full items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left shadow-card transition hover:border-key-edge active:scale-[0.99]"
                onClick={() => go(topic.id)}
              >
                <span
                  className={`grid size-11 flex-none place-items-center rounded-xl font-display text-lg font-bold ${
                    complete ? "bg-green text-white" : "bg-cobalt-soft text-cobalt"
                  }`}
                  aria-hidden
                >
                  {complete ? <CheckIcon className="size-6" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-snug">{pick(topic.title, lang)}</span>
                  <span className="block text-[15px] text-muted">{pick(topic.short, lang)}</span>
                  <span className="mt-2 flex items-center gap-3">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                      <span
                        className={`block h-full rounded-full ${complete ? "bg-green" : "bg-cobalt"}`}
                        style={{ width: `${(done / total) * 100}%` }}
                      />
                    </span>
                    <span className="flex-none text-sm tabular-nums text-muted">
                      {complete ? t.jsTopicPassed : `${done} / ${t.jsTasks(total)}`}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function TopicIntro({ topic, solved, go }: { topic: Topic; solved: Map<string, string>; go: Go }) {
  const { lang, t } = useLang();
  const { topics: TOPICS } = usePractice();
  const index = TOPICS.indexOf(topic);
  const done = solvedIn(topic, solved);
  const firstOpen = topic.tasks.findIndex((task) => !solved.has(task.id));
  return (
    <section className="mt-6">
      <button className="text-[15px] font-semibold text-cobalt" onClick={() => go()}>
        ← {t.backToTopics}
      </button>
      <p className="mt-4 text-[15px] font-semibold text-muted">{t.jsTopicOf(index + 1, TOPICS.length)}</p>
      <h1 className="mt-1 font-display text-[28px] font-bold leading-tight">{pick(topic.title, lang)}</h1>
      <p className="mt-1 text-muted">{t.jsTryIt}</p>
      <LoadNote />

      <div className="mt-6 space-y-5 text-[17px]">
        {topic.intro.map((block, i) =>
          "text" in block ? (
            <RichText key={i} text={pick(block.text, lang)} />
          ) : (
            <Example key={`${lang}-${i}`} code={pick(block.code, lang)} input={block.input} />
          ),
        )}
      </div>

      <button
        className="btn btn-primary mt-8 w-full text-lg"
        onClick={() => go(topic.id, firstOpen === -1 ? 1 : firstOpen + 1)}
      >
        {done > 0 && firstOpen !== -1 ? t.jsContinue : t.jsToTasks} →
      </button>
      <div className="mt-5">
        <TaskChips topic={topic} solved={solved} onOpen={(n) => go(topic.id, n)} />
      </div>
    </section>
  );
}

// Пример в объяснении: его можно поменять и запустить
function Example({ code: original, input }: { code: string; input?: string[] }) {
  const { t } = useLang();
  const practice = usePractice();
  const [code, setCode] = useState(original);
  const { reply, busy, step, start, answer, show } = useConsole(practice);
  const run = () => {
    if (!busy) void start(code);
  };

  return (
    <div className="space-y-2">
      <CodeEditor
        value={code}
        onChange={setCode}
        onSubmit={run}
        label={t.jsEditor}
        minLines={1}
        errorLine={errorLineOf(practice, reply, code)}
        lang={practice.code}
      />
      {input && <InputNote input={input} own="example" />}
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-sm btn-primary" disabled={busy} onClick={run}>
          {busy ? <Spinner /> : "▶"} {t.jsRun}
        </button>
        {code !== original && (
          <button
            className="btn btn-sm btn-soft"
            onClick={() => {
              setCode(original);
              show(null);
            }}
          >
            {t.jsResetExample}
          </button>
        )}
      </div>
      {reply && <OutputPanel reply={reply} code={code} step={step} onAnswer={answer} />}
    </div>
  );
}
