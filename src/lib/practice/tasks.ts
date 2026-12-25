// Все задачи практики — JavaScript и Python вместе: сохранение решений и журнал.

import { TOPICS } from "@/lib/js/course";
import { PY_TOPICS } from "@/lib/py/course";
import { PY_COURSE } from "@/lib/py/lessons";

const TASKS = new Map(
  [...TOPICS, ...PY_TOPICS, ...PY_COURSE].flatMap((topic) => topic.tasks.map((task) => [task.id, { topic, task }] as const)),
);

export function findPracticeTask(id: string) {
  return TASKS.get(id) ?? null;
}
