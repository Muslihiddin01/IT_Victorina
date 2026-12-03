// Переменные, которые ученик создаёт сам в начале кода (`let n = 5;`).
// При проверке сайт подставляет в них другие значения и запускает код ещё раз:
// если ответ написан вручную, а не посчитан из переменных, это сразу видно.

import { tokenize, type Token } from "./syntax";

// Значение так, как его пишут в коде: строки в кавычках, массивы и объекты
export function formatValue(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(formatValue).join(", ")}]`;
  if (value && typeof value === "object") {
    const fields = Object.entries(value).map(([key, v]) => `${key}: ${formatValue(v)}`);
    return fields.length ? `{ ${fields.join(", ")} }` : "{}";
  }
  return String(value);
}

const significant = (token: Token | undefined) => !!token && token.kind !== "space" && token.kind !== "comment";
const isPunct = (token: Token | undefined, text: string) => token?.kind === "punct" && token.text === text;
// Знаки, после которых (или перед которыми) выражение продолжается на следующей строке
const OPERATORS = ".+-*/%?:&|=<>^!";

// Где в коде значение переменной `name`: `let name = <значение>`. Ищем первое объявление через let, const или var
// (и `let a = 1, b = 2`). Нет объявления или у него нет значения — null.
export function findDeclaration(code: string, name: string): { start: number; end: number } | null {
  const tokens = tokenize(code);
  const offsets: number[] = [];
  let pos = 0;
  for (const token of tokens) {
    offsets.push(pos);
    pos += token.text.length;
  }
  const next = (i: number) => {
    let j = i + 1;
    while (j < tokens.length && !significant(tokens[j])) j++;
    return j;
  };

  // Конец значения: точка с запятой, запятая или закрывающая скобка вне скобок значения,
  // или перенос строки, если выражение на нём не продолжается (`let a = 5 +` ↵ `3` — продолжается)
  const valueEnd = (first: number) => {
    let depth = 0;
    let last = -1;
    for (let j = first; j < tokens.length; j++) {
      const token = tokens[j];
      if (token.kind === "comment") continue;
      if (token.kind === "space") {
        if (depth > 0 || last < 0 || !token.text.includes("\n")) continue;
        const before = tokens[last];
        const after = tokens[next(j)];
        const doubled = after && tokens[next(j) + 1]?.text === after.text && (after.text === "+" || after.text === "-");
        const continues =
          (before.kind === "punct" && OPERATORS.includes(before.text) && before.text !== "!") ||
          (after?.kind === "punct" && OPERATORS.includes(after.text) && after.text !== "!" && !doubled);
        if (!continues) break;
        continue;
      }
      if (token.kind === "punct") {
        if ("([{".includes(token.text)) depth++;
        else if (")]}".includes(token.text)) {
          if (depth === 0) break;
          depth--;
        } else if (depth === 0 && (token.text === ";" || token.text === ",")) break;
      }
      last = j;
    }
    return last;
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.kind !== "keyword" || !["let", "const", "var"].includes(token.text)) continue;
    let j = next(i);
    while (tokens[j]?.kind === "name") {
      const declared = tokens[j].text;
      const eq = next(j);
      if (!isPunct(tokens[eq], "=") || isPunct(tokens[eq + 1], "=")) {
        if (declared === name) return null; // `let n;` — без значения
        if (isPunct(tokens[eq], ",")) {
          j = next(eq);
          continue;
        }
        break;
      }
      const first = next(eq);
      const last = valueEnd(first);
      if (last < first) break;
      if (declared === name) return { start: offsets[first], end: offsets[last] + tokens[last].text.length };
      const after = next(last);
      if (!isPunct(tokens[after], ",")) break;
      j = next(after);
    }
  }
  return null;
}

// Код ученика с другими значениями его переменных. Переносы строк внутри старого значения сохраняются,
// чтобы номера строк в ошибках остались прежними.
export function withValues(code: string, names: string[], values: unknown[]) {
  const spots = names
    .map((name, i) => ({ place: findDeclaration(code, name), value: values[i] }))
    .filter((spot) => spot.place !== null)
    .sort((a, b) => b.place!.start - a.place!.start);
  let result = code;
  for (const { place, value } of spots) {
    const old = result.slice(place!.start, place!.end);
    const breaks = old.split("\n").length - 1;
    result = result.slice(0, place!.start) + formatValue(value) + "\n".repeat(breaks) + result.slice(place!.end);
  }
  return result;
}
