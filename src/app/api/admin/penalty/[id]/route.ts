import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { HttpError, json, route } from "@/lib/http";
import { closePenalty } from "@/lib/penalty";

function penaltyId(id: string) {
  const value = Number(id);
  if (!Number.isInteger(value) || value <= 0) throw new HttpError(404, "Отработка не найдена");
  return value;
}

// PATCH /api/admin/penalty/:id — завершить отработку сейчас: кто не успел, получает то, что успел
export const PATCH = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  await closePenalty(db, penaltyId(id));
  return json({ ok: true });
});

// DELETE /api/admin/penalty/:id — удалить отработку (сданная домашка остаётся)
export const DELETE = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  await db.query("DELETE FROM homework_penalties WHERE id = $1::int", [penaltyId(id)]);
  return json({ ok: true });
});
