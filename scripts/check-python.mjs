// Проверка всех задач Python (практика и курс) настоящим Python, на двух языках: npm run check:python
// Эталон должен проходить проверку, а пустой код и ответ, напечатанный вручную, — нет.
import { readFileSync } from "node:fs";
import { register } from "node:module";

import { loadPyodide } from "pyodide";

register("./ts-resolve.mjs", import.meta.url);
const { PY_TOPICS } = await import("../src/lib/py/course.ts");
const { PY_COURSE } = await import("../src/lib/py/lessons/index.ts");
const { PY_TYPING, TYPING_PASS } = await import("../src/lib/py/typing.ts");
const { formatPy, judgePy, pyCheck, pyExpected } = await import("../src/lib/py/check.ts");
const { outputLines } = await import("../src/lib/js/check.ts");
const { pick, taskIn } = await import("../src/lib/js/define.ts");

const runner = readFileSync(new URL("../public/py-runner.js", import.meta.url), "utf8");
const python = await loadPyodide();
python.runPython(runner.match(/HARNESS = String\.raw`([\s\S]*?)`;/)[1]);
const handle = python.globals.get("handle");
const run = (request) => JSON.parse(handle(JSON.stringify(request)));

let bad = 0;
let tasks = 0;
const fail = (...text) => {
  bad++;
  console.log("✗", ...text);
};
const ids = new Set();
const only = process.argv.includes("--show");

