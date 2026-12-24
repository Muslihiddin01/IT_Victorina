// Практика Python: темы, объяснения и задачи (на русском и таджикском). Устроена как практика JavaScript:
// ответ в задаче не хранится — его каждый раз считает эталонное решение.

import type { Topic } from "@/lib/js/define";

import { conditions } from "./topics/conditions";
import { dicts } from "./topics/dicts";
import { functions } from "./topics/functions";
import { input } from "./topics/input";
import { lists } from "./topics/lists";
import { loops } from "./topics/loops";
import { variables } from "./topics/variables";

export const PY_TOPICS: Topic[] = [variables, input, conditions, loops, lists, functions, dicts];
