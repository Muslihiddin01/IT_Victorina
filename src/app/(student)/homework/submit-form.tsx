"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { CodeEditor } from "@/components/code-editor";
import { CheckIcon } from "@/components/icons";
import { ErrorText, Spinner } from "@/components/ui";
import { formatDue, formatSize, useNow } from "@/lib/homework-view";
import { RU_TEXT, useLang } from "@/lib/i18n";
import type { MyHomework } from "@/lib/types";

const MAX_ZIP_BYTES = 4 * 1024 * 1024;

// Форма сдачи домашки: задачи с кодом, потом ZIP → GitHub → сайт (только то, что задал учитель).
// Код сайт не проверяет — его смотрит учитель.
// Ею же сдают домашку в отработке.
export function SubmitForm({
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
  const [code, setCode] = useState<string[]>(() => homework.codeTasks.map((_, i) => s?.code?.[i] ?? ""));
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
    form.append("code", JSON.stringify(code));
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

      {homework.codeTasks.map((task, i) => (
        <Step
          key={`code-${i}`}
          n={stepNo()}
          title={t.hwStepCode(i + 1, task.lang === "python" ? "Python" : "JavaScript")}
          hint={task.text}
          done={code[i]?.trim() !== ""}
        >
          {locked ? (
            <pre className="code-font overflow-x-auto rounded-xl bg-[#14213d] px-4 py-3 text-[#e8edf8]">{code[i]}</pre>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted">{t.hwCodeHint}</p>
              <CodeEditor
                value={code[i] ?? ""}
                onChange={(value) => {
                  setSent(false);
                  setCode((list) => list.map((item, j) => (j === i ? value : item)));
                }}
                label={t.hwCodeLabel(i + 1)}
                lang={task.lang}
                minLines={6}
              />
            </>
          )}
        </Step>
      ))}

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
  children: ReactNode;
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
          <p className="mt-1 whitespace-pre-wrap text-[15px] leading-snug text-muted">{hint}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}
