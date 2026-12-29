"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { CheckIcon, ClockIcon } from "@/components/icons";
import { useMe } from "@/components/student-shell";
import { ErrorText, PageLoader } from "@/components/ui";
import { api } from "@/lib/client";
import { formatDue, useNow } from "@/lib/homework-view";
import { RU_TEXT, useLang } from "@/lib/i18n";
import type { MyHomework } from "@/lib/types";

import { PenaltyView } from "./penalty-view";
import { SubmitForm } from "./submit-form";

const DAY = 86400_000;

// Вкладка «Домашка»: задания группы ученика (?id= — одно задание и форма сдачи)
export function HomeworkPage() {
  const { t } = useLang();
  const me = useMe();
  const params = useSearchParams();
  const id = Number(params.get("id")) || null;
  const penalty = Number(params.get("penalty")) || null;

  if (!me) return <PageLoader />;
  if (me.role === "guest") return <Note>{t.guestNoHomework}</Note>;
  if (me.role !== "student") {
    return (
      <Note>
        <p>{t.hwTeacherNote}</p>
        <a href="/admin/homework" className="mt-2 inline-block text-cobalt">
          {t.hwTeacherLink} →
        </a>
      </Note>
    );
  }
  if (penalty !== null) return <PenaltyView key={penalty} id={penalty} />;
  return <StudentHomework id={id} />;
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-2xl bg-sun-soft px-4 py-3 text-[15px] font-semibold text-[#7a4f00]">{children}</div>
  );
}

function StudentHomework({ id }: { id: number | null }) {
  const { err } = useLang();
  const [list, setList] = useState<MyHomework[] | null>(null);
  const [inGroup, setInGroup] = useState(true);
  const [penaltyId, setPenaltyId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api<{ homeworks: MyHomework[]; inGroup: boolean; penaltyId: number | null }>("/api/homework");
      setList(data.homeworks);
      setInGroup(data.inGroup);
      setPenaltyId(data.penaltyId);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : RU_TEXT.error);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- первая загрузка
    load();
  }, [load]);

  if (error && !list) {
    return (
      <div className="mt-6">
        <ErrorText>{err(error)}</ErrorText>
      </div>
    );
  }
  if (!list) return <PageLoader />;
  if (id !== null) {
    const homework = list.find((hw) => hw.id === id);
    return <HomeworkView key={id} homework={homework ?? null} onSaved={load} />;
  }
  return (
    <>
      {penaltyId !== null && <PenaltyCall id={penaltyId} />}
      <HomeworkList list={list} inGroup={inGroup} />
    </>
  );
}

// Незаконченная отработка — большой красный вызов над списком
export function PenaltyCall({ id }: { id: number }) {
  const { t } = useLang();
  return (
    <Link
      href={`/homework?penalty=${id}`}
      className="mt-6 block rounded-2xl bg-red p-4 text-white transition active:scale-[0.99]"
    >
      <span className="block font-display text-xl font-bold">{t.penTitle}</span>
      <span className="mt-1 block text-[16px] leading-snug">{t.penBanner}</span>
      <span className="mt-3 inline-block rounded-xl bg-white px-4 py-2 font-bold text-red">{t.penOpen} →</span>
    </Link>
  );
}

// ———— Список ————

