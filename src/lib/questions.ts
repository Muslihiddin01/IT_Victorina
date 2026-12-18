import "server-only";

import type { Db } from "./db";
import { HttpError } from "./http";

export type QuestionInput = {
  topicId?: number;
  text?: string;
  options?: string[];
  correct?: number;
  explanation?: string;
  textTj?: string;
  optionsTj?: string[];
  explanationTj?: string;
  image?: string | null; // не прислали совсем — картинку не трогаем
};

export const IMAGE_ID = /^[0-9a-f]{64}$/;

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");

// Проверка вопроса перед сохранением.
// Варианты на двух языках идут парами: вариант №2 по-русски = вариант №2 по-таджикски.
// Пустые варианты убираются сразу на обоих языках, чтобы пары не разъехались.
export function cleanQuestion(input: QuestionInput) {
  const text = str(input.text);
  const textTj = str(input.textTj);
  const explanation = str(input.explanation);
  const explanationTj = str(input.explanationTj);
  const rows = (Array.isArray(input.options) ? input.options : []).map((option, index) => ({
    ru: str(option),
    tj: Array.isArray(input.optionsTj) ? str(input.optionsTj[index]) : "",
    correct: index === input.correct,
  }));
  const kept = rows.filter((row) => row.ru);
  const options = kept.map((row) => row.ru);
  const correct = kept.findIndex((row) => row.correct);

  if (text.length < 3) throw new HttpError(400, "Напишите текст вопроса");
  if (text.length > 600 || textTj.length > 600) throw new HttpError(400, "Вопрос слишком длинный");
  if (options.length < 2) throw new HttpError(400, "Нужно хотя бы 2 варианта ответа");
  if (options.length > 6) throw new HttpError(400, "Максимум 6 вариантов ответа");
  if (kept.some((row) => row.ru.length > 300 || row.tj.length > 300)) {
    throw new HttpError(400, "Вариант ответа слишком длинный (до 300 символов)");
  }
  if (new Set(options).size !== options.length) throw new HttpError(400, "Варианты ответа не должны повторяться");
  if (correct < 0) throw new HttpError(400, "Отметьте правильный ответ");
  if (explanation.length > 600 || explanationTj.length > 600) {
    throw new HttpError(400, "Пояснение слишком длинное (до 600 символов)");
  }
  if (!Number.isInteger(input.topicId)) throw new HttpError(400, "Выберите тему");
  if (input.image !== undefined && input.image !== null && !(typeof input.image === "string" && IMAGE_ID.test(input.image))) {
    throw new HttpError(400, "Картинка не найдена, загрузите её ещё раз");
  }

  // Перевод необязателен, но если начали — нужен целиком (вопрос и все варианты)
  const anyTj = Boolean(textTj || kept.some((row) => row.tj));
  let optionsTj: string[] | null = null;
  if (anyTj) {
    optionsTj = kept.map((row) => row.tj);
    if (!textTj || optionsTj.some((option) => !option)) {
      throw new HttpError(
        400,
        "Таджикский перевод заполнен не полностью: нужен текст вопроса и все варианты. Или оставьте его пустым.",
      );
    }
    if (new Set(optionsTj).size !== optionsTj.length) {
      throw new HttpError(400, "Таджикские варианты ответа не должны повторяться");
    }
  }
  // Пояснение по-таджикски имеет смысл только вместе с переводом вопроса
  if (explanationTj && !anyTj) {
    throw new HttpError(400, "Чтобы добавить пояснение по-таджикски, переведите и сам вопрос");
  }

  return {
    topicId: input.topicId!,
    text,
    options,
    correct,
    explanation,
    textTj: anyTj ? textTj : null,
    optionsTj,
    explanationTj: anyTj ? explanationTj : "",
    image: input.image, // undefined — оставить как есть
  };
}

// Картинка должна быть уже загружена (POST /api/admin/images)
export async function checkImage(db: Db, image: string | null | undefined) {
  if (!image) return;
  const rows = await db.query("SELECT 1 FROM images WHERE id = $1", [image]);
  if (rows.length === 0) throw new HttpError(400, "Картинка не найдена, загрузите её ещё раз");
}

// Для запроса в базу: перевод вариантов храним как jsonb (или NULL)
export const jsonOrNull = (value: unknown[] | null) => (value ? JSON.stringify(value) : null);

// Название темы: без лишних пробелов и не длиннее 120 символов
export const cleanTitle = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 120) : "");

// Месяц курса: 1, 2 или 3. Всё остальное — «без месяца» (null).
export const cleanMonth = (value: unknown) => (value === 1 || value === 2 || value === 3 ? value : null);

// Все темы с числом вопросов и материалами — для админки (вопросы, новая комната, отработка)
export const TOPICS_QUERY = `SELECT t.id, t.title, t.title_tj AS "titleTj", t.month, t.position,
       t.slides_url AS "slidesUrl", t.summary, t.summary_tj AS "summaryTj",
       (SELECT count(*)::int FROM questions q WHERE q.topic_id = t.id) AS "questionCount"
  FROM topics t ORDER BY t.month NULLS LAST, t.position, t.id`;

export const MAX_SUMMARY = 3000;

// Ссылка на презентацию: только https, пусто — презентации нет
export function cleanSlidesUrl(value: unknown): string | null {
  const url = typeof value === "string" ? value.trim() : "";
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new HttpError(400, "Ссылка на презентацию должна начинаться с https://");
  }
  if (parsed.protocol !== "https:") throw new HttpError(400, "Ссылка на презентацию должна начинаться с https://");
  if (url.length > 500) throw new HttpError(400, "Ссылка на презентацию слишком длинная");
  return parsed.toString();
}

// Краткое содержание: без пробелов в конце строк и пустых строк по краям
export function cleanSummary(value: unknown): string {
  const text = typeof value === "string" ? value.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").trim() : "";
  if (text.length > MAX_SUMMARY) throw new HttpError(400, `Краткое содержание слишком длинное (до ${MAX_SUMMARY} символов)`);
  return text;
}
