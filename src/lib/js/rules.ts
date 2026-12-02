import type { Rule } from "./define";

// Общие требования к коду. Комментарии перед проверкой убираются — «// for» в комментарии не считается.

export const USE_IF: Rule = {
  pattern: /\bif\s*\(/,
  message: { ru: "Реши через `if`.", tj: "Бо `if` ҳал кун." },
};

export const USE_LOOP: Rule = {
  pattern: /\b(for|while)\s*\(/,
  message: { ru: "Реши с помощью цикла `for` или `while`.", tj: "Бо ёрии даври `for` ё `while` ҳал кун." },
};

export const NO_MATH_MAX: Rule = {
  pattern: /Math\s*\.\s*max/,
  message: {
    ru: "Здесь без `Math.max`: сравни числа сам через `if`.",
    tj: "Дар ин ҷо бе `Math.max`: ададҳоро худат бо `if` муқоиса кун.",
  },
};