function HomeworkList({ list, inGroup }: { list: MyHomework[]; inGroup: boolean }) {
  const { t } = useLang();
  // Несданные — по сроку (ближайший сверху), сданные — новые сверху
  const todo = list.filter((hw) => !hw.submission).sort((a, b) => a.dueAt - b.dueAt);
  const done = list.filter((hw) => hw.submission);

  return (
    <section className="mt-6">
      <h1 className="font-display text-[28px] font-bold leading-tight">{t.hwTitle}</h1>
      <p className="mt-2 text-lg leading-relaxed text-muted">{t.hwLead}</p>

      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-white px-4 py-6 text-center text-muted">
          {inGroup ? t.hwEmpty : t.hwNoGroup}
        </p>
      ) : (
        <>
          {todo.length > 0 && (
            <>
              <h2 className="mt-7 text-[15px] font-bold uppercase tracking-wide text-muted">{t.hwToDo}</h2>
              <ul className="mt-3 space-y-3">
                {todo.map((hw) => (
                  <HomeworkCard key={hw.id} hw={hw} />
                ))}
              </ul>
            </>
          )}
          {done.length > 0 && (
            <>
              <h2 className="mt-8 text-[15px] font-bold uppercase tracking-wide text-muted">{t.hwDone}</h2>
              <ul className="mt-3 space-y-3">
                {done.map((hw) => (
                  <HomeworkCard key={hw.id} hw={hw} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}

function HomeworkCard({ hw }: { hw: MyHomework }) {
  const { t } = useLang();
  const now = useNow();
  const overdue = !hw.submission && hw.dueAt < now;
  const soon = !hw.submission && !overdue && hw.dueAt - now < DAY;

  return (
    <li>
      <Link
        href={`/homework?id=${hw.id}`}
        className={`block rounded-2xl border bg-white p-4 shadow-card transition hover:border-key-edge active:scale-[0.99] ${
          overdue ? "border-red/40" : "border-line"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="font-display text-lg font-bold leading-snug">{hw.title}</span>
          <Status hw={hw} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[15px]">
          <span
            className={`flex items-center gap-1.5 font-semibold ${
              overdue ? "text-red" : soon ? "text-[#7a4f00]" : "text-muted"
            }`}
          >
            <ClockIcon className="size-4 flex-none" />
            {hw.dueAt < now ? t.hwDueWas(formatDue(hw.dueAt, t.hwMonths)) : t.hwDue(formatDue(hw.dueAt, t.hwMonths))}
            {soon && <span className="rounded-md bg-sun-soft px-1.5 text-[13px]">{t.hwSoon}</span>}
          </span>
          <NeedChips hw={hw} />
        </div>
      </Link>
    </li>
  );
}

function Status({ hw }: { hw: MyHomework }) {
  const { t } = useLang();
  const now = useNow();
  const base = "flex flex-none items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-bold";
  if (hw.submission?.late) return <span className={`${base} bg-sun-soft text-[#7a4f00]`}>{t.hwStatusLate}</span>;
  if (hw.submission) {
    return (
      <span className={`${base} bg-green-soft text-green-edge`}>
        <CheckIcon className="size-3.5" />
        {t.hwStatusDone}
      </span>
    );
  }
  if (hw.dueAt < now) return <span className={`${base} bg-red-soft text-red-edge`}>{t.hwStatusOverdue}</span>;
  return <span className={`${base} bg-cobalt-soft text-cobalt`}>{t.hwStatusOpen}</span>;
}

function NeedChips({ hw }: { hw: MyHomework }) {
  const { t } = useLang();
  const chips = [
    hw.practice.length > 0 && t.hwChipTasks(hw.progress.solved.length, hw.practice.length),
    hw.typingWpm !== null && t.hwChipTyping(hw.typingWpm),
    hw.codeTasks.length > 0 && `Код × ${hw.codeTasks.length}`,
    hw.needs.zip && "ZIP",
    hw.needs.github && "GitHub",
    hw.needs.site && "Сайт",
  ].filter(Boolean);
  return (
    <span className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <span key={String(chip)} className="rounded-md bg-paper px-2 py-0.5 text-[13px] font-bold text-muted">
          {chip}
        </span>
      ))}
    </span>
  );
}

// ———— Одно задание и форма сдачи ————

function HomeworkView({ homework, onSaved }: { homework: MyHomework | null; onSaved: () => Promise<void> }) {
  const { t, err } = useLang();
  const now = useNow();
  const back = (
    <Link href="/homework" className="text-[15px] font-semibold text-cobalt">
      ← {t.hwBack}
    </Link>
  );
  if (!homework) {
    return (
      <section className="mt-6">
        {back}
        <p className="mt-4 text-muted">{t.hwNotFound}</p>
      </section>
    );
  }
  return (
    <section className="mt-6">
      {back}
      <h1 className="mt-3 font-display text-[26px] font-bold leading-tight">{homework.title}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Status hw={homework} />
        <span className="flex items-center gap-1.5 text-[15px] font-semibold text-muted">
          <ClockIcon className="size-4" />
          {homework.dueAt < now
            ? t.hwDueWas(formatDue(homework.dueAt, t.hwMonths))
            : t.hwDue(formatDue(homework.dueAt, t.hwMonths))}
        </span>
      </div>
      {homework.description && (
        <p className="mt-4 whitespace-pre-wrap rounded-2xl bg-white px-4 py-3 text-[17px] leading-relaxed shadow-soft">
          {homework.description}
        </p>
      )}
      <SubmitForm homework={homework} onSaved={onSaved} err={err} />
    </section>
  );
}
