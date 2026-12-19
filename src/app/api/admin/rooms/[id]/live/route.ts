import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { boardView, loadLive } from "@/lib/live";
import { getRoom } from "@/lib/rooms";

// GET /api/admin/rooms/:id/live — доска игры: вопрос, кто сколько ответил, таблица лидеров.
// Доска спрашивает раз в секунду.
export const GET = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const live = await loadLive(db, await getRoom(db, id));
  return json(await boardView(db, live));
});
