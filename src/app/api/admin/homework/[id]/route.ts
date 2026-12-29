import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { cleanHomework, getHomework, mapSubmission, SUBMISSION_COLUMNS } from "@/lib/homework";
import { practiceProgress } from "@/lib/homework-practice";
import { syncPractice } from "@/lib/homework-sync";
import { json, readJson, route } from "@/lib/http";
import { listPenalties } from "@/lib/penalty";
import type { HomeworkDetail } from "@/lib/types";

// GET /api/admin/homework/:id — задание и каждый ученик группы: сдал или нет, что прислал.
// Ученик, которого перевели в другую группу, остаётся в списке, если уже успел сдать.
export const GET = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const homework = await getHomework(db, id);
  await syncPractice(db, { groupId: homework.groupId });
  const [group] = await db.query<{ name: string }>("SELECT name FROM student_groups WHERE id = $1::int", [
    homework.groupId,
  ]);
  const rows = await db.query<{ id: string; name: string; login: string } & Parameters<typeof mapSubmission>[0]>(
    `SELECT u.id, u.name, u.login, ${SUBMISSION_COLUMNS}
       FROM users u
       LEFT JOIN homework_submissions s ON s.user_id = u.id AND s.homework_id = $1::int
      WHERE u.role = 'student' AND (u.group_id = $2::int OR s.user_id IS NOT NULL)
      ORDER BY u.name`,
    [homework.id, homework.groupId],
  );
  const progress = await practiceProgress(db, [homework], rows.map((row) => row.id));
  const detail: HomeworkDetail = {
    homework,
    groupName: group?.name ?? "",
    students: rows.map((row) => ({
      userId: row.id,
      name: row.name,
      login: row.login,
      submission: mapSubmission(row, homework.dueAt),
      progress: progress(homework, row.id),
    })),
    penalties: await listPenalties(db, homework.id),
  };
  return json(detail);
});

// PATCH /api/admin/homework/:id — поправить задание (например, перенести срок)
export const PATCH = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const homework = await getHomework(db, id);
  const hw = cleanHomework(await readJson(req));
  await db.query(
    `UPDATE homeworks SET title = $2, description = $3, need_zip = $4::boolean, need_github = $5::boolean,
            need_site = $6::boolean, due_at = $7::timestamptz, code_tasks = $8::text::jsonb,
            practice = $9::text::jsonb, typing_wpm = $10::int
      WHERE id = $1::int`,
    [
      homework.id,
      hw.title,
      hw.description,
      hw.needs.zip,
      hw.needs.github,
      hw.needs.site,
      hw.dueAt.toISOString(),
      JSON.stringify(hw.codeTasks),
      JSON.stringify(hw.practice),
      hw.typingWpm,
    ],
  );
  return json({ ok: true });
});

// DELETE /api/admin/homework/:id — удалить задание вместе со всем, что сдали ученики
export const DELETE = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const homework = await getHomework(db, id);
  await db.query("DELETE FROM homeworks WHERE id = $1::int", [homework.id]);
  return json({ ok: true });
});
