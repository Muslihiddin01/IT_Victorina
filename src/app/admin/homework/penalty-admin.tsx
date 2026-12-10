"use client";

import { useEffect, useState } from "react";

import { CheckIcon, ClockIcon, TrashIcon } from "@/components/icons";
import { ErrorText, Spinner } from "@/components/ui";
import { api, formatTimer } from "@/lib/client";
import { useNow } from "@/lib/homework-view";
import { byMonth, monthTitle } from "@/lib/months";
import type { PenaltyAdmin, PenaltyStudent, Topic } from "@/lib/types";

const time = (ts: number) => new Date(ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

// Отработка: для тех, кто не сдал. 20 минут — сдать домашку (2 балла), потом тест из 5 вопросов (до 2 баллов).
export function PenaltySection({
  homeworkId,
  missing,
  penalties,
  onChange,
}: {
  homeworkId: number;
  missing: string[];
  penalties: PenaltyAdmin[];
  onChange: () => Promise<void>;
}) {
  const running = penalties.some((p) => p.active);

  // Пока отработка идёт — обновляем таблицу каждые 5 секунд
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => onChange().catch(() => {}), 5000);
    return () => clearInterval(timer);
  }, [running, onChange]);

  return (
    <section className="space-y-4" aria-label="Отработка">
      {!running && missing.length > 0 && <StartPenalty homeworkId={homeworkId} missing={missing} onStarted={onChange} />}
      {penalties.map((penalty) => (
        <PenaltyCard key={penalty.id} penalty={penalty} onChange={onChange} />
      ))}
    </section>
  );
}

