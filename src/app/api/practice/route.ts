import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import type { PracticeTopic } from "@/lib/types";

// GET /api/practice — темы для тренировки: где есть вопросы или презентация с кратким содержанием
export const GET = route(async (req) => {
  await requireUser(req);
  const db = await getDb();
  const topics = await db.query<PracticeTopic>(
    `SELECT t.id, t.title, t.title_tj AS "titleTj", t.month, count(q.id)::int AS count,
            t.slides_url AS "slidesUrl", t.summary, t.summary_tj AS "summaryTj"
       FROM topics t LEFT JOIN questions q ON q.topic_id = t.id
      GROUP BY t.id
     HAVING count(q.id) > 0 OR t.slides_url IS NOT NULL OR t.summary <> ''
      ORDER BY t.month NULLS LAST, t.position, t.id`,
  );
  return json({ topics });
});
