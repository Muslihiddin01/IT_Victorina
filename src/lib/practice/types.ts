// Практика кода: чем JavaScript и Python отличаются для страницы. Сами страницы — в components/code-practice.

import type { Reply, Verdict } from "@/lib/js/check";
import type { L, Lang, Task, Topic } from "@/lib/js/define";
import type { ErrInfo } from "@/lib/js/errors";
import type { CodeLang } from "@/lib/js/syntax";

export type Practice = {
  id: "js" | "py" | "course";
  path: "/js" | "/py" | "/py/course";
  code: CodeLang;
  title: string | L;
  lead: L;
  placeholder: L;
  topics: Topic[];
  empty: string; // что возвращает функция без return
  // Как показать вывод эталона: у Python — только print, без вопросов input
  shown: "text" | "canon";
  format: (value: unknown) => string; // значение так, как его пишут в коде
  declare: (name: string, value: string) => string; // как создать переменную
  warmUp: () => void;
  // Загружается ли ещё запуск кода (Python большой); у JavaScript — всегда готов
  useLoadState: () => "ready" | "loading" | "failed";
  run: (code: string, input?: string[]) => Promise<Reply>;
  // «Запустить» с консолью: на input() отвечает сам ученик, answers — что он уже ввёл
  play: (code: string, answers: string[], seed: number) => Promise<Reply>;
  example: (task: Task, solution: string) => Promise<Reply>; // что должно получиться со значениями из условия
  check: (task: Task, solution: string, code: string, lang: Lang) => Promise<{ reply: Reply; verdict: Verdict }>;
  explain: (error: ErrInfo, code: string, lang: Lang) => { text: string; line: number | null; original: string };
};
