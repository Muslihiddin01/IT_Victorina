"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { CheckIcon } from "@/components/icons";
import { QuestionImage } from "@/components/question-image";
import { ErrorText, PageLoader, Spinner } from "@/components/ui";
import { api, formatTimer } from "@/lib/client";
import { useNow } from "@/lib/homework-view";
import { LangSwitch, localize, RU_TEXT, useLang } from "@/lib/i18n";
import type { MyPenalty } from "@/lib/types";

import { SubmitForm } from "./submit-form";

const LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];
const clock = (ts: number) => new Date(ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

// Отработка ученика: 20 минут на домашку → тест из 5 вопросов → итог
export function PenaltyView({ id }: { id: number }) {
  const { err } = useLang();
  const [data, setData] = useState<MyPenalty | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");
  // Время сервера: часы на телефоне ученика могут отставать
  const now = useNow(1000) + offset;

  const take = useCallback((penalty: MyPenalty) => {
    setOffset(penalty.serverNow - Date.now());
    setData(penalty);
    setError("");
  }, []);

  const load = useCallback(async () => {
    try {
      take(await api<MyPenalty>(`/api/penalty/${id}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : RU_TEXT.error);
    }
  }, [id, take]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- первая загрузка
    load();
  }, [load]);

  // Таймер дошёл до нуля — спрашиваем сервер, что дальше (он сам закрывает этап)
  const deadline =
    data?.stage === "homework" ? data.hwEndsAt : data?.stage === "test" ? data.testEndsAt : data?.stage === "ready" ? data.endsAt : null;
  const expired = deadline !== null && deadline !== undefined && now >= deadline;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- этап сменился по времени
    if (expired) load();
  }, [expired, load]);

  const act = useCallback(
    async (body: Record<string, unknown>) => {
      try {
        take(await api<MyPenalty>(`/api/penalty/${id}`, { method: "POST", body }));
      } catch (e) {
        setError(e instanceof Error ? e.message : RU_TEXT.error);
        load();
      }
    },
    [id, take, load],
  );

  // Ответ отмечаем у себя сразу и сохраняем на сервере в фоне. Ответ сервера экран не трогает:
  // иначе запоздавший ответ на прошлый клик стёр бы отметку следующего вопроса.
  const answer = useCallback(
    (n: number, option: number) => {
      setData((current) => (current ? { ...current, answers: { ...current.answers, [n]: option } } : current));
      api(`/api/penalty/${id}`, { method: "POST", body: { action: "answer", n, option } }).catch((e) => {
        setError(e instanceof Error ? e.message : RU_TEXT.error);
        load();
      });
    },
    [id, load],
  );

  if (!data) {
    return error ? (
      <div className="mt-6">
        <ErrorText>{err(error)}</ErrorText>
      </div>
    ) : (
      <PageLoader />
    );
  }

  return (
    <section className="mt-6">
      {data.stage === "homework" && <HomeworkStage data={data} now={now} onSaved={load} />}
      {data.stage === "ready" && <ReadyStage data={data} onStart={() => act({ action: "start" })} />}
      {data.stage === "test" && <TestStage data={data} now={now} act={act} onAnswer={answer} />}
      {data.stage === "done" && <DoneStage data={data} />}
      <div className="mt-4">
        <ErrorText>{err(error)}</ErrorText>
      </div>
    </section>
  );
}

function PenaltyHeader({ label, remaining }: { label: string; remaining: number | null }) {
  const { t } = useLang();
  const urgent = remaining !== null && remaining < 3 * 60_000;
  return (
    <div className="flex items-center justify-between gap-3 rounded-[20px] bg-red px-4 py-3 text-white shadow-[0_4px_0_var(--color-red-edge)]">
      <span className="font-display text-xl font-bold">{t.penTitle}</span>
      {remaining !== null && (
        <span className="text-right leading-tight">
          <span className="block text-[13px] font-semibold opacity-90">{label}</span>
          <span className={`font-display text-2xl font-bold tabular-nums ${urgent ? "animate-pulse" : ""}`}>
            {formatTimer(remaining)}
          </span>
        </span>
      )}
    </div>
  );
}

function HomeworkStage({ data, now, onSaved }: { data: MyPenalty; now: number; onSaved: () => Promise<void> }) {
  const { t, err } = useLang();
  const hw = data.homework;
  return (
    <>
      <PenaltyHeader label={t.penHwLeft} remaining={Math.max(0, data.hwEndsAt - now)} />
      <p className="mt-4 text-[17px] leading-relaxed">{t.penLead}</p>
      <ol className="mt-3 space-y-2">
        <li className="flex gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_2px_0_var(--color-line)]">
          <b className="font-display text-red">1</b>
          <span>{t.penStepHw(data.hwMinutes)}</span>
        </li>
        <li className="flex gap-3 rounded-2xl bg-white px-4 py-3 text-muted shadow-[0_2px_0_var(--color-line)]">
          <b className="font-display">2</b>
          <span>{t.penStepTest(data.total, data.testMinutes)}</span>
        </li>
      </ol>

      <h1 className="mt-7 font-display text-[24px] font-bold leading-tight">{hw.title}</h1>
      {hw.description && (
        <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-white px-4 py-3 text-[17px] leading-relaxed shadow-[0_2px_0_var(--color-line)]">
          {hw.description}
        </p>
      )}
      <SubmitForm homework={hw} onSaved={onSaved} err={err} />
    </>
  );
}

function ReadyStage({ data, onStart }: { data: MyPenalty; onStart: () => Promise<void> }) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <PenaltyHeader label="" remaining={null} />
      <HwResult data={data} />
      <div className="panel mt-4 p-5">
        <p className="text-[17px] leading-relaxed">{t.penTestReady(data.total, data.testMinutes)}</p>
        <p className="mt-2 text-[15px] text-muted">{t.penStepTest(data.total, data.testMinutes)}</p>
        <p className="mt-2 text-[15px] font-semibold text-red-edge">
          {t.penStartBy(clock(data.endsAt - data.testMinutes * 60_000))}
        </p>
        <button
          className="btn btn-primary mt-4 w-full text-lg"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onStart();
            setBusy(false);
          }}
        >
          {busy ? <Spinner /> : null}
          {t.penStart}
        </button>
      </div>
    </>
  );
}

function HwResult({ data }: { data: MyPenalty }) {
  const { t } = useLang();
  return data.hwDoneAt !== null ? (
    <p className="mt-4 flex items-center gap-2 rounded-2xl bg-green-soft px-4 py-3 font-semibold text-green-edge">
      <CheckIcon className="size-5 flex-none" /> {t.penHwDone}
    </p>
  ) : (
    <p className="mt-4 rounded-2xl bg-red-soft px-4 py-3 font-semibold text-red-edge">{t.penHwMissed}</p>
  );
}

function TestStage({
  data,
  now,
  act,
  onAnswer,
}: {
  data: MyPenalty;
  now: number;
  act: (body: Record<string, unknown>) => Promise<void>;
  onAnswer: (n: number, option: number) => void;
}) {
  const { t, lang } = useLang();
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirmRef = useRef<HTMLDivElement>(null);
  const questions = data.questions ?? [];
  const question = questions[Math.min(index, questions.length - 1)];
  const answered = Object.keys(data.answers).length;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [index]);
  useEffect(() => {
    if (confirming) confirmRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [confirming]);

  if (!question) return null;
  const shown = localize(question, lang);
  const chosen = data.answers[question.n];


  return (
    <>
      <PenaltyHeader label={t.penTestLeft} remaining={Math.max(0, (data.testEndsAt ?? now) - now)} />
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-cobalt transition-all" style={{ width: `${(answered / questions.length) * 100}%` }} />
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-[15px] font-semibold text-muted">{t.questionOf(index + 1, questions.length)}</p>
        <LangSwitch />
      </div>
      <h1 lang={shown.htmlLang} className="mt-2 text-[22px] font-semibold leading-snug">
        {shown.text}
      </h1>
      {lang === "tj" && !shown.translated && <p className="mt-1 text-sm text-muted">{t.noTranslation}</p>}
      <QuestionImage id={question.image} className="mt-4" />

      <div className="mt-5 space-y-3">
        {shown.options.map((option, optionIndex) => (
          <button
            key={`${question.n}-${optionIndex}`}
            className="option"
            aria-pressed={chosen === optionIndex}
            onClick={() => onAnswer(question.n, optionIndex)}
          >
            <span className="option-letter">{LETTERS[optionIndex]}</span>
            <span lang={shown.htmlLang} className="text-[17px] leading-snug">
              {option}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button className="btn btn-soft" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          {t.back}
        </button>
        {index < questions.length - 1 ? (
          <button className="btn btn-primary" onClick={() => setIndex(index + 1)}>
            {t.next}
          </button>
        ) : (
          <button className="btn btn-green" onClick={() => setConfirming(true)}>
            {t.finish}
          </button>
        )}
      </div>

      <nav className="mt-6 flex gap-1.5" aria-label={t.allQuestions}>
        {questions.map((q, position) => {
          const done = data.answers[q.n] !== undefined;
          return (
            <button
              key={q.n}
              onClick={() => setIndex(position)}
              aria-current={position === index ? "step" : undefined}
              aria-label={t.questionAria(position + 1, done)}
              className={`h-9 flex-1 rounded-lg font-display text-[13px] font-bold transition ${
                done ? "bg-cobalt text-white shadow-[0_3px_0_var(--color-cobalt-edge)]" : "bg-white text-muted shadow-[0_3px_0_var(--color-line)]"
              } ${position === index ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : ""}`}
            >
              {position + 1}
            </button>
          );
        })}
      </nav>

      {confirming && (
        <div ref={confirmRef} className="panel mt-6 p-4">
          <p className="text-[17px] font-semibold">
            {answered < questions.length ? t.confirmPartial(answered, questions.length) : t.penConfirm}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button className="btn btn-soft" onClick={() => setConfirming(false)}>
              {t.return}
            </button>
            <button
              className="btn btn-green"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await act({ action: "finish" });
                setBusy(false);
              }}
            >
              {busy ? <Spinner /> : null}
              {t.finish}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function DoneStage({ data }: { data: MyPenalty }) {
  const { t } = useLang();
  const test = data.testPoints ?? 0;
  const total = data.hwPoints + test;
  return (
    <>
      <PenaltyHeader label="" remaining={null} />
      <div className="panel mt-4 p-5">
        <h1 className="font-display text-[24px] font-bold">{t.penResult}</h1>
        <dl className="mt-4 divide-y divide-line text-[17px]">
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt>{t.penHwPart}</dt>
            <dd className={`font-bold ${data.hwPoints ? "text-green-edge" : "text-red"}`}>{t.penPoints(data.hwPoints)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt>{t.penTestPart(data.correct ?? 0, data.total)}</dt>
            <dd className={`font-bold ${test ? "text-green-edge" : "text-red"}`}>{t.penPoints(test)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-3">
            <dt className="font-display text-xl font-bold">{t.penTotal}</dt>
            <dd className="font-display text-2xl font-bold">
              {total} <span className="text-lg text-muted">/ 4</span>
            </dd>
          </div>
        </dl>
        <Link href="/homework" className="btn btn-soft mt-4 w-full">
          {t.penBack}
        </Link>
      </div>
    </>
  );
}
