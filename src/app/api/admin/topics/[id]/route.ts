import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { HttpError, json, readJson, route } from "@/lib/http";
import { cleanMonth, cleanSlidesUrl, cleanSummary, cleanTitle } from "@/lib/questions";

function topicId(id: string) {
  const value = Number(id);
  if (!Number.isInteger(value)) throw new HttpError(404, "Тема не найдена");
  return value;
}

type TopicPatch = {
  title?: string;
  titleTj?: string;
  month?: unknown;
  materials?: { slidesUrl?: unknown; summary?: unknown; summaryTj?: unknown };
};

// PATCH /api/admin/topics/:id — переименовать тему (по-русски и по-таджикски)
// или { materials } — поменять презентацию и краткое содержание
export const PATCH = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const body = await readJson<TopicPatch>(req);
  if (body.materials) {
    const db = await getDb();
    const rows = await db.query(
      "UPDATE topics SET slides_url = $2, summary = $3, summary_tj = $4 WHERE id = $1::int RETURNING id",
      [
        topicId(id),
        cleanSlidesUrl(body.materials.slidesUrl),
        cleanSummary(body.materials.summary),
        cleanSummary(body.materials.summaryTj),
      ],
    );
    if (rows.length === 0) throw new HttpError(404, "Тема не найдена");
    return json({ ok: true });
  }
  const title = cleanTitle(body.title);
  const titleTj = cleanTitle(body.titleTj) || null;
  if (!title) throw new HttpError(400, "Введите название темы");
  const db = await getDb();
  // Месяц меняем, только если его прислали: старые запросы (перевод названия) его не трогают
  const rows =
    body.month === undefined
      ? await db.query("UPDATE topics SET title = $1, title_tj = $3 WHERE id = $2::int RETURNING id", [title, topicId(id), titleTj])
      : await db.query("UPDATE topics SET title = $1, title_tj = $3, month = $4::int WHERE id = $2::int RETURNING id", [
          title,
          topicId(id),
          titleTj,
          cleanMonth(body.month),
        ]);
  if (rows.length === 0) throw new HttpError(404, "Тема не найдена");
  return json({ ok: true });
});

// DELETE /api/admin/topics/:id — удалить пустую тему
export const DELETE = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const [{ count }] = await db.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM questions WHERE topic_id = $1::int",
    [topicId(id)],
  );
  if (count > 0) throw new HttpError(409, "Сначала удалите или перенесите вопросы этой темы");
  await db.query("DELETE FROM topics WHERE id = $1::int", [topicId(id)]);
  return json({ ok: true });
});
