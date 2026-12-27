"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { GradeBadge } from "@/components/grades";
import { CheckIcon } from "@/components/icons";
import { useMe } from "@/components/student-shell";
import { ErrorText, PageLoader } from "@/components/ui";
import { api } from "@/lib/client";
import { GRADE_KEYS, gradeOf } from "@/lib/grades";
import { RU_TEXT, useLang, type Lang } from "@/lib/i18n";
import { TOPICS } from "@/lib/js/course";
import { pick, type Topic } from "@/lib/js/define";
import { PY_TOPICS } from "@/lib/py/course";
import { PY_COURSE } from "@/lib/py/lessons";
import { PY_TYPING } from "@/lib/py/typing";
import type { MyJournal, MyJournalTest } from "@/lib/types";

const MONTHS_TJ = ["январ", "феврал", "март", "апрел", "май", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"];

// «3 декабря» (в этом году) или «3 декабря 2025 г.»; по-таджикски названия месяцев свои
function dateText(ts: number, lang: Lang) {
  const date = new Date(ts);
  const thisYear = date.getFullYear() === new Date().getFullYear();
  if (lang === "tj") return `${date.getDate()} ${MONTHS_TJ[date.getMonth()]}${thisYear ? "" : ` ${date.getFullYear()}`}`;
  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", ...(thisYear ? {} : { year: "numeric" }) });
}

const partOf = (test: MyJournalTest) =>
  test.kind === "quiz" && test.submitted && test.score !== null && test.total ? test.score / test.total : null;

export function MyJournalPage() {
  const { t, err } = useLang();
  const me = useMe();
  const [data, setData] = useState<MyJournal | null>(null);
  const [error, setError] = useState("");

  const student = me?.role === "student";
  useEffect(() => {
    if (!student) return; // у учителя своего журнала ученика нет
    api<MyJournal>("/api/journal")
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : RU_TEXT.error));
  }, [student]);

  if (!me) return <PageLoader />;
  return error ? (
    <div className="mt-6">
      <ErrorText>{err(error)}</ErrorText>
    </div>
  ) : me.role === "guest" ? (
    <p className="mt-6 rounded-2xl bg-sun-soft px-4 py-3 text-[15px] font-semibold text-[#7a4f00]">{t.guestNoJournal}</p>
  ) : me.role !== "student" ? (
    <div className="mt-6 rounded-2xl bg-sun-soft px-4 py-3 text-[15px] font-semibold text-[#7a4f00]">
      <p>{t.journalTeacherNote}</p>
      <a href="/admin/journal" className="mt-2 inline-block text-cobalt">
        {t.journalTeacherLink} →
      </a>
    </div>
  ) : !data ? (
    <PageLoader />
  ) : (
    <Journal data={data} />
  );
}

function Journal({ data }: { data: MyJournal }) {
  const { t } = useLang();
  const grades = data.tests.map(partOf).filter((part): part is number => part !== null).map((part) => gradeOf(part, data.grades));
  const average = grades.length ? grades.reduce((sum, grade) => sum + grade, 0) / grades.length : null;
  const { best, goal } = data.typing;
  const allTopics = [...PY_COURSE, ...PY_TOPICS, ...TOPICS];
  const passedTopics = allTopics.filter((topic) => (data.js[topic.id] ?? 0) >= topic.tasks.length).length;

  return (
    <div className="mt-6 space-y-8">
      <div>
        <h1 className="font-display text-[28px] font-bold leading-tight">{t.journalTitle}</h1>
        <p className="mt-1 text-lg text-muted">
          {data.name} · {t.journalLead}
        </p>
      </div>

      <section className="grid grid-cols-2 gap-3">
        <Stat label={t.journalAverage} value={average === null ? "—" : average.toFixed(1).replace(".", ",")} />
        <Stat label={t.journalDone} value={String(grades.length)} />
        <Stat
          label={t.journalTypingBest}
          value={best === null ? "—" : String(best)}
          hint={t.typingGoal(goal)}
          tone={best !== null && best >= goal ? "good" : undefined}
        />
        <Stat
          label={t.journalCodeTopics}
          value={`${passedTopics} / ${allTopics.length}`}
          tone={passedTopics > 0 ? "good" : undefined}
        />
      </section>

      <Tests data={data} />
      <Typing best={best} goal={goal} />
      <PyTypingLine solved={data.js} />
      <CodeTopics title={t.pyCourseTitle} path="/py/course" topics={PY_COURSE} solved={data.js} />
      <CodeTopics title="Python" path="/py" topics={PY_TOPICS} solved={data.js} />
      <CodeTopics title="JavaScript" path="/js" topics={TOPICS} solved={data.js} />
    </div>
  );
}

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "good" }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3 shadow-[0_3px_0_var(--color-line)]">
      <p className="text-sm text-muted">{label}</p>
      <p className={`font-display text-2xl font-bold tabular-nums ${tone === "good" ? "text-green-edge" : "text-cobalt"}`}>
        {value}
      </p>
      {hint && <p className="text-[13px] leading-snug text-muted">{hint}</p>}
    </div>
  );
}

