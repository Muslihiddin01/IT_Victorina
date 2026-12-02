// Проверка решения: сравниваем, что вывел код ученика и что вывело эталонное решение
// с теми же данными. Сам запуск кода — в runner.ts (в браузере) или в тестовом скрипте.

import { pick, type Lang, type Task } from "./define";
import type { ErrInfo } from "./errors";
import { stripComments } from "./syntax";

export type Line = { text: string; canon: string };
export type CaseRun = { logs: Line[]; error: ErrInfo | null };
export type CallRun = { value: Line | null; error: ErrInfo | null };
export type Reply = {
  compileError?: ErrInfo;
  cases?: CaseRun[];
  calls?: CallRun[];
  fnMissing?: boolean;
  timeout?: boolean;
};
export type RunRequest = { code: string; names: string[]; cases: unknown[][]; fn?: string; calls?: unknown[][] };

export type Verdict =
  | { ok: true }
  | { ok: false; kind: "timeout" }
  | { ok: false; kind: "error"; error: ErrInfo; caseIndex: number | null; call: number | null }
  | { ok: false; kind: "output"; caseIndex: number; expected: string[]; got: string[]; line: number }
  | { ok: false; kind: "fnMissing" }
  | { ok: false; kind: "return"; call: number; expected: string; got: string }
  | { ok: false; kind: "rule"; message: string }
  | { ok: false; kind: "broken" };

// «Запустить»: код ученика с данными из примера, как есть (функцию тоже не вызываем — только его console.log)
export function runRequest(task: Task | null, code: string): RunRequest {
  return { code, names: task?.inputs ?? [], cases: [task?.cases?.[0] ?? []] };
}

// «Проверить»: все наборы данных и все вызовы функции
export function checkRequest(task: Task, code: string): RunRequest {
  return { code, names: task.inputs ?? [], cases: task.cases ?? [[]], fn: task.fn, calls: task.calls };
}

// Пример для условия задачи: что должно получиться на первом наборе данных
export function exampleRequest(task: Task, solution: string): RunRequest {
  return task.fn
    ? { code: solution, names: [], cases: [[]], fn: task.fn, calls: task.calls?.slice(0, 1) ?? [] }
    : { code: solution, names: task.inputs ?? [], cases: [task.cases?.[0] ?? []] };
}

// Вывод — по строкам. Пробелы в конце строк и пустые строки в самом конце не считаются.
export function outputLines(logs: Line[], key: "text" | "canon") {
  const lines = logs.flatMap((log) => log[key].split("\n")).map((line) => line.trimEnd());
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

export function judge(task: Task, lang: Lang, code: string, expected: Reply, actual: Reply): Verdict {
  if (actual.timeout) return { ok: false, kind: "timeout" };
  if (expected.timeout || expected.compileError || !expected.cases) return { ok: false, kind: "broken" };
  if (actual.compileError) return { ok: false, kind: "error", error: actual.compileError, caseIndex: null, call: null };
  const cases = actual.cases ?? [];

  if (task.fn) {
    if (cases[0]?.error) return { ok: false, kind: "error", error: cases[0].error, caseIndex: null, call: null };
    if (actual.fnMissing || !actual.calls) return { ok: false, kind: "fnMissing" };
    const want = expected.calls ?? [];
    for (let i = 0; i < want.length; i++) {
      const got = actual.calls[i];
      if (got?.error) return { ok: false, kind: "error", error: got.error, caseIndex: null, call: i };
      if (want[i].value?.canon !== got?.value?.canon) {
        return { ok: false, kind: "return", call: i, expected: want[i].value?.text ?? "", got: got?.value?.text ?? "" };
      }
    }
  } else {
    for (let i = 0; i < expected.cases.length; i++) {
      const run = cases[i];
      if (!run) return { ok: false, kind: "broken" };
      if (run.error) return { ok: false, kind: "error", error: run.error, caseIndex: i, call: null };
      const want = outputLines(expected.cases[i].logs, "canon");
      const got = outputLines(run.logs, "canon");
      let line = 0;
      while (line < want.length && line < got.length && want[line] === got[line]) line++;
      if (line < want.length || line < got.length) {
        return {
          ok: false,
          kind: "output",
          caseIndex: i,
          expected: outputLines(expected.cases[i].logs, "text"),
          got: outputLines(run.logs, "text"),
          line,
        };
      }
    }
  }

  // Ответ верный — осталось проверить, решено ли так, как просили
  const clean = stripComments(code);
  for (const rule of task.forbid ?? []) {
    if (rule.pattern.test(clean)) return { ok: false, kind: "rule", message: pick(rule.message, lang) };
  }
  for (const rule of task.require ?? []) {
    if (!rule.pattern.test(clean)) return { ok: false, kind: "rule", message: pick(rule.message, lang) };
  }
  return { ok: true };
}

// Значения из «Дано» так, как их пишут в коде: строки в кавычках, массивы и объекты
export function formatValue(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(formatValue).join(", ")}]`;
  if (value && typeof value === "object") {
    const fields = Object.entries(value).map(([key, v]) => `${key}: ${formatValue(v)}`);
    return fields.length ? `{ ${fields.join(", ")} }` : "{}";
  }
  return String(value);
}
