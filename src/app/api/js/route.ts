import { requireUser } from "@/lib/auth";
import { getDb, ms } from "@/lib/db";
import { syncPractice } from "@/lib/homework-sync";
import { HttpError, json, readJson, route } from "@/lib/http";
import { findPracticeTask } from "@/lib/practice/tasks";
import type { JsSolved } from "@/lib/types";

const MAX_CODE = 20000;

// Практика кода — и JavaScript, и Python (у задач Python id начинается с «py-»).
// GET /api/js — какие задачи ученик уже решил (и его код). У учителя список пустой.
export const GET = route(async (req) => {
  const user = await requireUser(req);
  if (user.role !== "student") return json({ solved: [] });
  const db = await getDb();
  const rows = await db.query<{ task_id: string; code: string; solved_at: Date }>(
    "SELECT task_id, code, solved_at FROM js_solutions WHERE user_id = $1::uuid",
    [user.id],
  );
  const solved: JsSolved[] = rows.map((row) => ({ taskId: row.task_id, code: row.code, solvedAt: ms(row.solved_at)! }));
  return json({ solved });
});

// POST /api/js { taskId, code } — задача решена. Проверка идёт в браузере ученика:
// код запускается там же, где его пишут; сервер запоминает задачу и код, чтобы учитель видел решение.
export const POST = route(async (req) => {
  const user = await requireUser(req, "student");
  const body = await readJson<{ taskId?: unknown; code?: unknown }>(req);
  if (typeof body.taskId !== "string" || !findPracticeTask(body.taskId)) throw new HttpError(404, "Задача не найдена");
  if (typeof body.code !== "string" || !body.code.trim()) throw new HttpError(400, "Неверный формат запроса");
  if (body.code.length > MAX_CODE) throw new HttpError(400, "Слишком длинный код");
  const db = await getDb();
  await db.query(
    `INSERT INTO js_solutions (user_id, task_id, code) VALUES ($1::uuid, $2, $3)
     ON CONFLICT (user_id, task_id) DO UPDATE SET code = EXCLUDED.code, updated_at = now()`,
    [user.id, body.taskId, body.code],
  );
  await syncPractice(db, { userId: user.id }); // последняя задача домашки — домашка сдана
  return json({ ok: true });
});
