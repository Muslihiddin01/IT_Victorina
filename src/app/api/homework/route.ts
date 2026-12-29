import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { HOMEWORK_COLUMNS, mapHomework, mapSubmission, SUBMISSION_COLUMNS } from "@/lib/homework";
import { practiceProgress } from "@/lib/homework-practice";
import { syncPractice } from "@/lib/homework-sync";
import { json, route } from "@/lib/http";
import { activePenalty } from "@/lib/penalty";
import type { MyHomework } from "@/lib/types";

// GET /api/homework — задания группы ученика и что он уже сдал. Гостю и учителю — 403 (у них группы нет).
export const GET = route(async (req) => {
  const user = await requireUser(req, "student");
  const db = await getDb();
  await syncPractice(db, { userId: user.id });
  const rows = await db.query(
    `SELECT ${HOMEWORK_COLUMNS}, ${SUBMISSION_COLUMNS}
       FROM homeworks h
       JOIN users u ON u.id = $1::uuid AND u.group_id = h.group_id
       LEFT JOIN homework_submissions s ON s.homework_id = h.id AND s.user_id = u.id
      ORDER BY h.due_at DESC, h.id DESC`,
    [user.id],
  );
  const list = rows.map((row) => mapHomework(row as never));
  const progress = await practiceProgress(db, list, [user.id]);
  const homeworks: MyHomework[] = list.map((homework, i) => ({
    ...homework,
    submission: mapSubmission(rows[i] as never, homework.dueAt),
    progress: progress(homework, user.id),
  }));
  // Не в группе — заданий не будет, пока учитель не добавит ученика в группу
  const [row] = await db.query<{ group_id: number | null }>("SELECT group_id FROM users WHERE id = $1::uuid", [user.id]);
  // Незаконченная отработка — ученика сразу зовут туда
  const penalty = await activePenalty(db, user.id);
  return json({
    homeworks,
    inGroup: row?.group_id != null,
    penaltyId: penalty?.id ?? null,
    penaltyHomeworkId: penalty?.homeworkId ?? null,
  });
});
