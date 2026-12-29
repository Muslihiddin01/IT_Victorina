import "server-only";

import { ms, type Db } from "./db";
import { HttpError } from "./errors";
import { cleanPractice, practiceRefs } from "./homework-practice";
import { GOAL_MAX, GOAL_MIN } from "./typing-goals";
import type { CodeTask, Homework, HomeworkNeeds, HomeworkSubmission } from "./types";

// Архив проекта без node_modules обычно весит 10–500 КБ. Больше 4 МБ сервер (Vercel) просто не примет.
export const MAX_ZIP_BYTES = 4 * 1024 * 1024;

type HomeworkRow = {
  id: number;
  group_id: number;
  title: string;
  description: string;
  need_zip: boolean;
  need_github: boolean;
  need_site: boolean;
  code_tasks: unknown;
  practice: unknown;
  typing_wpm: number | null;
  due_at: Date;
  created_at: Date;
};

export const HOMEWORK_COLUMNS = `h.id, h.group_id, h.title, h.description, h.need_zip, h.need_github, h.need_site,
  h.code_tasks, h.practice, h.typing_wpm, h.due_at, h.created_at`;

export function mapHomework(row: HomeworkRow): Homework {
  return {
    id: Number(row.id),
    groupId: Number(row.group_id),
    title: row.title,
    description: row.description,
    needs: { zip: row.need_zip, github: row.need_github, site: row.need_site },
    codeTasks: Array.isArray(row.code_tasks) ? (row.code_tasks as CodeTask[]) : [],
    practice: practiceRefs(row.practice),
    typingWpm: row.typing_wpm === null ? null : Number(row.typing_wpm),
    dueAt: ms(row.due_at)!,
    createdAt: ms(row.created_at)!,
  };
}

type SubmissionRow = {
  zip_name: string | null;
  zip_size: number | null;
  github_url: string | null;
  site_url: string | null;
  code: unknown;
  submitted_at: Date | null;
  updated_at: Date | null;
};

export const SUBMISSION_COLUMNS = `s.zip_name, s.zip_size, s.github_url, s.site_url, s.code, s.submitted_at, s.updated_at`;

// null — ученик ещё ничего не сдавал (LEFT JOIN не нашёл строку)
export function mapSubmission(row: SubmissionRow, dueAt: number): HomeworkSubmission | null {
  const submittedAt = ms(row.submitted_at);
  if (submittedAt === null) return null;
  return {
    zipName: row.zip_name,
    zipSize: row.zip_size === null ? null : Number(row.zip_size),
    githubUrl: row.github_url,
    siteUrl: row.site_url,
    code: Array.isArray(row.code) ? (row.code as string[]) : null,
    submittedAt,
    updatedAt: ms(row.updated_at) ?? submittedAt,
    late: submittedAt > dueAt,
  };
}

export async function getHomework(db: Db, id: string | number): Promise<Homework> {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(404, "Задание не найдено");
  const [row] = await db.query<HomeworkRow>(`SELECT ${HOMEWORK_COLUMNS} FROM homeworks h WHERE h.id = $1::int`, [n]);
  if (!row) throw new HttpError(404, "Задание не найдено");
  return mapHomework(row);
}

// Что учитель прислал при создании или правке задания
export function cleanHomework(body: {
  title?: unknown;
  description?: unknown;
  needs?: Partial<Record<keyof HomeworkNeeds, unknown>>;
  codeTasks?: unknown;
  practice?: unknown;
  typingWpm?: unknown;
  dueAt?: unknown;
}) {
  const title = typeof body.title === "string" ? body.title.trim().replace(/\s+/g, " ").slice(0, 120) : "";
  if (!title) throw new HttpError(400, "Напишите, что задано");
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 4000) : "";
  const needs: HomeworkNeeds = {
    zip: body.needs?.zip === true,
    github: body.needs?.github === true,
    site: body.needs?.site === true,
  };
  const codeTasks = cleanCodeTasks(body.codeTasks);
  const practice = cleanPractice(body.practice);
  const typingWpm = cleanTypingWpm(body.typingWpm);
  const files = needs.zip || needs.github || needs.site;
  if (!files && codeTasks.length === 0 && practice.length === 0 && typingWpm === null) {
    throw new HttpError(400, "Выберите, что ученики должны сделать");
  }
  const dueAt = Number(body.dueAt);
  if (!Number.isFinite(dueAt) || dueAt < Date.UTC(2020, 0, 1) || dueAt > Date.now() + 366 * 86400_000) {
    throw new HttpError(400, "Укажите срок сдачи");
  }
  return { title, description, needs, codeTasks, practice, typingWpm, dueAt: new Date(dueAt) };
}

// Печатание на скорость: сколько слов в минуту набрать. Пусто — не задано.
function cleanTypingWpm(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (!Number.isInteger(value) || (value as number) < GOAL_MIN || (value as number) > GOAL_MAX) {
    throw new HttpError(400, `Скорость печатания — целое число от ${GOAL_MIN} до ${GOAL_MAX}`);
  }
  return value as number;
}

export const MAX_CODE_TASKS = 10;
const MAX_CODE_CHARS = 20_000;

// Задачи с кодом от учителя: пустые условия выбрасываем, язык — только JavaScript или Python
function cleanCodeTasks(value: unknown): CodeTask[] {
  if (!Array.isArray(value)) return [];
  const tasks = value
    .map((item) => {
      const task = (item ?? {}) as { text?: unknown; lang?: unknown };
      const text = typeof task.text === "string" ? task.text.trim().slice(0, 2000) : "";
      return { text, lang: task.lang === "python" ? "python" : "js" } as CodeTask;
    })
    .filter((task) => task.text);
  if (tasks.length > MAX_CODE_TASKS) throw new HttpError(400, `Задач с кодом не больше ${MAX_CODE_TASKS}`);
  return tasks;
}

