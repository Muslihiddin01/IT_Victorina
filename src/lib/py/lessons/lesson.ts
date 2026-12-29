// Курс «Python с нуля»: много коротких задач подряд, ввод → вывод. Короткая запись, чтобы уроки легко читались.

import type { Block, L, Rule, Task, Topic } from "@/lib/js/define";

type Options = Pick<Task, "fn" | "calls" | "vars" | "cases" | "require" | "forbid"> & {
  id?: string; // у задачи, которая переехала из другого урока или стоит не на своём номере: старый id
  learn?: [ru: string, tj: string, code: string, input?: string[]];
  hint?: [ru: string, tj: string];
};

// Название, условие (на двух языках), эталон и ввод: каждая строка массива — один запуск,
// внутри неё ответы на input() через \n. Первый запуск ученик видит в условии.
export type Row = [
  title: [ru: string, tj: string],
  text: [ru: string, tj: string],
  solution: string,
  runs?: string[],
  options?: Options,
];

const both = ([ru, tj]: [string, string]): L => ({ ru, tj });

export const say = (ru: string, tj: string): Block => ({ text: { ru, tj } });
export const code = (text: string, input?: string[]): Block => ({ code: text, input });

// Номер задачи входит в её id, по нему хранятся решения: новые задачи добавляйте только в конец урока.
// Если задачу надо переставить, запишите её старый id в options.id.
export function lesson(
  id: string,
  title: [string, string],
  short: [string, string],
  intro: Block[],
  rows: Row[],
  common: { require?: Rule[]; forbid?: Rule[] } = {},
): Topic {
  return {
    id,
    title: both(title),
    short: both(short),
    intro,
    tasks: rows.map(([name, text, solution, runs, options = {}], i) => {
      const { id: ownId, learn, hint, ...rest } = options;
      return {
        id: ownId ?? `${id}-${i + 1}`,
        title: both(name),
        text: both(text),
        solution,
        inputs: runs?.map((run) => run.split("\n")),
        ...common,
        ...rest,
        hint: hint && both(hint),
        learn: learn && { text: both([learn[0], learn[1]]), code: learn[2], input: learn[3] },
      };
    }),
  };
}
