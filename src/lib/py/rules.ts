import type { L, Rule } from "@/lib/js/define";

// Общие требования к коду. Комментарии перед проверкой убираются, пробел перед скобкой — тоже.

export const PY_IF: Rule = {
  pattern: /\bif\b/,
  message: { ru: "Реши через `if`.", tj: "Бо `if` ҳал кун." },
};

export const PY_LOOP: Rule = {
  pattern: /\b(for|while)\b/,
  message: { ru: "Реши с помощью цикла `for` или `while`.", tj: "Бо ёрии даври `for` ё `while` ҳал кун." },
};

export const PY_INPUT: Rule = {
  pattern: /\binput\(/,
  message: { ru: "Спроси значение через `input()`.", tj: "Қиматро бо `input()` пурс." },
};

export function without(name: string, instead: L): Rule {
  return {
    pattern: new RegExp(`\\b${name}\\(`),
    message: { ru: `Здесь без \`${name}\`: ${instead.ru}`, tj: `Дар ин ҷо бе \`${name}\`: ${instead.tj}` },
  };
}
