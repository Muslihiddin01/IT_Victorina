import { requireUser } from "@/lib/auth";
import { getDb, ms } from "@/lib/db";
import { gradesNow } from "@/lib/grade-settings";
import { route, json } from "@/lib/http";
import { finishExpiredRooms } from "@/lib/rooms";
import { jsCounts } from "@/lib/js-progress";
import type { MyJournal } from "@/lib/types";
import { goalAt, typingBests } from "@/lib/typing-goals";

// GET /api/journal — журнал самого ученика: его тесты и оценки, рекорд печатания, темы Python и JavaScript.
// Баллы ученик и так видит сразу после теста, поэтому здесь нет ничего нового — только всё в одном месте.
// Отметок о нарушениях (уходил со страницы, включал интернет) здесь нет: их видит только учитель.
export const GET = route(async (req) => {
  const user = await requireUser(req, "student");
  const db = await getDb();
  await finishExpiredRooms(db);
  const rows = await db.query<{
    room_id: string;
    title: string;
    status: string;
    started_at: Date | null;
    created_at: Date;
    submitted_at: Date | null;
    score: number | null;
    total: number | null;
    kind: "quiz" | "typing";
    wpm: number | null;
  }>(
    `SELECT r.id AS room_id, r.title, r.status, r.started_at, r.created_at,
            p.submitted_at, p.score, p.total, r.kind, p.wpm
       FROM participants p JOIN rooms r ON r.id = p.room_id
      WHERE p.user_id = $1::uuid AND r.status <> 'waiting' AND r.kind <> 'live'
      ORDER BY coalesce(r.started_at, r.created_at)`,
    [user.id],
  );
  const goal = await goalAt(db, null);
  const payload: MyJournal = {
    name: user.name,
    tests: rows.map((row) => ({
      roomId: row.room_id,
      kind: row.kind ?? "quiz",
      wpm: row.wpm,
      title: row.title,
      running: row.status === "running",
      date: ms(row.started_at ?? row.created_at)!,
      submitted: row.submitted_at !== null,
      score: row.score,
      total: row.total,
    })),
    grades: await gradesNow(db),
    typing: { best: (await typingBests(db, [user.id], goal)).get(user.id)?.best ?? null, goal },
    js: (await jsCounts(db, [user.id])).get(user.id) ?? {},
  };
  return json(payload);
});
