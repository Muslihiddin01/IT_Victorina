import "server-only";

import type { Db } from "./db";
import { HttpError } from "./errors";
import { TOPICS } from "./js/course";
import type { L } from "./js/define";
import { PY_TOPICS } from "./py/course";
import { PY_COURSE } from "./py/lessons";
import { PY_TYPING } from "./py/typing";
import type { Homework, PracticeProgress, PracticeRef, PracticeSection } from "./types";

// Задачи из «Тренировки» в домашке. В задании лежат только id задач, решения — там же, где и в тренировке
// (js_solutions), поэтому решать можно откуда угодно: из домашки или прямо из тренировки.

type Item = { id: string; title: L };
type Source = {
  id: string;
  prefix: L; // чтобы в домашке было видно, что это за раздел
  title: string;
  topics: { id: string; title: L; tasks: Item[] }[];
  href: (topicId: string, number: number, taskId: string) => string;
};

const byNumber = (path: string) => (topicId: string, number: number) => `${path}?topic=${topicId}&task=${number}`;

const SOURCES: Source[] = [
  { id: "course", prefix: { ru: "", tj: "" }, title: "Python с нуля", topics: PY_COURSE, href: byNumber("/py/course") },
  { id: "type", prefix: { ru: "Печатание Python: ", tj: "Чопкунии Python: " }, title: "Печатание Python", topics: PY_TYPING, href: (_topic, _number, id) => `/py/type?text=${id}` },
  { id: "js", prefix: { ru: "JavaScript: ", tj: "JavaScript: " }, title: "JavaScript", topics: TOPICS, href: byNumber("/js") },
  { id: "py", prefix: { ru: "Python: ", tj: "Python: " }, title: "Python", topics: PY_TOPICS, href: byNumber("/py") },
];

const REFS = new Map<string, PracticeRef>(
  SOURCES.flatMap((source) =>
    source.topics.flatMap((topic) =>
      topic.tasks.map((task, i): [string, PracticeRef] => [
        task.id,
        {
          id: task.id,
          title: { ru: task.title.ru, tj: task.title.tj },
          topic: { ru: source.prefix.ru + topic.title.ru, tj: source.prefix.tj + topic.title.tj },
          href: source.href(topic.id, i + 1, task.id),
        },
      ]),
    ),
  ),
);
const ORDER = [...REFS.keys()];

// Всё, что учитель может задать: раздел → темы → задачи
export const PRACTICE_CATALOG: PracticeSection[] = SOURCES.map(({ id, title, topics }) => ({
  id,
  title,
  topics: topics.map((topic) => ({
    id: topic.id,
    title: topic.title.ru,
    tasks: topic.tasks.map((task) => ({ id: task.id, title: task.title.ru })),
  })),
}));

export const MAX_PRACTICE = 200;

// Задачу могли убрать из курса — такую просто не показываем и не требуем
export function practiceRefs(ids: unknown): PracticeRef[] {
  if (!Array.isArray(ids)) return [];
  return ids.flatMap((id) => REFS.get(String(id)) ?? []);
}

// Что прислал учитель: только существующие задачи, без повторов, в порядке курса
export function cleanPractice(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const chosen = new Set(value);
  const ids = ORDER.filter((id) => chosen.has(id));
  if (ids.length > MAX_PRACTICE) throw new HttpError(400, `Задач из тренировки не больше ${MAX_PRACTICE}`);
  return ids;
}

