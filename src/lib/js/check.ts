// Проверка решения: сравниваем, что вывел код ученика и что вывело эталонное решение
// с теми же значениями переменных. Сам запуск кода — в runner.ts (в браузере) или в тестовом скрипте.

import { pick, type Lang, type Task } from "./define";
import type { ErrInfo } from "./errors";
import { codeForRules } from "./syntax";
import { findDeclaration, formatValue, withValues } from "./vars";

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
// codes — один и тот же код с разными значениями переменных: каждый запускается отдельно
export type RunRequest = { codes: string[]; fn?: string; calls?: unknown[][] };

export type Verdict =
  | { ok: true }
  | { ok: false; kind: "timeout" }
  | { ok: false; kind: "missing"; name: string; value: string }
  | { ok: false; kind: "error"; error: ErrInfo; caseIndex: number | null; call: number | null }
  | { ok: false; kind: "output"; caseIndex: number; expected: string[]; got: string[]; line: number }
  | { ok: false; kind: "fnMissing" }
  | { ok: false; kind: "return"; call: number; expected: string; got: string }
  | { ok: false; kind: "rule"; message: string }
  | { ok: false; kind: "broken" };

// Наборы значений переменных; у задачи без переменных — один пустой
function valueSets(task: Task) {
  return task.vars?.length && task.cases?.length ? task.cases : [[]];
}

// Эталон целиком: сначала переменные с нужными значениями — так, как их создал бы ученик
function reference(task: Task, solution: string, values: unknown[]) {
  const vars = task.vars ?? [];
  if (!vars.length) return solution;
  return vars.map((name, i) => `let ${name} = ${formatValue(values[i])};`).join("\n") + "\n" + solution;
}

// «Запустить»: код как есть (функцию тоже не вызываем — только его console.log)
export function runRequest(code: string): RunRequest {
  return { codes: [code] };
}

// «Проверить»: код ученика как есть, а потом — с другими значениями его переменных
export function checkRequest(task: Task, code: string): RunRequest {
  const others = valueSets(task)
    .slice(1)
    .map((values) => withValues(code, task.vars ?? [], values));
  return { codes: [code, ...others], fn: task.fn, calls: task.calls };
}

// Что должно получиться при «Проверить»: эталон с теми же наборами значений
export function expectedRequest(task: Task, solution: string): RunRequest {
  return { codes: valueSets(task).map((values) => reference(task, solution, values)), fn: task.fn, calls: task.calls };
}

// Пример для условия задачи: что должно получиться со значениями из условия
export function exampleRequest(task: Task, solution: string): RunRequest {
  const code = reference(task, solution, valueSets(task)[0]);
  return task.fn ? { codes: [code], fn: task.fn, calls: task.calls?.slice(0, 1) ?? [] } : { codes: [code] };
}

// Значения переменных в наборе с этим номером: «n = -3, m = 7»
export function valuesText(task: Task, index: number) {
  return (task.vars ?? []).map((name, i) => `${name} = ${formatValue(task.cases?.[index]?.[i])}`).join(", ");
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

  // Переменные из условия ученик создаёт сам: без них не подставить другие значения
  const vars = task.vars ?? [];
  const missing = vars.findIndex((name) => !findDeclaration(code, name));
  if (missing !== -1) {
    return { ok: false, kind: "missing", name: vars[missing], value: formatValue(task.cases?.[0]?.[missing]) };
  }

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
  const clean = codeForRules(code);
  for (const rule of task.forbid ?? []) {
    if (rule.pattern.test(clean)) return { ok: false, kind: "rule", message: pick(rule.message, lang) };
  }
  for (const rule of task.require ?? []) {
    if (!rule.pattern.test(clean)) return { ok: false, kind: "rule", message: pick(rule.message, lang) };
  }
  return { ok: true };
}
