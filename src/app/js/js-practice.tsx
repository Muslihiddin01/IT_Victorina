"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { CodeEditor } from "@/components/code-editor";
import { CheckIcon } from "@/components/icons";
import { RichText } from "@/components/rich-text";
import { StudentHeader } from "@/components/student-header";
import { ErrorText, FullScreenLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { RU_TEXT, useLang } from "@/lib/i18n";
import { runRequest, type Reply } from "@/lib/js/check";
import { findTopic, pick, TASK_COUNT, TOPICS, type Topic } from "@/lib/js/course";
import { runCode, warmUp } from "@/lib/js/runner";
import type { JsSolved, Me } from "@/lib/types";

import { errorLineOf, OutputPanel, solvedIn, TaskChips, type Go } from "./parts";
import { TaskView } from "./task-view";

export function JsPractice() {
  const params = useSearchParams();
  const { t, err } = useLang();
  const [me, setMe] = useState<Me | null>(null);
  const [solved, setSolved] = useState<Map<string, string> | null>(null); // задача → код верного решения
  const [error, setError] = useState("");

  useEffect(() => {
    warmUp(); // поток для запуска кода готовим заранее
    api<{ user: Me | null }>("/api/me")
      .then(async ({ user }) => {
        if (!user) {
          window.location.replace("/login");
          return;
        }
        setMe(user);
        try {
          const data = await api<{ solved: JsSolved[] }>("/api/js");
          setSolved(new Map(data.solved.map((item) => [item.taskId, item.code])));
        } catch (e) {
          setError(e instanceof Error ? e.message : RU_TEXT.error);
          setSolved(new Map());
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : RU_TEXT.error));
  }, []);

  // Переходы — через адрес страницы: «Назад» в браузере работает, обновление не сбрасывает место
  const go = useCallback<Go>((topic, task) => {
    const query = topic ? `?topic=${topic}${task ? `&task=${task}` : ""}` : "";
    window.history.pushState(null, "", `/js${query}`);
    window.scrollTo({ top: 0 });
  }, []);

  const markSolved = useCallback((taskId: string, code: string) => {
    setSolved((current) => new Map(current).set(taskId, code));
  }, []);

  if (!me) {
    return error ? (
      <main className="mx-auto w-full max-w-xl px-4 pt-8">
        <ErrorText>{err(error)}</ErrorText>
      </main>
    ) : (
      <FullScreenLoader />
    );
  }

  const topic = findTopic(params.get("topic"));
  const number = Number(params.get("task"));
  const task = topic && Number.isInteger(number) && number >= 1 && number <= topic.tasks.length ? number : 0;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-12 pt-4 sm:px-6">
      <StudentHeader active="practice" />
      {me.role !== "student" && (
        <p className="mt-4 rounded-2xl bg-sun-soft px-4 py-3 text-[15px] font-semibold text-[#7a4f00]">{t.jsTeacherNote}</p>
      )}
      {error && (
        <div className="mt-4">
          <ErrorText>{err(error)}</ErrorText>
        </div>
      )}
      {!solved ? (
        <Spinner className="mt-8 size-6 text-cobalt" />
      ) : !topic ? (
        <TopicList solved={solved} go={go} />
      ) : task ? (
        <TaskView
          key={`${topic.id}-${task}`}
          topic={topic}
          number={task}
          me={me}
          solved={solved}
          onSolved={markSolved}
          go={go}
        />
      ) : (
        <TopicIntro key={topic.id} topic={topic} solved={solved} go={go} />
      )}
    </main>
  );
}

function TopicList({ solved, go }: { solved: Map<string, string>; go: Go }) {
  const { lang, t } = useLang();
  const passed = TOPICS.filter((topic) => solvedIn(topic, solved) === topic.tasks.length).length;
  return (
    <section className="mt-6">
      <a href="/practice" className="text-[15px] font-semibold text-cobalt">
        ← {t.navPractice}
      </a>
      <h1 className="mt-3 font-display text-[28px] font-bold leading-tight">{t.jsTitle}</h1>
      <p className="mt-2 text-lg leading-relaxed text-muted">{t.jsLead}</p>
      <p className="mt-3 text-[15px] font-semibold text-ink">
        {passed === TOPICS.length ? `🎉 ${t.jsAllDone}` : t.jsProgress(passed, TOPICS.length, solved.size, TASK_COUNT)}
      </p>

      <ol className="mt-6 space-y-3">
        {TOPICS.map((topic, i) => {
          const done = solvedIn(topic, solved);
          const total = topic.tasks.length;
          const complete = done === total;
          return (
            <li key={topic.id}>
              <button
                className="flex w-full items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-white p-4 text-left shadow-[0_4px_0_var(--color-line)] transition hover:border-key-edge active:translate-y-1 active:shadow-none"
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

      <div className="mt-6 space-y-5 text-[17px]">
        {topic.intro.map((block, i) =>
          "text" in block ? (
            <RichText key={i} text={pick(block.text, lang)} />
          ) : (
            <Example key={`${lang}-${i}`} code={pick(block.code, lang)} />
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
function Example({ code: original }: { code: string }) {
  const { t } = useLang();
  const [code, setCode] = useState(original);
  const [reply, setReply] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setReply(await runCode(runRequest(null, code)));
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <CodeEditor
        value={code}
        onChange={setCode}
        onSubmit={run}
        label={t.jsEditor}
        minLines={1}
        errorLine={errorLineOf(reply, code, [])}
      />
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-sm btn-primary" disabled={busy} onClick={run}>
          {busy ? <Spinner /> : "▶"} {t.jsRun}
        </button>
        {code !== original && (
          <button
            className="btn btn-sm btn-soft"
            onClick={() => {
              setCode(original);
              setReply(null);
            }}
          >
            {t.jsResetExample}
          </button>
        )}
      </div>
      {reply && <OutputPanel reply={reply} code={code} inputs={[]} />}
    </div>
  );
}
