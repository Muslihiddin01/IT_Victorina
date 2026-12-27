"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { CheckIcon, ExternalIcon, SlidesIcon } from "@/components/icons";
import { QuestionImage } from "@/components/question-image";
import { TopicSummary } from "@/components/topic-summary";
import { useMe } from "@/components/student-shell";
import { ErrorText, KeysLoader, PageLoader } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { localize, RU_TEXT, useLang } from "@/lib/i18n";
import { byMonth } from "@/lib/months";
import type { PracticeSet, PracticeTopic } from "@/lib/types";

const LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];
const ALL = "all";
const ALL_COUNT = 20; // столько вопросов в «Все темы» (как на сервере)

// Какая тема открыта — хранится в адресе (/practice?topic=3), чтобы обновление страницы не сбрасывало выбор
function setTopicInUrl(topic: string | null) {
  window.history.replaceState(null, "", topic ? `/practice?topic=${topic}` : "/practice");
}

// Числа, а не сам курс: чтобы не загружать все задачи на эту страницу. Сверяет scripts/check-python.mjs
const COURSE_LESSONS = 15;
const COURSE_TASKS = 128;
const TYPING_TEXTS = 15;

export function Practice() {
  const me = useMe();
  // Тема берётся из адреса: пункт меню «Тренировка» (/practice) всегда ведёт к списку тем
  const topic = useSearchParams().get("topic");
  const [topics, setTopics] = useState<PracticeTopic[] | null>(null);
  const [error, setError] = useState("");
  const { lang, t, err } = useLang();

  useEffect(() => {
    api<{ topics: PracticeTopic[] }>("/api/practice")
      .then((data) => setTopics(data.topics))
      .catch((e) => setError(e instanceof Error ? e.message : RU_TEXT.error));
  }, []);

  // useCallback — чтобы смена языка не перезапускала тренировку (Session зависит от этих функций)
  const open = useCallback((next: string | null) => {
    setTopicInUrl(next);
    window.scrollTo({ top: 0 });
  }, []);
  const backToList = useCallback(() => open(null), [open]);

  if (!me) return <PageLoader />;
  const total = topics?.reduce((sum, item) => sum + item.count, 0) ?? 0;

  return (
    <>
      {topic ? (
        <Session key={topic} topic={topic} onBack={backToList} />
      ) : (
        <section className="mt-6">
          <h1 className="font-display text-[28px] font-bold leading-tight">{t.practiceTitle}</h1>
          <p className="mt-2 text-lg leading-relaxed text-muted">{t.practiceLead}</p>
          <ErrorText>{err(error)}</ErrorText>

          {/* Печатание, Python и JavaScript открываются здесь же: шапка остаётся, загружается только страница */}
          <Link
            href="/typing"
            className="mt-6 flex w-full items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-white p-4 text-left shadow-[0_4px_0_var(--color-line)] transition hover:border-key-edge active:translate-y-1 active:shadow-none"
          >
            <span className="flex gap-1 text-[15px]" aria-hidden>
              <span className="keycap size-[1.9em] -rotate-6 !bg-cobalt-soft">A</span>
              <span className="keycap size-[1.9em] rotate-6 !bg-cobalt-soft">Z</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold leading-snug">{t.typingTitle}</span>
              <span className="block text-[15px] text-muted">{t.typingCardHint}</span>
            </span>
          </Link>

          {/* Печатание Python: перепечатать код, увидеть вывод и ответить на вопрос */}
          <Link
            href="/py/type"
            className="mt-3 flex w-full items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-white p-4 text-left shadow-[0_4px_0_var(--color-line)] transition hover:border-key-edge active:translate-y-1 active:shadow-none"
          >
            <span className="flex gap-1 text-[15px]" aria-hidden>
              <span className="keycap size-[1.9em] -rotate-6 !bg-cobalt-soft">(</span>
              <span className="keycap size-[1.9em] rotate-6 !bg-cobalt-soft">)</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold leading-snug">{t.ptTitle}</span>
              <span className="block text-[15px] text-muted">{t.ptCardHint(TYPING_TEXTS)}</span>
            </span>
          </Link>

          {/* Курс «Python с нуля»: уроки по порядку, много коротких задач */}
          <Link
            href="/py/course"
            className="mt-3 flex w-full items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-white p-4 text-left shadow-[0_4px_0_var(--color-line)] transition hover:border-key-edge active:translate-y-1 active:shadow-none"
          >
            <span className="flex gap-1 text-[15px]" aria-hidden>
              <span className="keycap size-[1.9em] -rotate-6 !bg-green-soft !text-green-edge">1</span>
              <span className="keycap size-[1.9em] rotate-6 !bg-green-soft !text-green-edge">2</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold leading-snug">{t.pyCourseTitle}</span>
              <span className="block text-[15px] text-muted">{t.pyCourseHint(COURSE_LESSONS, COURSE_TASKS)}</span>
            </span>
          </Link>

          {/* Практика Python: основы программирования, разминка по символам и задачи */}
          <Link
            href="/py"
            className="mt-3 flex w-full items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-white p-4 text-left shadow-[0_4px_0_var(--color-line)] transition hover:border-key-edge active:translate-y-1 active:shadow-none"
          >
            <span className="flex gap-1 text-[15px]" aria-hidden>
              <span className="keycap size-[1.9em] -rotate-6 !bg-green-soft !text-green-edge">#</span>
              <span className="keycap size-[1.9em] rotate-6 !bg-green-soft !text-green-edge">:</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold leading-snug">Python</span>
              <span className="block text-[15px] text-muted">{t.pyCardHint}</span>
            </span>
          </Link>

          {/* Практика JavaScript: темы, объяснения и задачи с запуском кода */}
          <Link
            href="/js"
            className="mt-3 flex w-full items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-white p-4 text-left shadow-[0_4px_0_var(--color-line)] transition hover:border-key-edge active:translate-y-1 active:shadow-none"
          >
            <span className="flex gap-1 text-[15px]" aria-hidden>
              <span className="keycap size-[1.9em] -rotate-6 !bg-sun-soft !text-[#7a4f00]">{"{"}</span>
              <span className="keycap size-[1.9em] rotate-6 !bg-sun-soft !text-[#7a4f00]">{"}"}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold leading-snug">{t.jsTitle}</span>
              <span className="block text-[15px] text-muted">{t.jsCardHint}</span>
            </span>
          </Link>

          {!topics ? (
            !error && <KeysLoader className="mt-10 text-[18px]" />
          ) : topics.length === 0 ? (
            <p className="mt-6 text-muted">{t.noTopics}</p>
          ) : (
            <div className="mt-6 space-y-3">
              {total > 0 && (
              <button
                className="flex w-full items-center gap-4 rounded-[20px] bg-cobalt p-4 text-left text-white shadow-[0_5px_0_var(--color-cobalt-edge)] transition active:translate-y-1 active:shadow-none"
                onClick={() => open(ALL)}
              >
                <span className="flex gap-1 text-[15px]" aria-hidden>
                  <span className="keycap size-[1.9em] -rotate-6">?</span>
                  <span className="keycap size-[1.9em] rotate-6">!</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-snug">{t.allTopics}</span>
                  <span className="block text-[15px] text-white/85">{t.allTopicsHint(Math.min(ALL_COUNT, total))}</span>
                </span>
              </button>
              )}

              {byMonth(topics).map((group) => (
              <div key={group.month ?? "none"} className="space-y-2">
              <h3 className="px-1 pt-2 text-[13px] font-bold uppercase tracking-wide text-muted">{t.month(group.month)}</h3>
              <ol className="space-y-2">
                {group.topics.map((item) => (
                  <TopicItem key={item.id} item={item} onOpen={() => open(String(item.id))} />
                ))}
              </ol>
              </div>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}

// Тема в списке: нажатие открывает вопросы. Если у темы есть презентация урока или краткое содержание —
// под названием две кнопки: открыть презентацию (в новой вкладке) и развернуть «Кратко по теме».
function TopicItem({ item, onOpen }: { item: PracticeTopic; onOpen: () => void }) {
  const { lang, t } = useLang();
  const [showSummary, setShowSummary] = useState(false);
  const title = (lang === "tj" && item.titleTj) || item.title;
  const summaryTj = lang === "tj" && item.summaryTj ? item.summaryTj : "";
  const summary = summaryTj || item.summary;
  const hasMaterials = Boolean(item.slidesUrl || summary);
  const card = "rounded-2xl border-[1.5px] border-line bg-white shadow-[0_3px_0_var(--color-line)]";
  const titleRow = (
    <>
      <span lang={lang === "tj" && item.titleTj ? "tg" : "ru"} className="min-w-0 flex-1 font-semibold leading-snug">
        {title}
      </span>
      {item.count > 0 && <span className="flex-none text-sm text-muted">{t.topicCount(item.count)}</span>}
    </>
  );

  if (!hasMaterials) {
    return (
      <li>
        <button
          className={`${card} flex w-full items-center gap-3 px-4 py-3 text-left transition hover:border-key-edge active:translate-y-[3px] active:shadow-none`}
          onClick={onOpen}
        >
          {titleRow}
        </button>
      </li>
    );
  }

  return (
    <li className={`${card} overflow-hidden`}>
      {item.count > 0 ? (
        <button className="flex w-full items-center gap-3 px-4 pb-2 pt-3 text-left transition hover:bg-paper" onClick={onOpen}>
          {titleRow}
        </button>
      ) : (
        <div className="flex items-center gap-3 px-4 pb-2 pt-3">{titleRow}</div>
      )}
      <div className="flex flex-wrap gap-2 px-4 pb-3">
        {item.slidesUrl && (
          <a
            href={item.slidesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-cobalt-soft px-3 text-sm font-semibold text-cobalt transition hover:brightness-95"
          >
            <SlidesIcon className="size-4" /> {t.slidesOpen}
            <ExternalIcon className="size-3.5 opacity-70" />
          </a>
        )}
        {summary && (
          <button
            aria-expanded={showSummary}
            onClick={() => setShowSummary(!showSummary)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-sun-soft px-3 text-sm font-semibold text-[#7a4f00] transition hover:brightness-95"
          >
            {showSummary ? t.summaryHide : t.summaryShow}
            <span aria-hidden className={`inline-block transition ${showSummary ? "rotate-180" : ""}`}>
              ▾
            </span>
          </button>
        )}
      </div>
      {showSummary && summary && (
        <div className="border-t border-line bg-paper/60 px-4 py-3 text-[15px]">
          {lang === "tj" && !summaryTj && <p className="mb-2 text-sm text-muted">{t.summaryNoTj}</p>}
          <TopicSummary text={summary} lang={summaryTj ? "tg" : "ru"} />
        </div>
      )}
    </li>
  );
}

// Номер похвалы в словаре: 0 — идеально … 4 — надо повторить (как в тесте)
function verdict(part: number) {
  if (part === 1) return 0;
  if (part >= 0.8) return 1;
  if (part >= 0.6) return 2;
  if (part >= 0.4) return 3;
  return 4;
}

function Session({ topic, onBack }: { topic: string; onBack: () => void }) {
  const [set, setSet] = useState<PracticeSet | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({}); // номер вопроса → выбранный вариант
  const [error, setError] = useState("");
  const { lang, t, err } = useLang();

  const load = useCallback(async () => {
    setSet(null);
    setError("");
    setIndex(0);
    setAnswers({});
    try {
      setSet(await api<PracticeSet>(`/api/practice/questions?topic=${encodeURIComponent(topic)}`));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) onBack(); // тему удалили — назад к списку
      else setError(e instanceof Error ? e.message : RU_TEXT.error);
    }
  }, [topic, onBack]);

  // Вопросы грузим один раз при открытии темы. Если ученик ушёл по меню и вернулся (Next хранит страницу скрытой),
  // эффект запустится снова — но вопросы и ответы уже есть, он продолжит с того же места.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load();
  }, [load]);

  // Новый вопрос — показываем его с начала
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [index]);

  const back = (
    <button className="text-[15px] font-semibold text-cobalt" onClick={onBack}>
      ← {t.backToTopics}
    </button>
  );

  if (error) {
    return (
      <section className="mt-6">
        {back}
        <div className="mt-4">
          <ErrorText>{err(error)}</ErrorText>
        </div>
        <button className="btn btn-soft mt-4" onClick={load}>
          {t.again}
        </button>
      </section>
    );
  }
  if (!set) return <PageLoader />;

  const title = (lang === "tj" && set.titleTj) || set.title;
  const total = set.questions.length;
  const done = Object.keys(answers).length;
  const score = set.questions.filter((q) => answers[q.n] === q.correct).length;

  if (total === 0) {
    return (
      <section className="mt-6">
        {back}
        <p className="mt-4 text-muted">{t.noTopics}</p>
      </section>
    );
  }

  // Все ответы даны и нажали «Завершить» — итог
  if (index >= total) {
    return (
      <section className="mt-6">
        {back}
        <p className="mt-6 text-lg text-muted">{t.practiceDone}</p>
        <h1 className="mt-1 font-display text-[22px] font-bold leading-tight">{title}</h1>
        <p className="mt-4 font-display text-[56px] font-bold leading-none text-cobalt">
          {score}
          <span className="text-[28px] text-muted">
            {" "}
            {t.of} {total}
          </span>
        </p>
        <p className="mt-4 text-xl font-semibold">{t.verdicts[verdict(score / total)]}</p>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <button className="btn btn-soft" onClick={onBack}>
            {t.otherTopic}
          </button>
          <button className="btn btn-primary" onClick={load}>
            {t.again}
          </button>
        </div>
      </section>
    );
  }

  const question = set.questions[index];
  const shown = localize(question, lang);
  const chosen = answers[question.n];
  const answered = chosen !== undefined;
  const ok = chosen === question.correct;

  return (
    <section className="mt-5 flex-1">
      <div className="flex items-center justify-between gap-3">
        {back}
        <span className="text-sm font-semibold text-muted">{t.scoreNow(score, done)}</span>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-cobalt transition-all" style={{ width: `${(done / total) * 100}%` }} />
      </div>

      <p className="mt-4 text-[15px] font-semibold text-muted">
        {t.questionOf(index + 1, total)}
        {topic === ALL && <> · {shown.topic}</>}
      </p>
      <h1 lang={shown.htmlLang} className="mt-2 text-[22px] font-semibold leading-snug">
        {shown.text}
      </h1>
      {lang === "tj" && !shown.translated && <p className="mt-1 text-sm text-muted">{t.noTranslation}</p>}
      <QuestionImage id={question.image} className="mt-4" />

      <div className="mt-5 space-y-3">
        {shown.options.map((option, i) => {
          const state = !answered ? undefined : i === question.correct ? "right" : i === chosen ? "wrong" : undefined;
          return (
            <button
              key={`${question.n}-${i}`} // новые кнопки для нового вопроса, иначе зелёный цвет прошлого ответа «перетекает»
              className="option"
              data-state={state}
              disabled={answered}
              onClick={() => setAnswers({ ...answers, [question.n]: i })}
            >
              <span className="option-letter">{state === "right" ? <CheckIcon className="size-5" /> : LETTERS[i]}</span>
              <span lang={shown.htmlLang} className="text-[17px] leading-snug">
                {option}
              </span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          role="status"
          className={`mt-5 rounded-2xl px-4 py-3 ${ok ? "bg-green-soft text-green-edge" : "bg-red-soft text-red-edge"}`}
        >
          <p className="font-display text-lg font-bold">{ok ? t.right : t.wrong}</p>
          {!ok && (
            <p lang={shown.htmlLang} className="mt-1 font-semibold">
              {t.correctIs(shown.options[question.correct])}
            </p>
          )}
          {shown.explanation && (
            <p lang={shown.htmlLang} className="mt-2 leading-relaxed text-ink">
              {shown.explanation}
            </p>
          )}
        </div>
      )}

      <div className="mt-6">
        <button className="btn btn-primary w-full text-lg" disabled={!answered} onClick={() => setIndex(index + 1)}>
          {index < total - 1 ? t.next : t.finish}
        </button>
      </div>
    </section>
  );
}
