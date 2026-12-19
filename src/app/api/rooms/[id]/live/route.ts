import { HttpError, json, readJson, route } from "@/lib/http";
import { answer, loadLive, myView } from "@/lib/live";
import { loadParticipant } from "@/lib/participant";

// GET /api/rooms/:id/live — игра на доске глазами ученика (телефон спрашивает раз в секунду)
export const GET = route(async (req, { id }) => {
  const { db, room, participant } = await loadParticipant(req, id);
  await db.query("UPDATE participants SET last_seen_at = now() WHERE id = $1::uuid", [participant.id]);
  return json(await myView(db, await loadLive(db, room), participant.id));
});

// POST /api/rooms/:id/live — ответ на текущий вопрос: { n, choice }
export const POST = route(async (req, { id }) => {
  const { db, room, participant } = await loadParticipant(req, id);
  if (room.kind !== "live") throw new HttpError(409, "Это не игра на доске");
  const { n, choice } = await readJson<{ n?: number; choice?: number }>(req);
  if (!Number.isInteger(n) || !Number.isInteger(choice)) throw new HttpError(400, "Неверный формат запроса");
  await answer(db, room.id, participant.id, n!, choice!);
  return json(await myView(db, await loadLive(db, room), participant.id));
});
