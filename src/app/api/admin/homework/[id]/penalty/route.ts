import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getHomework } from "@/lib/homework";
import { syncPractice } from "@/lib/homework-sync";
import { HttpError, json, readJson, route } from "@/lib/http";
import { createPenalty } from "@/lib/penalty";

// POST /api/admin/homework/:id/penalty — { topicIds } начать отработку для всех, кто не сдал задание.
// Пустой список тем — вопросы из всех тем.
export const POST = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const homework = await getHomework(db, id);
  const body = await readJson<{ topicIds?: unknown }>(req);
  const topicIds = Array.isArray(body.topicIds)
    ? body.topicIds.filter((t): t is number => typeof t === "number" && Number.isInteger(t))
    : [];
  if (topicIds.length > 0) {
    const [{ count }] = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM questions WHERE topic_id = ANY($1::int[])",
      [topicIds],
    );
    if (count === 0) throw new HttpError(400, "В выбранных темах нет вопросов");
  }
  // Кто уже всё решил — сдал, отрабатывать ему нечего
  await syncPractice(db, { groupId: homework.groupId });
  const penaltyId = await createPenalty(db, homework.id, homework.groupId, topicIds);
  return json({ id: penaltyId }, 201);
});
