"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { CheckIcon } from "@/components/icons";
import { useMe } from "@/components/student-shell";
import { api } from "@/lib/client";
import { withHomework } from "@/lib/homework-view";
import { useLang } from "@/lib/i18n";
import type { MyHomework } from "@/lib/types";

// Ученик пришёл в тренировку из домашки (?hw=12): сверху — сколько сделано и дорога назад,
// после верного ответа — сразу следующая задача домашки, а не следующая по теме.
export type Trip = {
  hw: MyHomework;
  back: string;
  done: number;
  total: number;
  next: { href: string; typing: boolean } | null; // null — всё сделано
};

// has — решена ли задача только что, на этой странице; current — какая открыта; wpm — лучшая скорость сейчас
export function useHomeworkTrip(has: (id: string) => boolean, current?: string, wpm = 0): Trip | null {
  const me = useMe();
  const id = Number(useSearchParams().get("hw")) || null;
  const [data, setData] = useState<{ hw: MyHomework; back: string } | null>(null);
  const student = me?.role === "student";

  useEffect(() => {
    if (!student || id === null) return;
    api<{ homeworks: MyHomework[]; penaltyId: number | null; penaltyHomeworkId: number | null }>("/api/homework")
      .then(({ homeworks, penaltyId, penaltyHomeworkId }) => {
        const hw = homeworks.find((item) => item.id === id);
        // Эту домашку он сейчас отрабатывает — возвращаем в отработку, там идёт время
        const back = penaltyHomeworkId === id ? `/homework?penalty=${penaltyId}` : `/homework?id=${id}`;
        setData(hw ? { hw, back } : null);
      })
      .catch(() => {}); // без полоски можно и обойтись: задача решается как обычно
  }, [student, id]);

  if (!data || data.hw.id !== id) return null;
  const { hw, back } = data;
  const solved = new Set(hw.progress.solved);
  const isDone = (taskId: string) => solved.has(taskId) || has(taskId);
  const at = hw.practice.findIndex((ref) => ref.id === current);
  // Сначала задачи после этой, потом пропущенные раньше
  const task = [...hw.practice.slice(at + 1), ...hw.practice.slice(0, at + 1)].find((ref) => !isDone(ref.id));
  const typed = hw.typingWpm === null || Math.max(hw.progress.typingBest ?? 0, wpm) >= hw.typingWpm;
  return {
    hw,
    back,
    done: hw.practice.filter((ref) => isDone(ref.id)).length + (hw.typingWpm !== null && typed ? 1 : 0),
    total: hw.practice.length + (hw.typingWpm !== null ? 1 : 0),
    next: task
      ? { href: withHomework(task.href, hw.id), typing: false }
      : typed
        ? null
        : { href: withHomework("/typing", hw.id), typing: true },
  };
}

export function HomeworkBar({ trip }: { trip: Trip }) {
  const { t } = useLang();
  return (
    <Link
      href={trip.back}
      className="mt-4 block rounded-2xl bg-cobalt-soft px-4 py-3 transition hover:brightness-[0.98]"
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate font-semibold text-cobalt">← {trip.hw.title}</span>
        <span className="flex-none text-sm font-semibold tabular-nums text-cobalt-edge">
          {t.hwProgress(trip.done, trip.total)}
        </span>
      </span>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white">
        <span
          className={`block h-full rounded-full ${trip.next ? "bg-cobalt" : "bg-green"}`}
          style={{ width: `${(trip.done / Math.max(trip.total, 1)) * 100}%` }}
        />
      </span>
    </Link>
  );
}

// Кнопка после решённой задачи. Пока решение сохраняется, уходить рано — домашка ещё не знает о нём.
export function TripNext({ trip, busy, className }: { trip: Trip; busy: boolean; className: string }) {
  const { t } = useLang();
  const label = trip.next ? (trip.next.typing ? t.hwNextTyping : t.hwNextTask) : t.hwAllSolved;
  if (busy) {
    return (
      <button className={className} disabled>
        {label} →
      </button>
    );
  }
  return (
    <Link href={trip.next?.href ?? trip.back} className={className}>
      {!trip.next && <CheckIcon className="size-5" />}
      {label} →
    </Link>
  );
}
