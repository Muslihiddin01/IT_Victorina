"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";

import { CodeView } from "@/components/code-editor";
import { GroupTabs, loadGroup } from "@/components/group-tabs";
import { CheckIcon, ClockIcon, DownloadIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { ErrorText, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { byTopic, formatDue, formatSize, shortUrl, toLocalInput, useNow } from "@/lib/homework-view";
import { PenaltySection } from "./penalty-admin";
import { PracticePicker, suggestTitle } from "./practice-picker";
import type {
  CodeTask,
  Group,
  Homework,
  HomeworkDetail,
  HomeworkListItem,
  HomeworkNeeds,
  HomeworkStudent,
  PracticeSection,
} from "@/lib/types";

// Что сдавать — по порядку обучения: сначала ZIP, потом GitHub, потом ссылка на готовый сайт
const NEEDS: { key: keyof HomeworkNeeds; label: string; hint: string }[] = [
  { key: "zip", label: "ZIP-архив проекта", hint: "папка проекта, сжатая в .zip (до 4 МБ)" },
  { key: "github", label: "Ссылка на GitHub", hint: "открытый репозиторий: github.com/логин/проект" },
  { key: "site", label: "Ссылка на сайт", hint: "проект.vercel.app или проект.netlify.app" },
];
const NEED_SHORT: Record<keyof HomeworkNeeds, string> = { zip: "ZIP", github: "GitHub", site: "Сайт" };
export const LANG_NAME: Record<CodeTask["lang"], string> = { js: "JavaScript", python: "Python" };
const MAX_CODE_TASKS = 10;

// Последний выбор «что сдавать» — следующее задание обычно такое же
const NEEDS_KEY = "quiz:hw-needs";
function loadNeeds(): HomeworkNeeds {
  try {
    const saved = JSON.parse(localStorage.getItem(NEEDS_KEY) ?? "null");
    if (saved && typeof saved === "object") return { zip: !!saved.zip, github: !!saved.github, site: !!saved.site };
  } catch {}
  return { zip: true, github: false, site: false };
}

// Срок по умолчанию — через 2 дня в 20:00
function defaultDue() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  d.setHours(20, 0, 0, 0);
  return d.getTime();
}

export function HomeworkAdmin() {
  const id = useSearchParams().get("id");
  return id ? <DetailScreen key={id} id={id} /> : <ListScreen />;
}

// ———— Список заданий группы и «Задать новое» ————

function ListScreen() {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [groupId, setGroupId] = useState<number | null>(null);
  const [homeworks, setHomeworks] = useState<HomeworkListItem[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (group: number | null | undefined) => {
    try {
      const data = await api<{ groups: Group[]; groupId: number | null; homeworks: HomeworkListItem[] }>(
        `/api/admin/homework${group ? `?group=${group}` : ""}`,
      );
      setGroups(data.groups);
      setGroupId(data.groupId);
      setHomeworks(data.homeworks);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- первая загрузка: последняя открытая группа
    load(loadGroup());
  }, [load]);

  const group = groups?.find((g) => g.id === groupId) ?? null;

  if (groups && groups.length === 0) {
    return (
      <p className="panel p-6 text-muted">
        Сначала создайте группу и добавьте в неё учеников на странице{" "}
        <Link href="/admin/students" className="font-semibold text-cobalt">
          «Ученики»
        </Link>
        : домашнее задание задаётся группе.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[420px_1fr]">
      <div>
        {group ? (
          <section className="panel p-5">
            <h1 className="font-display text-xl font-bold">Задать домашнее задание</h1>
            <p className="text-sm text-muted">группе «{group.name}»</p>
            <HomeworkForm
              key={group.id}
              submitLabel="Задать группе"
              onSubmit={async (body) => {
                await api("/api/admin/homework", { method: "POST", body: { ...body, groupId: group.id } });
                await load(group.id);
              }}
            />
          </section>
        ) : (
          <Spinner className="size-6 text-cobalt" />
        )}
      </div>

      <section className="min-w-0">
        {groups && (
          <GroupTabs
            groups={groups}
            value={groupId}
            onChange={(id) => {
              setHomeworks(null);
              load(id);
            }}
          />
        )}
        <h2 className="mt-6 font-display text-xl font-bold">
          Домашние задания{group ? <span className="text-muted"> · {group.name}</span> : null}
        </h2>
        <ErrorText>{error}</ErrorText>
        {!homeworks ? (
          <Spinner className="mt-6 size-6 text-cobalt" />
        ) : homeworks.length === 0 ? (
          <p className="mt-4 text-muted">Этой группе ещё ничего не задано. Задайте первое задание слева.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {homeworks.map((hw) => (
              <HomeworkCard key={hw.id} hw={hw} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function HomeworkCard({ hw }: { hw: HomeworkListItem }) {
  const open = hw.dueAt > useNow();
  const missing = Math.max(0, hw.total - hw.submitted);
  const share = hw.total > 0 ? Math.min(100, Math.round((hw.submitted / hw.total) * 100)) : 0;
  return (
    <li>
      <Link
        href={`/admin/homework?id=${hw.id}`}
        className="block rounded-2xl border border-line bg-white p-4 transition hover:border-key-edge"
      >
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <p className="font-display text-lg font-bold leading-snug">{hw.title}</p>
          <span
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-semibold ${
              open ? "bg-cobalt-soft text-cobalt" : "bg-paper text-muted"
            }`}
          >
            <ClockIcon className="size-4" />
            {open ? "до" : "срок был"} {formatDue(hw.dueAt)}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <NeedChips hw={hw} />
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper">
          <div className="h-full rounded-full bg-green" style={{ width: `${share}%` }} />
        </div>
        <p className="mt-2 text-[15px] text-muted">
          Сдали <b className="text-ink">{hw.submitted}</b> из {hw.total}
          {hw.late > 0 && <> · с опозданием {hw.late}</>}
          {missing > 0 && !open && <span className="font-semibold text-red"> · не сдали {missing}</span>}
        </p>
      </Link>
    </li>
  );
}

function NeedChips({ hw }: { hw: Homework }) {
  const { needs, codeTasks, practice, typingWpm } = hw;
  const langs = [...new Set(codeTasks.map((task) => LANG_NAME[task.lang]))].join(", ");
  return (
    <>
      {practice.length > 0 && (
        <span className="rounded-md bg-cobalt-soft px-2 py-0.5 text-[13px] font-bold text-cobalt">
          Тренировка: {practice.length}
        </span>
      )}
      {typingWpm !== null && (
        <span className="rounded-md bg-cobalt-soft px-2 py-0.5 text-[13px] font-bold text-cobalt">
          Печатание: {typingWpm} сл/мин
        </span>
      )}
      {NEEDS.filter((need) => needs[need.key]).map((need) => (
        <span key={need.key} className="rounded-md bg-paper px-2 py-0.5 text-[13px] font-bold text-muted">
          {NEED_SHORT[need.key]}
        </span>
      ))}
      {codeTasks.length > 0 && (
        <span className="rounded-md bg-paper px-2 py-0.5 text-[13px] font-bold text-muted">
          Код: {codeTasks.length} · {langs}
        </span>
      )}
    </>
  );
}

// ———— Форма: новое задание или правка ————

type HomeworkBody = {
  title: string;
  description: string;
  needs: HomeworkNeeds;
  codeTasks: CodeTask[];
  practice: string[];
  typingWpm: number | null;
  dueAt: number;
};
const NO_NEEDS: HomeworkNeeds = { zip: false, github: false, site: false };

function HomeworkForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Homework;
  submitLabel: string;
  onSubmit: (body: HomeworkBody) => Promise<void>;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [needs, setNeeds] = useState<HomeworkNeeds>(() => initial?.needs ?? loadNeeds());
  const [codeTasks, setCodeTasks] = useState<CodeTask[]>(() => initial?.codeTasks ?? []);
  const [chosen, setChosen] = useState(() => new Set(initial?.practice.map((ref) => ref.id)));
  const [typing, setTyping] = useState(initial ? initial.typingWpm !== null : false);
  const [wpm, setWpm] = useState(initial?.typingWpm ? String(initial.typingWpm) : "");
  const [catalog, setCatalog] = useState<PracticeSection[] | null>(null);
  // Трогал ли учитель «Прислать проект»: если нет, ZIP из прошлого задания не прицепится к задачам из тренировки
  const [needsTouched, setNeedsTouched] = useState(Boolean(initial));
  const [due, setDue] = useState(() => toLocalInput(initial?.dueAt ?? defaultDue()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ sections: PracticeSection[]; typingGoal: number }>("/api/admin/practice")
      .then((data) => {
        setCatalog(data.sections);
        setWpm((value) => value || String(data.typingGoal));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Ошибка"));
  }, []);

  const typingWpm = typing ? Number(wpm) : null;
  const suggested = suggestTitle(catalog ?? [], chosen, typingWpm);

  function fromPractice() {
    if (!needsTouched) setNeeds(NO_NEEDS);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit({
        title: title.trim() || suggested,
        description,
        needs,
        codeTasks,
        practice: [...chosen],
        typingWpm,
        dueAt: new Date(due).getTime(),
      });
      try {
        if (Object.values(needs).some(Boolean)) localStorage.setItem(NEEDS_KEY, JSON.stringify(needs));
      } catch {}
      if (!initial) {
        setTitle("");
        setDescription("");
        setCodeTasks([]);
        setChosen(new Set());
        setTyping(false);
        setNeeds(loadNeeds());
        setNeedsTouched(false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <div>
        <label className="label" htmlFor="hw-title">
          Что задано
        </label>
        <input
          id="hw-title"
          className="input"
          placeholder={suggested || "Например: Сайт-визитка на HTML и CSS"}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required={!suggested}
        />
      </div>
      <div>
        <label className="label" htmlFor="hw-text">
          Подробнее <span className="font-normal">(можно не писать)</span>
        </label>
        <textarea
          id="hw-text"
          className="input min-h-24 resize-y leading-relaxed"
          placeholder="Что должно быть в проекте, на что обратить внимание"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={4000}
        />
      </div>
      <fieldset>
        <legend className="label">
          Задачи из тренировки{chosen.size > 0 && <span className="text-cobalt"> · выбрано {chosen.size}</span>}
        </legend>
        <p className="-mt-1 mb-2 text-sm text-muted">
          Отметьте тему целиком или откройте её и выберите задачи. Сайт проверит их сам. Решённые раньше тоже
          засчитываются.
        </p>
        {catalog ? (
          <PracticePicker
            sections={catalog}
            chosen={chosen}
            onChange={(next) => {
              setChosen(next);
              fromPractice();
            }}
          />
        ) : (
          <Spinner className="size-5 text-cobalt" />
        )}
      </fieldset>
      <fieldset>
        <legend className="label">Печатание на скорость</legend>
        <div
          className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-3 py-2.5 transition ${
            typing ? "border-cobalt bg-cobalt-soft" : "border-line bg-white"
          }`}
        >
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="size-5 flex-none"
              checked={typing}
              onChange={(e) => {
                setTyping(e.target.checked);
                fromPractice();
              }}
            />
            <span className="min-w-0">
              <span className="block font-semibold leading-snug">Набрать скорость</span>
              <span className="block text-sm text-muted">засчитаются попытки после выдачи задания</span>
            </span>
          </label>
          {typing && (
            <span className="flex items-center gap-2 text-[15px]">
              <input
                type="number"
                className="input w-20 text-center"
                aria-label="Слов в минуту"
                min={5}
                max={200}
                step={1}
                value={wpm}
                onChange={(e) => setWpm(e.target.value)}
                required
              />
              сл/мин
            </span>
          )}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Прислать проект</legend>
        <div className="space-y-2">
          {NEEDS.map((need) => (
            <label
              key={need.key}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition ${
                needs[need.key] ? "border-cobalt bg-cobalt-soft" : "border-line bg-white hover:border-key-edge"
              }`}
            >
              <input
                type="checkbox"
                className="size-5 flex-none"
                checked={needs[need.key]}
                onChange={(e) => {
                  setNeeds({ ...needs, [need.key]: e.target.checked });
                  setNeedsTouched(true);
                }}
              />
              <span className="min-w-0">
                <span className="block font-semibold leading-snug">{need.label}</span>
                <span className="block text-sm text-muted">{need.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <CodeTasksField tasks={codeTasks} onChange={setCodeTasks} />
      <div>
        <label className="label" htmlFor="hw-due">
          Сдать до
        </label>
        <input
          id="hw-due"
          type="datetime-local"
          className="input"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          required
        />
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        {onCancel && (
          <button type="button" className="btn btn-soft" onClick={onCancel}>
            Отмена
          </button>
        )}
        <button className="btn btn-primary flex-1" disabled={busy || !(title.trim() || suggested)}>
          {busy ? <Spinner /> : null}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

// Задачи с кодом: условие и язык. Код ученика сайт не проверяет — его смотрит учитель.
function CodeTasksField({ tasks, onChange }: { tasks: CodeTask[]; onChange: (tasks: CodeTask[]) => void }) {
  const update = (i: number, patch: Partial<CodeTask>) =>
    onChange(tasks.map((task, j) => (j === i ? { ...task, ...patch } : task)));
  return (
    <fieldset>
      <legend className="label">Задачи с кодом</legend>
      <p className="-mt-1 mb-2 text-sm text-muted">
        Ученик пишет код прямо на сайте и отправляет. Сайт его не проверяет — правильность смотрите вы.
      </p>
      <div className="space-y-2">
        {tasks.map((task, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-line bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold">Задача {i + 1}</span>
              <div className="flex rounded-lg bg-paper p-0.5" role="radiogroup" aria-label={`Язык задачи ${i + 1}`}>
                {(["python", "js"] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    role="radio"
                    aria-checked={task.lang === lang}
                    className={`rounded-md px-2.5 py-1 text-sm font-semibold transition ${
                      task.lang === lang ? "bg-cobalt text-white" : "text-muted hover:text-ink"
                    }`}
                    onClick={() => update(i, { lang })}
                  >
                    {LANG_NAME[lang]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="ml-auto grid size-8 place-items-center rounded-lg text-muted hover:bg-red-soft hover:text-red"
                aria-label={`Убрать задачу ${i + 1}`}
                onClick={() => onChange(tasks.filter((_, j) => j !== i))}
              >
                <TrashIcon className="size-4" />
              </button>
            </div>
            <textarea
              className="input min-h-20 resize-y leading-relaxed"
              placeholder={
                task.lang === "python"
                  ? "Например: спроси имя через input() и выведи «Привет, имя!»"
                  : "Например: создай переменную age и выведи её через console.log"
              }
              aria-label={`Условие задачи ${i + 1}`}
              value={task.text}
              onChange={(e) => update(i, { text: e.target.value })}
              maxLength={2000}
            />
          </div>
        ))}
      </div>
      {tasks.length < MAX_CODE_TASKS && (
        <button
          type="button"
          className="btn btn-soft btn-sm mt-2"
          onClick={() => onChange([...tasks, { text: "", lang: tasks.at(-1)?.lang ?? "python" }])}
        >
          <PlusIcon className="size-4" /> Добавить задачу с кодом
        </button>
      )}
    </fieldset>
  );
}

// ———— Одно задание: кто сдал, что прислал ————

function DetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const [data, setData] = useState<HomeworkDetail | null>(null);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [busy, setBusy] = useState(false);
  const now = useNow();

  const load = useCallback(async () => {
    try {
      setData(await api<HomeworkDetail>(`/api/admin/homework/${id}`));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- первая загрузка
    load();
  }, [load]);

  const back = (
    <Link href="/admin/homework" className="text-[15px] font-semibold text-cobalt">
      ← Все задания
    </Link>
  );
  if (!data) {
    return (
      <div className="space-y-4">
        {back}
        {error ? <ErrorText>{error}</ErrorText> : <Spinner className="size-6 text-cobalt" />}
      </div>
    );
  }

  const { homework, students } = data;
  const open = homework.dueAt > now;
  const done = students.filter((s) => s.submission);
  const late = done.filter((s) => s.submission?.late);
  const missing = students.filter((s) => !s.submission);

  return (
    <div className="space-y-6">
      {back}

      {mode === "edit" ? (
        <section className="panel max-w-xl p-5">
          <h1 className="font-display text-xl font-bold">Изменить задание</h1>
          <p className="text-sm text-muted">Ученики сразу увидят новый текст и срок</p>
          <HomeworkForm
            initial={homework}
            submitLabel="Сохранить"
            onCancel={() => setMode("view")}
            onSubmit={async (body) => {
              await api(`/api/admin/homework/${homework.id}`, { method: "PATCH", body });
              await load();
              setMode("view");
            }}
          />
        </section>
      ) : (
        <section className="rounded-3xl bg-white p-6 shadow-card">
          <p className="text-[15px] font-semibold text-muted">Группа «{data.groupName}»</p>
          <h1 className="mt-1 font-display text-[26px] font-bold leading-tight">{homework.title}</h1>
          {homework.description && (
            <p className="mt-3 max-w-3xl whitespace-pre-wrap leading-relaxed">{homework.description}</p>
          )}
          {homework.practice.length > 0 && <PracticeList homework={homework} />}
          {homework.codeTasks.length > 0 && (
            <ol className="mt-3 max-w-3xl space-y-1.5">
              {homework.codeTasks.map((task, i) => (
                <li key={i} className="rounded-xl bg-paper px-3 py-2 leading-relaxed">
                  <span className="font-semibold">
                    Задача {i + 1} · {LANG_NAME[task.lang]}:
                  </span>{" "}
                  <span className="whitespace-pre-wrap">{task.text}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[15px] font-semibold ${
                open ? "bg-cobalt-soft text-cobalt" : "bg-paper text-muted"
              }`}
            >
              <ClockIcon className="size-4" />
              {open ? "Сдать до" : "Срок был"} {formatDue(homework.dueAt)}
            </span>
            <NeedChips hw={homework} />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {mode === "delete" ? (
              <>
                <span className="self-center text-[15px]">
                  Удалить задание и всё, что сдали ученики? Вернуть будет нельзя.
                </span>
                <button className="btn btn-soft btn-sm" onClick={() => setMode("view")}>
                  Отмена
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await api(`/api/admin/homework/${homework.id}`, { method: "DELETE" });
                      router.push("/admin/homework");
                    } catch (e) {
                      setError(e instanceof Error ? e.message : "Ошибка");
                      setBusy(false);
                    }
                  }}
                >
                  {busy ? <Spinner /> : <TrashIcon className="size-4" />} Удалить
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-soft btn-sm" onClick={() => setMode("edit")}>
                  Изменить или перенести срок
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => setMode("delete")}>
                  <TrashIcon className="size-4" /> Удалить
                </button>
              </>
            )}
          </div>
        </section>
      )}
      <ErrorText>{error}</ErrorText>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Сдали" value={`${done.length} из ${students.length}`} tone="good" />
        <Stat label="С опозданием" value={String(late.length)} tone={late.length ? "warn" : undefined} />
        <Stat label="Не сдали" value={String(missing.length)} tone={missing.length && !open ? "bad" : undefined} />
      </section>

      {missing.length > 0 && (
        <section
          className={`rounded-2xl px-4 py-3 ${open ? "bg-paper" : "bg-red-soft"}`}
          aria-label="Не сдали"
        >
          <p className={`text-[15px] font-semibold ${open ? "text-muted" : "text-red-edge"}`}>
            {open ? "Ещё не сдали:" : "Не сдали к сроку:"}
          </p>
          <p className="mt-1 leading-relaxed">{missing.map((s) => s.name).join(", ")}</p>
        </section>
      )}

      <PenaltySection
        homeworkId={homework.id}
        missing={missing.map((s) => s.name)}
        penalties={data.penalties}
        onChange={load}
      />

      {students.length === 0 ? (
        <p className="text-muted">В группе нет учеников.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead className="border-b border-line bg-paper text-sm text-muted">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Ученик</th>
                <th className="px-4 py-2.5 font-semibold">Сдал</th>
                {homework.practice.length > 0 && <th className="px-4 py-2.5 font-semibold">Задачи</th>}
                {homework.typingWpm !== null && <th className="px-4 py-2.5 font-semibold">Печатание</th>}
                {homework.needs.zip && <th className="px-4 py-2.5 font-semibold">ZIP</th>}
                {homework.needs.github && <th className="px-4 py-2.5 font-semibold">GitHub</th>}
                {homework.needs.site && <th className="px-4 py-2.5 font-semibold">Сайт</th>}
                {homework.codeTasks.length > 0 && <th className="px-4 py-2.5 font-semibold">Код</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {students.map((student) => (
                <StudentRow key={student.userId} homework={homework} student={student} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Какие задачи из тренировки заданы — по темам
function PracticeList({ homework }: { homework: Homework }) {
  return (
    <details className="mt-3 max-w-3xl rounded-xl bg-paper px-3 py-2">
      <summary className="cursor-pointer font-semibold">Задачи из тренировки: {homework.practice.length}</summary>
      {byTopic(homework.practice).map(([topic, refs]) => (
        <p key={topic} className="mt-1.5 text-[15px] leading-relaxed">
          <b>{topic}:</b> {refs.map((ref) => ref.title.ru).join(", ")}
        </p>
      ))}
    </details>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "warn" | "bad" }) {
  const color =
    tone === "good" ? "text-green-edge" : tone === "warn" ? "text-[#7a4f00]" : tone === "bad" ? "text-red" : "text-ink";
  return (
    <div className="rounded-2xl border border-line bg-white px-4 py-3">
      <p className="text-sm text-muted">{label}</p>
      <p className={`font-display text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function StudentRow({ homework, student }: { homework: Homework; student: HomeworkStudent }) {
  const s = student.submission;
  const [showCode, setShowCode] = useState(false);
  const [showTasks, setShowTasks] = useState(false);
  const { solved, typingBest } = student.progress;
  const typed = homework.typingWpm !== null && (typingBest ?? 0) >= homework.typingWpm;
  const columns = 4 + Number(homework.needs.zip) + Number(homework.needs.github) + Number(homework.needs.site) + 1;
  const link = (url: string | null) =>
    url ? (
      <a href={url} target="_blank" rel="noreferrer noopener" className="break-all font-semibold text-cobalt hover:underline">
        {shortUrl(url)}
      </a>
    ) : (
      <span className="text-muted">—</span>
    );

  return (
    <Fragment>
    <tr className={s ? "" : "bg-red-soft/40"}>
      <td className="px-4 py-3">
        <span className="font-semibold">{student.name}</span>
        <span className="block text-sm text-muted">{student.login}</span>
      </td>
      <td className="whitespace-nowrap px-4 py-3">
        {s ? (
          <span className={`flex items-center gap-1.5 font-semibold ${s.late ? "text-[#7a4f00]" : "text-green-edge"}`}>
            <CheckIcon className="size-4" />
            {formatDue(s.submittedAt)}
            {s.late && <span className="rounded-md bg-sun-soft px-1.5 text-[13px]">с опозданием</span>}
          </span>
        ) : (
          <span className="font-semibold text-red">Не сдал</span>
        )}
        {s && s.updatedAt - s.submittedAt > 60_000 && (
          <span className="block text-sm text-muted">исправил {formatDue(s.updatedAt)}</span>
        )}
      </td>
      {homework.practice.length > 0 && (
        <td className="whitespace-nowrap px-4 py-3">
          <button
            type="button"
            className={`font-semibold tabular-nums hover:underline ${
              solved.length === homework.practice.length ? "text-green-edge" : "text-cobalt"
            }`}
            aria-expanded={showTasks}
            onClick={() => setShowTasks(!showTasks)}
          >
            {solved.length} из {homework.practice.length}
          </button>
        </td>
      )}
      {homework.typingWpm !== null && (
        <td className={`whitespace-nowrap px-4 py-3 tabular-nums ${typed ? "font-semibold text-green-edge" : "text-muted"}`}>
          {typingBest === null ? "—" : `${typingBest} сл/мин`}
        </td>
      )}
      {homework.needs.zip && (
        <td className="px-4 py-3">
          {s?.zipName ? (
            <a
              href={`/api/admin/homework/${homework.id}/zip?user=${student.userId}`}
              className="inline-flex items-center gap-1.5 font-semibold text-cobalt hover:underline"
              download
            >
              <DownloadIcon className="size-4 flex-none" />
              <span className="max-w-48 truncate">{s.zipName}</span>
              <span className="font-normal text-muted">{formatSize(s.zipSize ?? 0)}</span>
            </a>
          ) : (
            <span className="text-muted">—</span>
          )}
        </td>
      )}
      {homework.needs.github && <td className="px-4 py-3">{link(s?.githubUrl ?? null)}</td>}
      {homework.needs.site && <td className="px-4 py-3">{link(s?.siteUrl ?? null)}</td>}
      {homework.codeTasks.length > 0 && (
        <td className="px-4 py-3">
          {s?.code ? (
            <button
              type="button"
              className="whitespace-nowrap font-semibold text-cobalt hover:underline"
              aria-expanded={showCode}
              onClick={() => setShowCode(!showCode)}
            >
              {showCode ? "Скрыть код" : "Посмотреть код"}
            </button>
          ) : (
            <span className="text-muted">—</span>
          )}
        </td>
      )}
    </tr>
    {showTasks && (
      <tr>
        <td colSpan={columns} className="bg-paper px-4 py-3">
          <ul className="flex flex-wrap gap-1.5">
            {homework.practice.map((ref) => {
              const ok = solved.includes(ref.id);
              return (
                <li
                  key={ref.id}
                  title={ref.topic.ru}
                  className={`rounded-lg px-2 py-1 text-sm font-semibold ${
                    ok ? "bg-green-soft text-green-edge" : "bg-white text-muted"
                  }`}
                >
                  {ok ? "✓ " : ""}
                  {ref.title.ru}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-sm text-muted">Зелёные — решены. Код решений — в журнале ученика.</p>
        </td>
      </tr>
    )}
    {showCode && s?.code && (
      <tr>
        <td colSpan={columns} className="space-y-3 bg-paper px-4 py-4">
          {homework.codeTasks.map((task, i) => (
            <div key={i} className="space-y-1.5">
              <p className="text-[15px]">
                <b>
                  Задача {i + 1} · {LANG_NAME[task.lang]}:
                </b>{" "}
                <span className="whitespace-pre-wrap text-muted">{task.text}</span>
              </p>
              {s.code?.[i] ? (
                <CodeView code={s.code[i]} lang={task.lang} />
              ) : (
                <p className="text-muted">Код к этой задаче не прислан (задачу добавили позже)</p>
              )}
            </div>
          ))}
        </td>
      </tr>
    )}
    </Fragment>
  );
}