// Код ученика: на каждую задачу — непустой текст. Правильность не проверяем — это смотрит учитель.
export function cleanCode(value: unknown, tasks: CodeTask[]): string[] | null {
  if (tasks.length === 0) return null;
  let list: unknown = value;
  if (typeof value === "string") {
    try {
      list = JSON.parse(value);
    } catch {
      list = null;
    }
  }
  const code = tasks.map((_, i) => {
    const text = Array.isArray(list) && typeof list[i] === "string" ? (list[i] as string) : "";
    return text.replace(/\s+$/, "");
  });
  const empty = code.findIndex((text) => !text.trim());
  if (empty !== -1) throw new HttpError(400, `Напишите код для задачи ${empty + 1}`);
  if (code.some((text) => text.length > MAX_CODE_CHARS)) throw new HttpError(400, "Код слишком длинный");
  return code;
}

// Ученики часто вставляют адрес без https:// — добавляем сами
function parseUrl(value: string): URL | null {
  const text = value.trim();
  if (!text || text.length > 300 || /\s/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url;
  } catch {
    return null;
  }
}

// https://github.com/логин/проект (можно с /tree/main и т. п.). Просто github.com или профиль — не подойдёт.
// Первые части адреса GitHub, которые не логин пользователя
const GITHUB_RESERVED = new Set([
  "settings", "orgs", "organizations", "explore", "topics", "trending", "marketplace", "notifications",
  "login", "signup", "new", "features", "pricing", "search", "sponsors", "about", "collections", "codespaces",
]);

// Ссылка на проект в GitHub: строго https://github.com/логин/проект (лишнее после проекта отрезаем)
export function cleanGithubUrl(value: unknown): string {
  const url = typeof value === "string" ? parseUrl(value) : null;
  const host = url?.hostname.toLowerCase().replace(/^www\./, "");
  const [owner, repo] = url?.pathname.split("/").filter(Boolean) ?? [];
  const name = /^[A-Za-z0-9_.-]+$/;
  if (!url || host !== "github.com" || !owner || !repo || !name.test(owner) || !name.test(repo) || GITHUB_RESERVED.has(owner.toLowerCase())) {
    throw new HttpError(400, "Ссылка на GitHub должна вести на проект: https://github.com/логин/проект");
  }
  return `https://github.com/${owner}/${repo.replace(/\.git$/i, "")}`;
}

// Ссылка на готовый сайт: только Vercel (*.vercel.app) или Netlify (*.netlify.app)
export function cleanSiteUrl(value: unknown): string {
  const url = typeof value === "string" ? parseUrl(value) : null;
  if (!url) throw new HttpError(400, "Вставьте ссылку на сайт, например https://мой-проект.vercel.app");
  const host = url.hostname.toLowerCase();
  if (host === "github.com" || host === "www.github.com") {
    throw new HttpError(400, "Это ссылка на код. Нужна ссылка, по которой открывается сам сайт (Vercel, Netlify)");
  }
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.(vercel|netlify)\.app$/.test(host)) {
    throw new HttpError(400, "Нужна ссылка на сайт в Vercel или Netlify: https://проект.vercel.app или https://проект.netlify.app");
  }
  url.protocol = "https:";
  url.hash = "";
  return url.toString();
}

// Открывается ли адрес на самом деле. null — не удалось проверить (нет связи): тогда ученика не наказываем.
async function probe(url: string): Promise<number | null> {
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
      headers: { "user-agent": "IT-Viktorina homework check" },
    });
    response.body?.cancel().catch(() => {});
    return response.status;
  } catch {
    return null;
  }
}

// Проект есть в GitHub и открыт для всех — учитель должен его увидеть
export async function checkGithubRepo(url: string) {
  const status = await probe(url);
  if (status === 404) {
    throw new HttpError(
      400,
      "Такого проекта в GitHub нет или он закрытый. Проверьте ссылку и сделайте репозиторий публичным (Public)",
    );
  }
}

// Сайт открывается: несуществующий адрес Vercel/Netlify отвечает 404, закрытый паролем — 401/403
export async function checkSite(url: string) {
  const status = await probe(url);
  if (status === 404 || status === 410) {
    throw new HttpError(400, "Сайт по этой ссылке не открывается. Откройте её сами и скопируйте адрес, где виден ваш сайт");
  }
  if (status === 401 || status === 403) {
    throw new HttpError(
      400,
      "Сайт закрыт паролем. Пришлите основной адрес проекта (Domains в Vercel) или откройте доступ для всех",
    );
  }
}

// ZIP-архив: проверяем настоящие первые байты (PK…), а не только «.zip» в имени
export function checkZip(name: string, bytes: Buffer) {
  if (!/\.zip$/i.test(name)) throw new HttpError(400, "Нужен файл .zip — сожмите папку проекта в ZIP-архив");
  if (bytes.length === 0) throw new HttpError(400, "Архив пустой");
  if (bytes.length > MAX_ZIP_BYTES) {
    throw new HttpError(400, "Архив больше 4 МБ. Уберите из папки node_modules и большие картинки и сожмите снова");
  }
  const magic = bytes.subarray(0, 4);
  const zip = magic.equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) || magic.equals(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (!zip) throw new HttpError(400, "Это не ZIP-архив. Сожмите папку проекта именно в .zip (не .rar и не .7z)");
}

// Имя файла: без пути и странных символов, не длиннее 100 знаков
export function cleanFileName(name: string) {
  const base = name.split(/[\\/]/).pop() ?? "project.zip";
  return base.replace(/[\u0000-\u001f"<>|:*?]/g, "_").slice(-100) || "project.zip";
}
