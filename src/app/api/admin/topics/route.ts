import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { HttpError, json, readJson, route } from "@/lib/http";
import { cleanMonth, cleanTitle, TOPICS_QUERY } from "@/lib/questions";
import type { Topic } from "@/lib/types";

// GET /api/admin/topics — только темы, без вопросов (для новой комнаты и отработки: так быстрее)
export const GET = route(async (req) => {
  await requireUser(req, "admin");
  const db = await getDb();
  return json({ topics: await db.query<Topic>(TOPICS_QUERY) });
});

// POST /api/admin/topics — новая тема (например, «Урок 8»)
export const POST = route(async (req) => {
  await requireUser(req, "admin");
  const body = await readJson<{ title?: string; titleTj?: string; month?: unknown }>(req);
  const title = cleanTitle(body.title);
  const titleTj = cleanTitle(body.titleTj) || null;
  if (!title) throw new HttpError(400, "Введите название темы");
  const db = await getDb();
  const [row] = await db.query<{ id: number }>(
    `INSERT INTO topics (title, title_tj, month, position)
     VALUES ($1, $2, $3::int, (SELECT coalesce(max(position), 0) + 1 FROM topics)) RETURNING id`,
    [title, titleTj, cleanMonth(body.month)],
  );
  return json({ id: row.id }, 201);
});
