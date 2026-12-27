import "server-only";

import type { getDb } from "./db";
import { ms } from "./db";
import type { Task, Topic } from "./js/define";
import { findPracticeTask } from "./practice/tasks";
import { findTypingText } from "./py/typing";
import type { JsTopicInfo, StudentJsTopic } from "./types";

type Db = Awaited<ReturnType<typeof getDb>>;
// Тема задач или раздел печатания Python: журналу нужны только названия
type Named = Pick<Topic, "id" | "title"> & { tasks: Pick<Task, "id" | "title">[] };

// Темы для журнала: название и сколько в ней задач
export function topicInfo(topics: Named[]): JsTopicInfo[] {
  return topics.map((topic) => ({ id: topic.id, title: topic.title.ru, total: topic.tasks.length }));
}

// Сколько задач каждой темы (JavaScript и Python) решил каждый ученик: userId → { тема → число }
export async function jsCounts(db: Db, userIds: string[]) {
  const rows = await db.query<{ user_id: string; task_id: string }>(
    `SELECT user_id, task_id FROM js_solutions
      WHERE user_id IN (SELECT jsonb_array_elements_text($1::text::jsonb)::uuid)`,
    [JSON.stringify(userIds)],
  );
  const counts = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const found = findPracticeTask(row.task_id) ?? findTypingText(row.task_id); // задачу могли убрать из курса — тогда не считаем
    if (!found) continue;
    const mine = counts.get(row.user_id) ?? {};
    mine[found.topic.id] = (mine[found.topic.id] ?? 0) + 1;
    counts.set(row.user_id, mine);
  }
  return counts;
}

// Журнал ученика: по каждой теме — решённые задачи и его код
export async function studentCode(db: Db, userId: string): Promise<(topics: Named[]) => StudentJsTopic[]> {
  const rows = await db.query<{ task_id: string; code: string; solved_at: Date }>(
    "SELECT task_id, code, solved_at FROM js_solutions WHERE user_id = $1::uuid",
    [userId],
  );
  const byTask = new Map(rows.map((row) => [row.task_id, row]));
  return (topics) => topics.map((topic) => ({
    id: topic.id,
    title: topic.title.ru,
    total: topic.tasks.length,
    solved: topic.tasks.flatMap((task, i) => {
      const row = byTask.get(task.id);
      return row
        ? [{ taskId: task.id, number: i + 1, title: task.title.ru, code: row.code, solvedAt: ms(row.solved_at)! }]
        : [];
    }),
  }));
}
