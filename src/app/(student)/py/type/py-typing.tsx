"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { PracticeContext } from "@/components/code-practice/context";
import { HomeworkBar, useHomeworkTrip } from "@/components/homework-trip";
import { CheckIcon } from "@/components/icons";
import { useMe } from "@/components/student-shell";
import { ErrorText, PageLoader } from "@/components/ui";
import { api } from "@/lib/client";
import { RU_TEXT, useLang } from "@/lib/i18n";
import { pick } from "@/lib/js/define";
import { PY_PRACTICE } from "@/lib/py/practice";
import { bestMark, findTypingText, PY_TYPING, readMark, TYPING_PASS, type TypingMark } from "@/lib/py/typing";
import type { JsSolved } from "@/lib/types";

import { TypingRound } from "./typing-round";

const ORDER = PY_TYPING.flatMap((topic) => topic.tasks.map((task) => task.id));

export function PyTyping() {
  const id = useSearchParams().get("text") ?? "";
  const me = useMe();
  const { t, err } = useLang();
  const [marks, setMarks] = useState<Map<string, TypingMark> | null>(null); // текст → лучшая попытка
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);

  useEffect(() => {
    PY_PRACTICE.warmUp(); // пока ученик печатает, Python успеет загрузиться
    api<{ solved: JsSolved[] }>("/api/js")
      .then(({ solved }) => {
        const found = solved.flatMap(({ taskId, code }) => {
          const mark = findTypingText(taskId) && readMark(code);
          return mark ? [[taskId, mark] as const] : [];
        });
        setMarks(new Map(found));
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : RU_TEXT.error);
        setMarks(new Map());
      });
  }, []);

  const go = useCallback((next?: string) => {
    const query = new URLSearchParams(next ? { text: next } : {});
    const hw = new URLSearchParams(window.location.search).get("hw"); // пришёл из домашки — не теряем её
    if (hw) query.set("hw", hw);
    window.history.pushState(null, "", `/py/type${query.size ? `?${query}` : ""}`);
    window.scrollTo({ top: 0 });
  }, []);
  const onMark = useCallback((textId: string, mark: TypingMark) => {
    setMarks((current) => new Map(current).set(textId, bestMark(current?.get(textId) ?? null, mark)));
  }, []);

  const trip = useHomeworkTrip((textId) => marks?.has(textId) ?? false, id);

  if (!me || !marks) return <PageLoader />;
  const found = findTypingText(id);

  return (
    <PracticeContext value={PY_PRACTICE}>
      {me.role === "admin" && (
        <p className="mt-4 rounded-2xl bg-sun-soft px-4 py-3 text-[15px] font-semibold text-[#7a4f00]">{t.ptTeacherNote}</p>
      )}
      {trip && <HomeworkBar trip={trip} />}
      {error && (
        <div className="mt-4">
          <ErrorText>{err(error)}</ErrorText>
        </div>
      )}
      {found ? (
        <TypingRound
          key={`${id}-${round}`}
          topic={found.topic}
          text={found.task}
          student={me.role === "student"}
          trip={trip}
          onMark={onMark}
          onBack={() => go()}
          onAgain={() => setRound(round + 1)}
          onNext={ORDER.indexOf(id) < ORDER.length - 1 ? () => go(ORDER[ORDER.indexOf(id) + 1]) : null}
        />
      ) : (
        <TextList marks={marks} onOpen={go} />
      )}
    </PracticeContext>
  );
}

function TextList({ marks, onOpen }: { marks: Map<string, TypingMark>; onOpen: (id: string) => void }) {
  const { lang, t } = useLang();
  return (
    <section className="mt-6">
      <Link href="/practice" className="text-[15px] font-semibold text-cobalt">
        ← {t.navPractice}
      </Link>
      <h1 className="mt-3 font-display text-[28px] font-bold leading-tight">{t.ptTitle}</h1>
      <p className="mt-2 text-lg leading-relaxed text-muted">{t.ptLead(TYPING_PASS)}</p>
      <p className="mt-3 text-[15px] font-semibold">{t.ptProgress(marks.size, ORDER.length)}</p>

      {PY_TYPING.map((topic, i) => (
        <section key={topic.id} className="mt-7">
          <h2 className="font-display text-lg font-bold">
            {i + 1}. {pick(topic.title, lang)}
          </h2>
          <ol className="mt-2 space-y-2">
            {topic.tasks.map((text, k) => {
              const mark = marks.get(text.id);
              return (
                <li key={text.id}>
                  <button
                    className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-left shadow-card transition hover:border-key-edge active:scale-[0.99]"
                    onClick={() => onOpen(text.id)}
                  >
                    <span
                      className={`grid size-8 flex-none place-items-center rounded-lg font-display text-sm font-bold ${
                        mark ? "bg-green text-white" : "bg-cobalt-soft text-cobalt"
                      }`}
                      aria-hidden
                    >
                      {mark ? <CheckIcon className="size-5" /> : k + 1}
                    </span>
                    <span className="min-w-0 flex-1 font-semibold leading-snug">{pick(text.title, lang)}</span>
                    <span className="flex-none text-right text-sm tabular-nums text-muted">
                      {mark ? `${mark.accuracy}% · ${t.ptSpeed(mark.speed)}` : t.ptLines(text.code.split("\n").length)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </section>
  );
}