for (const topic of [...PY_TOPICS, ...PY_COURSE]) {
  if (ids.has(topic.id)) fail("повтор id", topic.id);
  ids.add(topic.id);
  for (const lang of ["ru", "tj"]) {
    for (const block of topic.intro) {
      if (!("code" in block)) continue;
      const reply = run({ codes: [{ code: pick(block.code, lang), input: block.input }] });
      if (reply.compileError || reply.timeout || reply.cases[0].error) fail("пример", topic.id, JSON.stringify(reply));
    }
    for (const task of topic.tasks) {
      if (lang === "ru") {
        tasks++;
        if (ids.has(task.id)) fail("повтор id", task.id);
        ids.add(task.id);
      }
      const { text, solution, learn } = taskIn(task, lang);
      if (!text.trim() || !pick(task.title, lang)) fail("нет текста", task.id, lang);
      if (learn) {
        const reply = run({ codes: [{ code: learn.code, input: task.learn.input }] });
        if (reply.compileError || reply.timeout || reply.cases[0].error) fail("пример задачи", task.id, JSON.stringify(reply));
      }
      const expected = run(pyExpected(task, solution));
      if (expected.compileError || expected.timeout || expected.cases.some((c) => c.error) || expected.calls?.some((c) => c.error)) {
        fail("эталон с ошибкой", task.id, JSON.stringify(expected));
        continue;
      }
      const verdict = (code) => judgePy(task, lang, code, expected, run(pyCheck(task, code)));
      const head = (task.vars ?? []).map((name, i) => `${name} = ${formatPy(task.cases[0][i])}\n`).join("");
      const own = verdict(head + solution);
      if (!own.ok) fail("эталон не прошёл", task.id, lang, JSON.stringify(own));
      if (verdict("").ok) fail("пустой код прошёл", task.id);
      const lines = outputLines(expected.cases[0].logs, "canon");
      if ((task.vars || task.inputs) && verdict(head + lines.map((l) => `print(${JSON.stringify(l)})`).join("\n")).ok) {
        fail("напечатанный ответ прошёл", task.id);
      }
      if (only && lang === "ru") {
        const shown = task.fn ? expected.calls.map((c) => c.value.text) : expected.cases.map((c) => outputLines(c.logs, "canon").join(" | "));
        console.log(task.id, (task.inputs ?? []).map((i) => i.join("⏎")).join(" ;; "), "=>", shown.join(" ;; "));
      }
    }
  }
}
// Консоль: код ждёт ответа на input(), а с ответами доходит до конца
const play = (code, input) => run({ codes: [{ code, input, ask: true, seed: 7 }] });
const consoleCases = [
  // код, ответы, ждёт ли ещё, что на экране
  ['print("a")\nn = input("Имя: ")\nprint("Hi", n)', [], true, "a\nИмя: "],
  ['print("a")\nn = input("Имя: ")\nprint("Hi", n)', ["Ali"], false, "a\nИмя: Ali\nHi Ali\n"],
  ["while True:\n    try:\n        n = int(input())\n        break\n    except:\n        print('no')\nprint(n)", ["x"], true, "x\nno\n"],
  ["while True:\n    try:\n        n = int(input())\n        break\n    except:\n        print('no')\nprint(n)", ["x", "5"], false, "x\nno\n5\n5\n"],
  ["try:\n    input('?')\nfinally:\n    print('end')", [], true, "?"],
];
for (const [code, input, waiting, text] of consoleCases) {
  const [first] = play(code, input).cases;
  if (Boolean(first.waiting) !== waiting || first.error || first.logs[0].text !== text) fail("консоль", code, JSON.stringify(first));
}
const guess = "import random\nprint(random.randint(1, 10**9))\ninput()";
if (!play(guess, ["1"]).cases[0].logs[0].text.startsWith(play(guess, []).cases[0].logs[0].text)) {
  fail("random меняется после ввода");
}
if (!play("while True:\n    pass", []).timeout) fail("бесконечный цикл не остановлен");
// Печатание: код запускается, а правильный ответ — ровно то, что выведет изменённый код
let texts = 0;
for (const topic of PY_TYPING) {
  for (const { id, title, code, input, ask } of topic.tasks) {
    texts++;
    if (ids.has(id) || !id.startsWith("pt-")) fail("id текста", id);
    ids.add(id);
    if (!title.ru || !title.tj || !ask.why.ru || !ask.why.tj) fail("нет перевода", id);
    if (/[^\x20-\x7e\n]/.test(code) || /[ ]\n|\s$/.test(code)) fail("лишние знаки в коде", id);
    if (code.length < 20) fail(`короткий текст: ${TYPING_PASS}% нельзя получить с одной ошибкой`, id);
    if (!ask.change === !ask.input) fail("в вопросе нужно что-то одно: change или input", id);
    if (ask.change && code.split(ask.change[0]).length !== 2) fail("change должен встречаться один раз", id);
    const output = (text, values) => {
      const reply = run({ codes: [{ code: text, input: values }] });
      if (reply.compileError || reply.timeout || reply.cases[0].error) fail("текст с ошибкой", id, JSON.stringify(reply));
      return outputLines(reply.cases?.[0].logs ?? [], "canon"); // без введённых значений
    };
    const now = output(code, input);
    const after = output(ask.change ? code.replace(ask.change[0], () => ask.change[1]) : code, ask.input ?? input);
    const at = ask.was ? now.lastIndexOf(ask.was) : 0;
    if (at === -1) fail("такой строки нет в выводе", id, ask.was);
    const answer = (lines) => (ask.was ? lines[at] : lines.join("\n"));
    if (answer(after) !== ask.options[0]) fail("неверный ответ", id, JSON.stringify(after));
    if (answer(now) === ask.options[0]) fail("изменение ничего не меняет", id);
    if (new Set(ask.options).size !== 3) fail("нужно 3 разных варианта", id);
    if (only) console.log(id, code.length, "зн.", now.join(" | "), "=>", after.join(" | "));
  }
}
// Нагрузка растёт понемногу: сначала только числа, потом только текст, потом вместе — и без sep, end и готовых функций
const codesOf = (topic) => [...topic.intro.map((b) => b.code), ...topic.tasks.flatMap((t) => [t.solution, t.learn?.code])];
const early = [
  ...PY_COURSE.slice(0, 6).map((topic) => [topic.id, codesOf(topic)]),
  ...PY_TYPING.slice(0, 5).map((topic) => [topic.id, topic.tasks.map((task) => task.code)]),
];
if (early[4][0] !== "pc-out" || early[9][0] !== "pt-str") fail("порядок первых уроков изменился: обновите эту проверку");
for (const [id, codes] of early) {
  const text = codes.filter(Boolean).join("\n");
  if (/\b(sep|end)\s*=|\b(abs|max|min|round|pow|float|math)\b/.test(text)) fail("лишняя команда в первых уроках", id);
  const kind = id === "pc-out" || id === "pt-str" ? "text" : id === "pc-text" || id === "pt-out" ? "both" : "number";
  if (kind === "number" && /["']/.test(text)) fail("текст в уроке с числами", id);
  if (kind === "text" && /\d|\bint\b/.test(text)) fail("числа в уроке с текстом", id);
}
const card = readFileSync(new URL("../src/app/(student)/practice/practice.tsx", import.meta.url), "utf8");
const count = PY_COURSE.reduce((sum, topic) => sum + topic.tasks.length, 0);
if (!card.includes(`COURSE_LESSONS = ${PY_COURSE.length};`) || !card.includes(`COURSE_TASKS = ${count};`)) {
  fail(`карточка курса: должно быть ${PY_COURSE.length} уроков и ${count} задач`);
}
if (!card.includes(`TYPING_TEXTS = ${texts};`)) fail(`карточка печатания: должно быть ${texts} текстов`);
console.log(`Текстов для печатания: ${texts}`);
console.log(`Задач: ${tasks} (в курсе ${count}), ошибок: ${bad}`);
process.exit(bad ? 1 : 0);
