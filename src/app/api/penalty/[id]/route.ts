import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { HttpError, json, readJson, route } from "@/lib/http";
import { finishPenaltyTest, getMyPenalty, savePenaltyAnswer, startPenaltyTest } from "@/lib/penalty";

// GET /api/penalty/:id — отработка ученика: этап, таймеры, вопросы теста (без ответов), итог
export const GET = route(async (req, { id }) => {
  const user = await requireUser(req, "student");
  const db = await getDb();
  return json(await getMyPenalty(db, id, user.id));
});

// POST /api/penalty/:id — { action: "start" } начать тест, { action: "answer", n, option } ответ,
// { action: "finish" } закончить тест. В ответ — новое состояние отработки.
export const POST = route(async (req, { id }) => {
  const user = await requireUser(req, "student");
  const db = await getDb();
  const body = await readJson<{ action?: string; n?: unknown; option?: unknown }>(req);
  if (body.action === "start") await startPenaltyTest(db, id, user.id);
  else if (body.action === "answer") await savePenaltyAnswer(db, id, user.id, body.n, body.option);
  else if (body.action === "finish") await finishPenaltyTest(db, id, user.id);
  else throw new HttpError(400, "Неверный формат запроса");
  return json(await getMyPenalty(db, id, user.id));
});