function StartPenalty({
  homeworkId,
  missing,
  onStarted,
}: {
  homeworkId: number;
  missing: string[];
  onStarted: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [chosen, setChosen] = useState<number[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function show() {
    setOpen(true);
    if (topics) return;
    try {
      const data = await api<{ topics: Topic[] }>("/api/admin/questions");
      const withQuestions = data.topics.filter((t) => t.questionCount > 0);
      setTopics(withQuestions);
      setChosen(withQuestions.map((t) => t.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    }
  }

  async function start() {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/homework/${homeworkId}/penalty`, { method: "POST", body: { topicIds: chosen ?? [] } });
      setOpen(false);
      await onStarted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button className="btn btn-danger w-full sm:w-auto" onClick={show}>
        Отработка для не сдавших ({missing.length})
      </button>
    );
  }

  return (
    <div className="panel space-y-4 p-5">
      <div>
        <h2 className="font-display text-xl font-bold">Отработка</h2>
        <p className="mt-1 leading-relaxed text-muted">
          {missing.join(", ")} — сразу увидят отработку у себя на сайте.
        </p>
      </div>
      <ol className="list-decimal space-y-1 pl-5 leading-relaxed">
        <li>
          <b>20 минут</b> — сдать это задание целиком (всё, что вы задали). Сдал — <b>2 балла</b>, не успел — 0.
        </li>
        <li>
          Потом <b>тест из 5 вопросов</b> на 5 минут: 5 верных — <b>2 балла</b>, 3–4 — 1, меньше — 0.
        </li>
      </ol>

      <fieldset>
        <legend className="label">Вопросы из тем</legend>
        {!topics ? (
          !error && <Spinner className="size-5 text-cobalt" />
        ) : topics.length === 0 ? (
          <p className="text-muted">Вопросов пока нет — добавьте их на странице «Вопросы».</p>
        ) : (
          <div className="space-y-3">
            {byMonth(topics).map((group) => (
              <div key={group.month ?? "none"}>
                <p className="pb-1.5 text-[13px] font-bold uppercase tracking-wide text-muted">{monthTitle(group.month)}</p>
                <div className="flex flex-wrap gap-2">
            {group.topics.map((topic) => {
              const on = chosen?.includes(topic.id) ?? false;
              return (
                <label
                  key={topic.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border-[1.5px] px-3 py-1.5 text-[15px] transition ${
                    on ? "border-cobalt bg-cobalt-soft font-semibold" : "border-line bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-cobalt"
                    checked={on}
                    onChange={() =>
                      setChosen((list) => (on ? (list ?? []).filter((id) => id !== topic.id) : [...(list ?? []), topic.id]))
                    }
                  />
                  {topic.title}
                </label>
              );
            })}
                </div>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <button className="btn btn-soft" onClick={() => setOpen(false)}>
          Отмена
        </button>
        <button className="btn btn-danger flex-1" disabled={busy || !topics?.length || !chosen?.length} onClick={start}>
          {busy ? <Spinner /> : null}
          Начать отработку
        </button>
      </div>
    </div>
  );
}

function PenaltyCard({ penalty, onChange }: { penalty: PenaltyAdmin; onChange: () => Promise<void> }) {
  const now = useNow(1000);
  const [confirm, setConfirm] = useState<"close" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hwLeft = penalty.hwEndsAt - now;

  async function act(method: "PATCH" | "DELETE") {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/penalty/${penalty.id}`, { method });
      setConfirm(null);
      await onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  const done = penalty.students.filter((s) => s.stage === "done").length;

  return (
    <div className={`rounded-2xl border-[1.5px] bg-white p-4 ${penalty.active ? "border-red/50" : "border-line"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-lg font-bold">
            Отработка · {new Date(penalty.startsAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })},{" "}
            {time(penalty.startsAt)}
          </p>
          <p className="text-sm text-muted">Темы: {penalty.topics.join(", ")}</p>
        </div>
        {penalty.active ? (
          <span className="flex items-center gap-1.5 rounded-full bg-red-soft px-3 py-1 text-[15px] font-semibold text-red-edge">
            <ClockIcon className="size-4" />
            {hwLeft > 0 ? `домашка: ${formatTimer(hwLeft)}` : `тест · закончили ${done} из ${penalty.students.length}`}
          </span>
        ) : (
          <span className="rounded-full bg-paper px-3 py-1 text-[15px] font-semibold text-muted">закончена</span>
        )}
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[15px]">
          <thead className="border-b border-line text-sm text-muted">
            <tr>
              <th className="py-2 pr-3 font-semibold">Ученик</th>
              <th className="py-2 pr-3 font-semibold">Домашка</th>
              <th className="py-2 pr-3 font-semibold">Тест</th>
              <th className="py-2 font-semibold">Баллы</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {penalty.students.map((student) => (
              <PenaltyRow key={student.userId} student={student} hwOver={hwLeft <= 0 || !penalty.active} />
            ))}
          </tbody>
        </table>
      </div>

      <ErrorText>{error}</ErrorText>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {confirm ? (
          <>
            <span className="text-[15px]">
              {confirm === "close"
                ? "Завершить сейчас? Кто не успел, получит то, что успел."
                : "Удалить отработку и её баллы? Сданная домашка останется."}
            </span>
            <button className="btn btn-soft btn-sm" onClick={() => setConfirm(null)}>
              Отмена
            </button>
            <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => act(confirm === "close" ? "PATCH" : "DELETE")}>
              {busy ? <Spinner /> : null}
              {confirm === "close" ? "Завершить" : "Удалить"}
            </button>
          </>
        ) : (
          <>
            {penalty.active && (
              <button className="btn btn-soft btn-sm" onClick={() => setConfirm("close")}>
                Завершить сейчас
              </button>
            )}
            <button className="btn btn-danger btn-sm" onClick={() => setConfirm("delete")}>
              <TrashIcon className="size-4" /> Удалить
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function PenaltyRow({ student, hwOver }: { student: PenaltyStudent; hwOver: boolean }) {
  const s = student;
  const total = s.stage === "done" && s.testPoints !== null ? s.hwPoints + s.testPoints : null;
  return (
    <tr>
      <td className="py-2.5 pr-3">
        <span className="font-semibold">{s.name}</span>
        <span className="block text-sm text-muted">{s.login}</span>
      </td>
      <td className="py-2.5 pr-3">
        {s.hwDoneAt !== null ? (
          <span className="flex items-center gap-1.5 font-semibold text-green-edge">
            <CheckIcon className="size-4" /> {time(s.hwDoneAt)} · 2 б.
          </span>
        ) : hwOver ? (
          <span className="font-semibold text-red">не сдал · 0</span>
        ) : (
          <span className="text-muted">сдаёт…</span>
        )}
      </td>
      <td className="py-2.5 pr-3">
        {s.stage === "done" && s.correct !== null ? (
          <span className="font-semibold">
            {s.correct} из {s.total} · {s.testPoints} б.
          </span>
        ) : s.stage === "test" ? (
          <span className="text-cobalt">
            решает: {s.answered} из {s.total}
          </span>
        ) : (
          <span className="text-muted">ещё не начал</span>
        )}
      </td>
      <td className="py-2.5">
        {total !== null ? (
          <span className={`font-display text-lg font-bold ${total >= 3 ? "text-green-edge" : total === 0 ? "text-red" : ""}`}>
            {total} / 4
          </span>
        ) : (
          <span className="text-muted">—</span>
        )}
      </td>
    </tr>
  );
}