// Все тесты ученика, новые сверху
function Tests({ data }: { data: MyJournal }) {
  const { lang, t } = useLang();
  return (
    <section>
      <h2 className="font-display text-xl font-bold">{t.journalTests}</h2>
      {data.tests.length === 0 ? (
        <p className="mt-2 text-muted">{t.journalNoTests}</p>
      ) : (
        <ol className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border-[1.5px] border-line bg-white">
          {[...data.tests].reverse().map((test) => {
            const part = partOf(test);
            return (
              <li key={test.roomId} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{test.title}</span>
                  <span className="block text-sm text-muted">
                    {dateText(test.date, lang)}
                    {test.kind === "typing" && ` · ${t.journalTypingTest}`}
                  </span>
                </span>
                {test.kind === "typing" && test.wpm !== null ? (
                  <b className="flex-none font-display text-lg tabular-nums">{t.journalWpm(test.wpm)}</b>
                ) : part !== null ? (
                  <span className="flex flex-none items-center gap-2.5">
                    <span className="text-right text-sm leading-tight text-muted">
                      <b className="block text-[15px] text-ink">{t.journalOutOf(test.score!, test.total!)}</b>
                      {Math.round(part * 100)}%
                    </span>
                    <GradeBadge grade={gradeOf(part, data.grades)} />
                  </span>
                ) : (
                  <span className="flex-none text-sm text-muted">
                    {test.running ? t.journalTestRunning : t.journalNotSubmitted}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {t.journalGradeRule(GRADE_KEYS.map((key) => data.grades[key]))}
      </p>
    </section>
  );
}

// Печатание: рекорд и норма. Ссылка открывает тренировку здесь же, шапка остаётся
function Typing({ best, goal }: { best: number | null; goal: number }) {
  const { t } = useLang();
  const passed = best !== null && best >= goal;
  return (
    <section>
      <h2 className="font-display text-xl font-bold">{t.typingTitle}</h2>
      <div
        className={`mt-3 rounded-2xl px-4 py-3 text-[15px] font-semibold ${
          passed ? "bg-green-soft text-green-edge" : "bg-sun-soft text-[#7a4f00]"
        }`}
      >
        {best === null ? (
          <p>
            {t.journalNoTyping} {t.typingGoal(goal)}.
          </p>
        ) : (
          <p>
            {t.typingRecord}: {best} {t.wpm}.{" "}
            {passed ? t.typingGoalPassed(goal) : t.typingGoalMissed(goal, goal - best)}
          </p>
        )}
        <Link href="/typing" className="mt-2 inline-block text-cobalt">
          {t.journalToTyping} →
        </Link>
      </div>
    </section>
  );
}

// Печатание Python: сколько текстов напечатано
function PyTypingLine({ solved }: { solved: Record<string, number> }) {
  const { t } = useLang();
  const total = PY_TYPING.reduce((sum, topic) => sum + topic.tasks.length, 0);
  const done = PY_TYPING.reduce((sum, topic) => sum + (solved[topic.id] ?? 0), 0);
  return (
    <section>
      <h2 className="font-display text-xl font-bold">{t.ptTitle}</h2>
      <div
        className={`mt-3 rounded-2xl px-4 py-3 text-[15px] font-semibold ${
          done >= total ? "bg-green-soft text-green-edge" : "bg-cobalt-soft text-cobalt-edge"
        }`}
      >
        <p>{t.ptProgress(done, total)}</p>
        <Link href="/py/type" className="mt-2 inline-block text-cobalt">
          {t.ptTo} →
        </Link>
      </div>
    </section>
  );
}

// Темы Python или JavaScript по порядку: сколько задач решено, пройденная тема — с галочкой
function CodeTopics({
  title,
  path,
  topics,
  solved,
}: {
  title: string;
  path: string;
  topics: Topic[];
  solved: Record<string, number>;
}) {
  const { lang, t } = useLang();
  const tasks = topics.reduce((sum, topic) => sum + (solved[topic.id] ?? 0), 0);
  const all = topics.reduce((sum, topic) => sum + topic.tasks.length, 0);
  const passed = topics.filter((topic) => (solved[topic.id] ?? 0) >= topic.tasks.length).length;
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold">{title}</h2>
        <Link href={path} className="text-[15px] font-semibold text-cobalt">
          {t.journalToJs} →
        </Link>
      </div>
      <p className="mt-1 text-sm text-muted">{t.jsProgress(passed, topics.length, tasks, all)}</p>
      <ol className="mt-3 space-y-2">
        {topics.map((topic, i) => {
          const done = Math.min(solved[topic.id] ?? 0, topic.tasks.length);
          const total = topic.tasks.length;
          const complete = done === total;
          return (
            <li key={topic.id}>
              <Link
                href={`${path}?topic=${topic.id}`}
                className="flex items-center gap-3 rounded-2xl border-[1.5px] border-line bg-white px-4 py-3 transition hover:border-key-edge"
              >
                <span
                  className={`grid size-8 flex-none place-items-center rounded-lg font-display text-sm font-bold ${
                    complete ? "bg-green text-white" : "bg-cobalt-soft text-cobalt"
                  }`}
                  aria-hidden
                >
                  {complete ? <CheckIcon className="size-5" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{pick(topic.title, lang)}</span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line">
                    <span
                      className={`block h-full rounded-full ${complete ? "bg-green" : "bg-cobalt"}`}
                      style={{ width: `${(done / total) * 100}%` }}
                    />
                  </span>
                </span>
                <span
                  className={`flex-none text-sm tabular-nums ${complete ? "font-semibold text-green-edge" : "text-muted"}`}
                >
                  {complete ? t.jsTopicPassed : `${done} / ${total}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
