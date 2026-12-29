import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { syncPractice } from "@/lib/homework-sync";
import { HttpError, json, readJson, route } from "@/lib/http";
import { bestMark, findTypingText, MAX_SPEED, readMark, TYPING_PASS } from "@/lib/py/typing";

// POST /api/py-typing { textId, accuracy, speed, right } — текст Python напечатан и на вопрос ответили.
// Печатание проверяет браузер ученика, сервер хранит лучшую попытку там же, где решения задач (js_solutions).
export const POST = route(async (req) => {
  const user = await requireUser(req, "student");
  const { textId, accuracy, speed, right } = await readJson<Record<string, unknown>>(req);
  if (typeof textId !== "string" || !findTypingText(textId)) throw new HttpError(404, "Текст не найден");
  const whole = (value: unknown, min: number, max: number): value is number =>
    Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
  if (!whole(accuracy, TYPING_PASS, 100) || !whole(speed, 0, MAX_SPEED) || typeof right !== "boolean") {
    throw new HttpError(400, "Неверный формат запроса");
  }
  const db = await getDb();
  const [row] = await db.query<{ code: string }>(
    "SELECT code FROM js_solutions WHERE user_id = $1::uuid AND task_id = $2",
    [user.id, textId],
  );
  const mark = bestMark(readMark(row?.code), { accuracy, speed, right });
  await db.query(
    `INSERT INTO js_solutions (user_id, task_id, code) VALUES ($1::uuid, $2, $3)
     ON CONFLICT (user_id, task_id) DO UPDATE SET code = EXCLUDED.code, updated_at = now()`,
    [user.id, textId, JSON.stringify(mark)],
  );
  await syncPractice(db, { userId: user.id }); // последняя задача домашки — домашка сдана
  return json({ mark });
});