// Сколько ученик уже сделал. Задачи засчитываются и решённые раньше, а печатание — только попытки после того,
// как задание задали: иначе старый рекорд сдавал бы домашку сам.
export async function practiceProgress(db: Db, homeworks: Homework[], userIds: string[]) {
  const users = JSON.stringify(userIds);
  const taskIds = [...new Set(homeworks.flatMap((hw) => hw.practice.map((ref) => ref.id)))];
  const typingIds = homeworks.filter((hw) => hw.typingWpm !== null).map((hw) => hw.id);

  const solved = new Set<string>();
  if (taskIds.length > 0) {
    const rows = await db.query<{ user_id: string; task_id: string }>(
      `SELECT user_id, task_id FROM js_solutions
        WHERE user_id IN (SELECT jsonb_array_elements_text($1::text::jsonb)::uuid)
          AND task_id IN (SELECT jsonb_array_elements_text($2::text::jsonb))`,
      [users, JSON.stringify(taskIds)],
    );
    for (const row of rows) solved.add(`${row.user_id} ${row.task_id}`);
  }
  const best = new Map<string, number>();
  if (typingIds.length > 0) {
    const rows = await db.query<{ user_id: string; homework_id: number; best: number }>(
      `SELECT t.user_id, h.id AS homework_id, max(t.wpm) AS best
         FROM homeworks h JOIN typing_results t ON t.created_at >= h.created_at
        WHERE h.id IN (SELECT jsonb_array_elements_text($2::text::jsonb)::int)
          AND t.user_id IN (SELECT jsonb_array_elements_text($1::text::jsonb)::uuid)
        GROUP BY t.user_id, h.id`,
      [users, JSON.stringify(typingIds)],
    );
    for (const row of rows) best.set(`${row.user_id} ${row.homework_id}`, Number(row.best));
  }
  return (hw: Homework, userId: string): PracticeProgress => ({
    solved: hw.practice.filter((ref) => solved.has(`${userId} ${ref.id}`)).map((ref) => ref.id),
    typingBest: best.get(`${userId} ${hw.id}`) ?? null,
  });
}

// Всё ли из тренировки сделано (файлы, ссылки и код проверяются отдельно, при сдаче формы)
export function practiceDone(hw: Homework, progress: PracticeProgress) {
  return (
    progress.solved.length === hw.practice.length &&
    (hw.typingWpm === null || (progress.typingBest ?? 0) >= hw.typingWpm)
  );
}

// Домашка только из тренировки сдаётся сама: решил последнюю задачу (и набрал норму) — записываем сдачу.
// Время сдачи — когда сделано последнее, а не когда мы это заметили: по нему видно, успел ли ученик к сроку.
export async function submitDonePractice(db: Db, scope: { userId: string } | { groupId: number }) {
  const [where, param] = "userId" in scope ? ["u.id = $1::uuid", scope.userId] : ["h.group_id = $1::int", scope.groupId];
  return db.query<{ homework_id: number; user_id: string }>(
    `INSERT INTO homework_submissions (homework_id, user_id, submitted_at, updated_at)
     SELECT h.id, u.id, greatest(h.created_at, p.at, t.at), greatest(h.created_at, p.at, t.at)
       FROM homeworks h
       JOIN users u ON u.group_id = h.group_id AND u.role = 'student'
       CROSS JOIN LATERAL (
         SELECT count(*) AS total, count(s.task_id) AS solved, max(s.solved_at) AS at
           FROM jsonb_array_elements_text(h.practice) AS task(id)
           LEFT JOIN js_solutions s ON s.user_id = u.id AND s.task_id = task.id
          WHERE task.id IN (SELECT jsonb_array_elements_text($2::text::jsonb))
       ) p
       CROSS JOIN LATERAL (
         SELECT min(r.created_at) AS at FROM typing_results r
          WHERE r.user_id = u.id AND r.created_at >= h.created_at AND r.wpm >= h.typing_wpm
       ) t
      WHERE ${where}
        AND NOT h.need_zip AND NOT h.need_github AND NOT h.need_site AND h.code_tasks = '[]'::jsonb
        AND (p.total > 0 OR h.typing_wpm IS NOT NULL)
        AND p.solved = p.total
        AND (h.typing_wpm IS NULL OR t.at IS NOT NULL)
        AND NOT EXISTS (SELECT 1 FROM homework_submissions x WHERE x.homework_id = h.id AND x.user_id = u.id)
     ON CONFLICT (homework_id, user_id) DO NOTHING
     RETURNING homework_id, user_id`,
    [param, JSON.stringify(ORDER)],
  );
}
