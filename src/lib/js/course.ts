// Практика JavaScript: темы, объяснения и задачи (на русском и таджикском).
// Проверка идёт в браузере ученика: его код и эталонное решение запускаются с одними и теми же данными,
// и их вывод сравнивается. Поэтому ответ в задаче не хранится — его каждый раз считает решение.

import { arrays } from "./topics/arrays";
import { conditions } from "./topics/conditions";
import { functions } from "./topics/functions";
import { loops } from "./topics/loops";
import { numbers } from "./topics/numbers";
import { objects } from "./topics/objects";
import { variables } from "./topics/variables";

import type { Topic } from "./define";

export type { Block, L, Lang, Rule, Task, Topic } from "./define";
export { pick, taskIn } from "./define";

export const TOPICS: Topic[] = [variables, numbers, conditions, loops, functions, arrays, objects];

export const TASK_COUNT = TOPICS.reduce((sum, topic) => sum + topic.tasks.length, 0);

const TASKS = new Map(TOPICS.flatMap((topic) => topic.tasks.map((task) => [task.id, { topic, task }] as const)));

export function findTask(id: string) {
  return TASKS.get(id) ?? null;
}

export function findTopic(id: string | null) {
  return TOPICS.find((topic) => topic.id === id) ?? null;
}
