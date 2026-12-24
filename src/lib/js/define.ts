// Типы задач и помощник c`…` для кода. Отдельный файл: темы импортируют его, а course.ts — темы.

export type Lang = "ru" | "tj";
export type L = { ru: string; tj: string };

// Блок объяснения: абзац текста или пример кода, который можно запустить
// input — что сайт «введёт» вместо ученика, если пример на Python спрашивает через input()
export type Block = { text: L } | { code: string | L; input?: string[] };

export type Rule = { pattern: RegExp; message: L };

export type Task = {
  id: string; // постоянный: по нему хранится, что ученик решил
  title: L;
  text: L; // `код` в обратных кавычках, строки с «- » — список, пустая строка — новый абзац
  // Эталон — без переменных из vars (их сайт добавляет сам): его вывод и есть правильный ответ
  solution: string;
  // Переменные, которые ученик создаёт сам в начале кода (`let n = 5;`). Ничего готового сайт не даёт.
  vars?: string[];
  // Их значения. Первый набор — из условия: с ним код ученика запускается как есть.
  // С остальными сайт подставляет значения в переменные ученика и запускает ещё раз — так ответ,
  // написанный вручную, не пройдёт, а в условиях проверятся все ветки.
  cases?: unknown[][];
  // Python: задача с input() — что сайт «вводит» при каждом запуске (первый набор показан в условии)
  inputs?: string[][];
  fn?: string; // задача на функцию: сравниваем, что она возвращает
  calls?: unknown[][]; // с какими аргументами её вызвать
  require?: Rule[]; // что обязательно должно быть в коде (например, цикл)
  forbid?: Rule[]; // чего быть не должно (например, Math.max)
  words?: Record<string, L>; // {{слово}} в тексте, коде и решении — на языке ученика
  hint?: L;
  // Что нового в этой задаче: 1–2 предложения и маленький пример — с другими значениями, не сам ответ.
  // Показывается над условием; что выведет пример, сайт считает сам, запуская его.
  learn?: { text: L; code: string | L; input?: string[] };
};

export type Topic = {
  id: string;
  title: L;
  short: L;
  intro: Block[];
  tasks: Task[];
};

// Текст на нужном языке с подставленными {{словами}}
export function pick(value: string | L | undefined, lang: Lang, words?: Record<string, L>) {
  if (value === undefined) return "";
  const text = typeof value === "string" ? value : value[lang];
  return text.replace(/\{\{(\w+)\}\}/g, (all, key: string) => words?.[key]?.[lang] ?? all);
}

// Задача на языке ученика: всё, что нужно странице и проверке
export function taskIn(task: Task, lang: Lang) {
  const words = task.words;
  return {
    title: pick(task.title, lang, words),
    text: pick(task.text, lang, words),
    solution: pick(task.solution, lang, words),
    hint: task.hint ? pick(task.hint, lang, words) : "",
    learn: task.learn ? { text: pick(task.learn.text, lang), code: pick(task.learn.code, lang) } : null,
  };
}

// Код примеров пишется с отступами, как в файле. c`…` убирает общий отступ и первую пустую строку.
// \` и \${ внутри — это обычные ` и ${ в коде.
export function c(strings: TemplateStringsArray) {
  const raw = strings.raw.join("").replace(/\\([`$])/g, "$1");
  const lines = raw.replace(/^\n/, "").replace(/\n\s*$/, "").split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  return lines.map((l) => l.slice(indent)).join("\n");
}
