"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { CheckIcon, ClockIcon } from "@/components/icons";
import { useMe } from "@/components/student-shell";
import { ErrorText, PageLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { formatDue, formatSize, useNow } from "@/lib/homework-view";
import { RU_TEXT, useLang } from "@/lib/i18n";
import type { MyHomework } from "@/lib/types";

const MAX_ZIP_BYTES = 4 * 1024 * 1024;
const DAY = 86400_000;

// Вкладка «Домашка»: задания группы ученика (?id= — одно задание и форма сдачи)
export function HomeworkPage() {
  const { t } = useLang();
  const me = useMe();
  const id = Number(useSearchParams().get("id")) || null;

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
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api<{ homeworks: MyHomework[]; inGroup: boolean }>("/api/homework");
      setList(data.homeworks);
      setInGroup(data.inGroup);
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
  return <HomeworkList list={list} inGroup={inGroup} />;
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
        <p className="mt-6 rounded-2xl border-[1.5px] border-dashed border-line bg-white px-4 py-6 text-center text-muted">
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
        className={`block rounded-[20px] border-[1.5px] bg-white p-4 shadow-[0_4px_0_var(--color-line)] transition hover:border-key-edge active:translate-y-1 active:shadow-none ${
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
  const chips = [hw.needs.zip && "ZIP", hw.needs.github && "GitHub", hw.needs.site && "Сайт"].filter(Boolean);
  return (
    <span className="flex gap-1.5">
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
        <p className="mt-4 whitespace-pre-wrap rounded-2xl bg-white px-4 py-3 text-[17px] leading-relaxed shadow-[0_2px_0_var(--color-line)]">
          {homework.description}
        </p>
      )}
      <SubmitForm homework={homework} onSaved={onSaved} err={err} />
    </section>
  );
}

function SubmitForm({
  homework,
  onSaved,
  err,
}: {
  homework: MyHomework;
  onSaved: () => Promise<void>;
  err: (message: string) => string;
}) {
  const { t } = useLang();
  const s = homework.submission;
  const now = useNow();
  const locked = s !== null && homework.dueAt < now;
  const [zip, setZip] = useState<File | null>(null);
  const [github, setGithub] = useState(s?.githubUrl ?? "");
  const [site, setSite] = useState(s?.siteUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function pick(file: File | null) {
    setError("");
    setSent(false);
    if (file && file.size > MAX_ZIP_BYTES) {
      setError("Архив больше 4 МБ. Уберите из папки node_modules и большие картинки и сожмите снова");
      setZip(null);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setZip(file);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSent(false);
    const form = new FormData();
    if (zip) form.append("zip", zip);
    form.append("github", github);
    form.append("site", site);
    try {
      let response: Response;
      try {
        response = await fetch(`/api/homework/${homework.id}`, { method: "POST", body: form });
      } catch {
        throw new Error("Нет связи с сервером. Проверьте интернет.");
      }
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Что-то пошло не так");
      await onSaved();
      setZip(null);
      if (fileRef.current) fileRef.current.value = "";
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : RU_TEXT.error);
    } finally {
      setBusy(false);
    }
  }

  // Шаги — в том порядке, в каком ученики их осваивают: ZIP → GitHub → сайт
  let step = 0;
  const stepNo = () => ++step;

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <h2 className="text-[15px] font-bold uppercase tracking-wide text-muted">{t.hwWhat}</h2>

      {homework.needs.zip && (
        <Step n={stepNo()} title={t.hwStepZip} hint={t.hwStepZipHint} done={!!(zip || s?.zipName)}>
          {(zip || s?.zipName) && (
            <p className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2 text-[15px]">
              <span className="keycap size-8 flex-none rotate-[-4deg] text-[11px]" aria-hidden>
                ZIP
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold">{zip?.name ?? s?.zipName}</span>
              <span className="flex-none text-muted">{formatSize(zip?.size ?? s?.zipSize ?? 0)}</span>
            </p>
          )}
          {!locked && (
            <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-key-edge bg-cobalt-soft/50 px-4 py-3.5 text-center font-semibold text-cobalt transition hover:bg-cobalt-soft">
              <input
                ref={fileRef}
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                className="sr-only"
                onChange={(e) => pick(e.target.files?.[0] ?? null)}
              />
              {zip || s?.zipName ? t.hwReplaceZip : t.hwPickZip}
            </label>
          )}
        </Step>
      )}

      {homework.needs.github && (
        <Step n={stepNo()} title={t.hwStepGithub} hint={t.hwStepGithubHint} done={github.trim() !== ""}>
          <input
            className="input"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="https://github.com/…"
            aria-label={t.hwStepGithub}
            value={github}
            onChange={(e) => setGithub(e.target.value)}
            disabled={locked}
          />
        </Step>
      )}

      {homework.needs.site && (
        <Step n={stepNo()} title={t.hwStepSite} hint={t.hwStepSiteHint} done={site.trim() !== ""}>
          <input
            className="input"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="https://….vercel.app"
            aria-label={t.hwStepSite}
            value={site}
            onChange={(e) => setSite(e.target.value)}
            disabled={locked}
          />
        </Step>
      )}

      {!s && homework.dueAt < now && (
        <p className="rounded-2xl bg-red-soft px-4 py-3 text-[15px] font-semibold text-red-edge">{t.hwLateWarn}</p>
      )}
      <ErrorText>{err(error)}</ErrorText>
      {sent && (
        <p className="flex items-center gap-2 rounded-2xl bg-green-soft px-4 py-3 font-semibold text-green-edge" role="status">
          <CheckIcon className="size-5" /> {t.hwSent}
        </p>
      )}

      {locked ? (
        <p className="rounded-2xl bg-paper px-4 py-3 text-[15px] text-muted">
          {t.hwSubmittedAt(formatDue(s.submittedAt, t.hwMonths))}. {t.hwLocked}
        </p>
      ) : (
        <>
          <button className="btn btn-primary w-full text-lg" disabled={busy}>
            {busy ? <Spinner /> : null}
            {busy ? t.sending : s ? t.hwSave : t.hwSubmit}
          </button>
          {s && (
            <p className="text-center text-[15px] text-muted">
              {t.hwSubmittedAt(formatDue(s.updatedAt, t.hwMonths))}. {t.hwCanEdit}
            </p>
          )}
        </>
      )}
    </form>
  );
}

function Step({
  n,
  title,
  hint,
  done,
  children,
}: {
  n: number;
  title: string;
  hint: string;
  done: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[20px] border-[1.5px] border-line bg-white p-4">
      <div className="flex items-start gap-3">
        <span
          className={`grid size-8 flex-none place-items-center rounded-lg font-display text-[15px] font-bold ${
            done ? "bg-green text-white" : "bg-cobalt-soft text-cobalt"
          }`}
          aria-hidden
        >
          {done ? <CheckIcon className="size-4" /> : n}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[17px] font-bold leading-snug">{title}</p>
          <p className="mt-1 text-[15px] leading-snug text-muted">{hint}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}
