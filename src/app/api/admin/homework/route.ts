import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkGroupId, getGroups } from "@/lib/groups";
import { cleanHomework, HOMEWORK_COLUMNS, mapHomework } from "@/lib/homework";
import { syncPractice } from "@/lib/homework-sync";
import { HttpError, json, readJson, route } from "@/lib/http";
import type { HomeworkListItem } from "@/lib/types";

// GET /api/admin/homework?group=ID — задания группы (новые сверху) и сколько учеников сдали
export const GET = route(async (req) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const groups = await getGroups(db);
  const param = Number(req.nextUrl.searchParams.get("group"));
  const groupId = (groups.find((g) => g.id === param) ?? groups[0])?.id ?? null;
  if (groupId === null) return json({ groups, groupId, homeworks: [] });
  await syncPractice(db, { groupId });

  const rows = await db.query(
    `SELECT ${HOMEWORK_COLUMNS},
            (SELECT count(*)::int FROM homework_submissions s WHERE s.homework_id = h.id) AS submitted,
            (SELECT count(*)::int FROM homework_submissions s
              WHERE s.homework_id = h.id AND s.submitted_at > h.due_at) AS late,
            (SELECT count(*)::int FROM users u WHERE u.role = 'student' AND u.group_id = h.group_id) AS total
       FROM homeworks h
      WHERE h.group_id = $1::int
      ORDER BY h.due_at DESC, h.id DESC`,
    [groupId],
  );
  const homeworks: HomeworkListItem[] = rows.map((row) => ({
    ...mapHomework(row as never),
    submitted: Number(row.submitted),
    late: Number(row.late),
    total: Number(row.total),
  }));
  return json({ groups, groupId, homeworks });
});

// POST /api/admin/homework { groupId, title, description, needs: { zip, github, site }, codeTasks, practice, typingWpm, dueAt } — задать группе
export const POST = route(async (req) => {
  await requireUser(req, "admin");
  const body = await readJson<Parameters<typeof cleanHomework>[0] & { groupId?: unknown }>(req);
  const db = await getDb();
  const groupId = await checkGroupId(db, body.groupId);
  if (groupId === null) throw new HttpError(400, "Выберите группу");
  const hw = cleanHomework(body);
  const [row] = await db.query<{ id: number }>(
    `INSERT INTO homeworks (group_id, title, description, need_zip, need_github, need_site, due_at, code_tasks,
                            practice, typing_wpm)
     VALUES ($1::int, $2, $3, $4::boolean, $5::boolean, $6::boolean, $7::timestamptz, $8::text::jsonb,
             $9::text::jsonb, $10::int) RETURNING id`,
    [
      groupId,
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
  return json({ id: Number(row.id) }, 201);
});
