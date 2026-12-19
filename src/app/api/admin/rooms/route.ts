import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { HttpError, json, readJson, route } from "@/lib/http";
import { isLiveSeconds } from "@/lib/live";
import { LIVE_MAX_QUESTIONS } from "@/lib/live-config";
import { finishExpiredRooms, generateCode, mapRoom, OLD_ROOM_DAYS, ROOM_COLUMNS } from "@/lib/rooms";
import { isTypingSeconds } from "@/lib/typing";

// GET /api/admin/rooms — комнаты за последнюю неделю и отдельно старые (завершённые раньше) — их учитель
// открывает по кнопке «Старые комнаты». Ничего не удаляем: результаты нужны журналу.
export const GET = route(async (req) => {
  await requireUser(req, "admin");
  const db = await getDb();
  await finishExpiredRooms(db);
  const rows = await db.query<{ old: boolean }>(
    `SELECT ${ROOM_COLUMNS},
            (r.status = 'finished' AND r.created_at < now() - make_interval(days => $1::int)) AS old
       FROM rooms r ORDER BY r.created_at DESC LIMIT 300`,
    [OLD_ROOM_DAYS],
  );
  return json({
    rooms: rows.filter((row) => !row.old).map((row) => mapRoom(row as never)),
    oldRooms: rows.filter((row) => row.old).map((row) => mapRoom(row as never)),
  });
});

type NewRoom = {
  title?: string;
  durationMin?: number;
  questionCount?: number;
  topicIds?: number[];
  kind?: string;
  typingSec?: number;
  liveSec?: number;
};

// POST /api/admin/rooms — создать комнату (тест ещё не начался)
export const POST = route(async (req) => {
  await requireUser(req, "admin");
  const body = await readJson<NewRoom>(req);

  // Печатание на скорость: ни вопросов, ни тем — только 30 или 60 секунд
  if (body.kind === "typing") {
    if (!isTypingSeconds(body.typingSec)) throw new HttpError(400, "Время печатания — 30 или 60 секунд");
    const db = await getDb();
    const code = await generateCode(db);
    const [row] = await db.query<{ id: string }>(
      `INSERT INTO rooms (code, title, duration_min, question_count, topic_ids, kind, typing_sec)
       VALUES ($1, $2, 1, 0, '[]'::jsonb, 'typing', $3::int) RETURNING id`,
      [code, body.title?.trim().slice(0, 120) || "Печатание на скорость", body.typingSec],
    );
    return json({ id: row.id, code }, 201);
  }

  const live = body.kind === "live";
  const title = body.title?.trim().slice(0, 120) || (live ? "Игра" : "Тест");
  // У игры нет общего времени: учитель ведёт её сам, а время задаётся на каждый вопрос
  const durationMin = live ? 1 : Math.round(Number(body.durationMin));
  const questionCount = Math.round(Number(body.questionCount));
  if (live && !isLiveSeconds(body.liveSec)) throw new HttpError(400, "Время на вопрос — 10, 20 или 30 секунд");
  if (!(durationMin >= 1 && durationMin <= 180)) throw new HttpError(400, "Время теста — от 1 до 180 минут");
  const maxQuestions = live ? LIVE_MAX_QUESTIONS : 100;
  if (!(questionCount >= 1 && questionCount <= maxQuestions)) {
    throw new HttpError(400, `Вопросов — от 1 до ${maxQuestions}`);
  }

  const db = await getDb();
  const topics = await db.query<{ id: number; count: number }>(
    "SELECT t.id, (SELECT count(*)::int FROM questions q WHERE q.topic_id = t.id) AS count FROM topics t",
  );
  const requested = (body.topicIds ?? []).filter((id) => topics.some((topic) => topic.id === id));
  if (requested.length === 0) throw new HttpError(400, "Выберите хотя бы одну тему");
  const available = topics.filter((t) => requested.includes(t.id)).reduce((sum, t) => sum + t.count, 0);
  if (available === 0) throw new HttpError(400, "В выбранных темах нет вопросов");

  const code = await generateCode(db);
  const [row] = await db.query<{ id: string }>(
    `INSERT INTO rooms (code, title, duration_min, question_count, topic_ids, kind, live_sec)
     VALUES ($1, $2, $3::int, $4::int, $5::text::jsonb, $6, $7::int) RETURNING id`,
    [
      code, title, durationMin, Math.min(questionCount, available), JSON.stringify(requested),
      live ? "live" : "quiz", live ? body.liveSec : null,
    ],
  );
  return json({ id: row.id, code }, 201);
});
