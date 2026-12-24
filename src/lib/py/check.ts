// Проверка решений на Python: какие запуски нужны и как их сравнить. Сравнение — общее с JavaScript (js/check.ts).

import { judge, valueSets, type Reply } from "@/lib/js/check";
import type { Lang, Task } from "@/lib/js/define";
import { codeForRules } from "@/lib/js/syntax";

import type { PyRequest } from "./runner";

// Значение так, как его пишут в Python
export function formatPy(value: unknown): string {
  if (value === true) return "True";
  if (value === false) return "False";
  if (value === null || value === undefined) return "None";
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(formatPy).join(", ")}]`;
  if (typeof value === "object") {
    return `{${Object.entries(value)
      .map(([key, item]) => `${JSON.stringify(key)}: ${formatPy(item)}`)
      .join(", ")}}`;
  }
  return String(value);
}

type Case = PyRequest["codes"][number];

// Сколько раз запускать: по наборам значений переменных или по наборам ввода
function caseCount(task: Task) {
  return task.inputs?.length ?? valueSets(task).length;
}

// Эталон целиком: сначала переменные с нужными значениями — так, как их создал бы ученик
function reference(task: Task, solution: string, index: number): Case {
  const values = valueSets(task)[task.inputs ? 0 : index];
  const head = (task.vars ?? []).map((name, i) => `${name} = ${formatPy(values[i])}\n`).join("");
  return { code: head + solution, input: task.inputs?.[index] };
}

const indexes = (task: Task) => Array.from({ length: caseCount(task) }, (_, i) => i);

export function pyExpected(task: Task, solution: string): PyRequest {
  return { codes: indexes(task).map((i) => reference(task, solution, i)), fn: task.fn, calls: task.calls };
}

export function pyExample(task: Task, solution: string): PyRequest {
  return { codes: [reference(task, solution, 0)], fn: task.fn, calls: task.calls?.slice(0, 1) };
}

// Код ученика как есть, а потом — с другими значениями его переменных или с другим вводом
export function pyCheck(task: Task, code: string): PyRequest {
  const vars = task.vars ?? [];
  return {
    codes: indexes(task).map((i) => ({
      code,
      input: task.inputs?.[i],
      values:
        i > 0 && !task.inputs ? Object.fromEntries(vars.map((name, k) => [name, task.cases?.[i]?.[k]])) : undefined,
    })),
    vars,
    fn: task.fn,
    calls: task.calls,
  };
}

export function judgePy(task: Task, lang: Lang, code: string, expected: Reply, actual: Reply) {
  return judge(task, lang, code, expected, actual, {
    missing: () => {
      const index = (task.vars ?? []).indexOf(actual.missing ?? "");
      return index === -1 ? null : { name: actual.missing!, value: formatPy(task.cases?.[0]?.[index]) };
    },
    clean: codeForRules(code, "python"),
    shown: "canon",
  });
}
