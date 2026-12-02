// Ошибки JavaScript простыми словами (по-русски и по-таджикски).
// Браузеры пишут их по-разному: Chrome, Firefox и Safari — поэтому для каждой ошибки несколько вариантов.

import type { L, Lang } from "./define";
import { findBracketProblem } from "./syntax";

export type ErrInfo = { name: string; message: string; line: number | null };

type Explain = (m: RegExpMatchArray, inputs: string[]) => L;

const RULES: [RegExp, Explain][] = [
  [
    /^(?:(\S+) is not defined|Can't find variable: (\S+))$/,
    (m) => {
      const name = m[1] ?? m[2];
      return {
        ru: `Переменная \`${name}\` не найдена. Может, опечатка в имени или её забыли создать?`,
        tj: `Тағйирёбандаи \`${name}\` ёфт нашуд. Шояд дар ном хато ҳаст ё онро сохтанро фаромӯш кардӣ?`,
      };
    },
  ],
  [
    /^(?:Identifier '(.+)' has already been declared|redeclaration of (?:let|const|var|formal parameter) (\S+)|Cannot declare a (?:let|const) variable twice: '(.+)'\.?)$/,
    (m, inputs) => {
      const name = m[1] ?? m[2] ?? m[3];
      return inputs.includes(name)
        ? {
            ru: `Переменная \`${name}\` уже дана сайтом (смотри «Дано»). Не создавай её через \`let\`, просто используй.`,
            tj: `Тағйирёбандаи \`${name}\`-ро сайт аллакай додааст («Дода шудааст»-ро бин). Онро бо \`let\` насоз, танҳо истифода бар.`,
          }
        : {
            ru: `Переменная \`${name}\` уже создана. Второй раз \`let\` не нужен — пиши просто \`${name} = ...\``,
            tj: `Тағйирёбандаи \`${name}\` аллакай сохта шудааст. Бори дуюм \`let\` лозим нест — танҳо \`${name} = ...\` навис.`,
          };
    },
  ],
  [
    /^(?:Assignment to constant variable\.|invalid assignment to const .+|Attempted to assign to readonly property\.)$/,
    () => ({
      ru: "Константу (`const`) менять нельзя. Если значение должно меняться — создай переменную через `let`.",
      tj: "Доимиро (`const`) иваз кардан мумкин нест. Агар қимат бояд иваз шавад — тағйирёбандаро бо `let` соз.",
    }),
  ],
  [
    /^Missing initializer in const declaration$|^missing = in const declaration$/,
    () => ({
      ru: "Константе нужно сразу дать значение: `const x = 5;`",
      tj: "Ба доимӣ бояд фавран қимат диҳӣ: `const x = 5;`",
    }),
  ],
  [
    /^Cannot access '(.+)' before initialization$|^can't access lexical declaration '(.+)' before initialization$/,
    (m) => {
      const name = m[1] ?? m[2];
      return {
        ru: `Переменную \`${name}\` используют раньше, чем она создана. Перенеси \`let ${name}\` выше.`,
        tj: `Тағйирёбандаи \`${name}\` пеш аз сохта шуданаш истифода шудааст. \`let ${name}\`-ро болотар гузор.`,
      };
    },
  ],
  [
    /^Cannot (?:read|set) propert(?:y|ies) of (undefined|null)(?: \((?:reading|setting) '(.+)'\))?|^(\S+) is (undefined|null)$|^(undefined|null) is not an object/,
    (m) => {
      const empty = m[1] ?? m[4] ?? m[5];
      const field = m[2] ? ` \`.${m[2]}\`` : "";
      return {
        ru: `Попытка взять${field || " поле"} у \`${empty}\` — там нет значения. Проверь номер элемента или имя поля.`,
        tj: `Кӯшиши гирифтани${field || " майдон"} аз \`${empty}\` — дар он ҷо қимат нест. Рақами элемент ё номи майдонро санҷ.`,
      };
    },
  ],
  [
    /^(.+) is not a function(?:\..*)?$/,
    (m) => ({
      ru: `\`${m[1]}\` — не функция. Проверь, правильно ли написано имя (например, \`console.log\`).`,
      tj: `\`${m[1]}\` функсия нест. Санҷ, ки ном дуруст навишта шудааст (масалан, \`console.log\`).`,
    }),
  ],
  [
    /^(.+) is not iterable$/,
    (m) => ({
      ru: `\`${m[1]}\` нельзя перебрать циклом \`for...of\` — это не массив.`,
      tj: `\`${m[1]}\`-ро бо даври \`for...of\` аз назар гузаронидан мумкин нест — ин массив нест.`,
    }),
  ],
  [
    /^Maximum call stack size exceeded$|^too much recursion$/,
    () => ({
      ru: "Функция вызывает сама себя без конца.",
      tj: "Функсия худашро бепоён даъват мекунад.",
    }),
  ],
  [
    /^missing \) after argument list$|^missing \) after formal parameters$/,
    () => ({
      ru: "Не хватает закрывающей скобки `)` — или пропущена запятая между значениями.",
      tj: "Қавси пӯшандаи `)` намерасад — ё байни қиматҳо вергул нест.",
    }),
  ],
  [
    /^Unexpected end of input$|^expected expression, got end of script$|^missing \} .*$|^Unexpected end of script$/,
    () => ({
      ru: "Код закончился раньше времени — скорее всего, не хватает закрывающей скобки `}` или `)`.",
      tj: "Код барвақт тамом шуд — эҳтимол, қавси пӯшандаи `}` ё `)` намерасад.",
    }),
  ],
  [
    /^Invalid or unexpected token$|^unterminated string literal$|^illegal character.*$|^'.*' string literal contains an unescaped line break$/,
    () => ({
      ru: "Непонятный символ в коде. Может, не закрыта кавычка или вместо обычных кавычек `\"` стоят «ёлочки»?",
      tj: "Дар код аломати нофаҳмо ҳаст. Шояд нохунак пӯшида нашудааст ё ба ҷои нохунаки оддии `\"` «»-ро навиштаӣ?",
    }),
  ],
  [
    /^Unexpected token '?(.+?)'?$|^expected expression, got '(.+)'$|^unexpected token: '?(.+?)'?$/,
    (m) => {
      const token = m[1] ?? m[2] ?? m[3];
      return {
        ru: `Неожиданный символ \`${token}\`. Возможно, лишняя или пропущенная скобка, запятая или кавычка рядом с ним.`,
        tj: `Аломати ғайричашмдошт \`${token}\`. Шояд дар наздикии он қавс, вергул ё нохунак зиёдатӣ аст ё намерасад.`,
      };
    },
  ],
  [
    /^Unexpected identifier(?: '(.+)')?$|^unexpected identifier$/,
    (m) => ({
      ru: `Неожиданное слово${m[1] ? ` \`${m[1]}\`` : ""}. Может, перед ним пропущены запятая, скобка, \`+\` или кавычка?`,
      tj: `Калимаи ғайричашмдошт${m[1] ? ` \`${m[1]}\`` : ""}. Шояд пеш аз он вергул, қавс, \`+\` ё нохунак намерасад?`,
    }),
  ],
  [
    /^Unexpected string$/,
    () => ({
      ru: "Неожиданная строка. Может, перед ней пропущен `+` или запятая?",
      tj: "Сатри ғайричашмдошт. Шояд пеш аз он `+` ё вергул намерасад?",
    }),
  ],
  [
    /^Unexpected number$/,
    () => ({
      ru: "Неожиданное число. Может, перед ним пропущен знак действия или запятая?",
      tj: "Адади ғайричашмдошт. Шояд пеш аз он аломати амал ё вергул намерасад?",
    }),
  ],
  [
    /^Invalid left-hand side in assignment$|^invalid assignment left-hand side$|^Left side of assignment is not a reference\.$/,
    () => ({
      ru: "Слева от `=` должна быть переменная. Если хотел сравнить — используй `===`.",
      tj: "Дар тарафи чапи `=` бояд тағйирёбанда бошад. Агар муқоиса кардан хостӣ — `===`-ро истифода бар.",
    }),
  ],
  [
    /^prompt\(\) is not available here$/,
    () => ({
      ru: "`prompt` здесь не работает: данные уже лежат в переменных из «Дано».",
      tj: "`prompt` дар ин ҷо кор намекунад: маълумот аллакай дар тағйирёбандаҳои «Дода шудааст» ҳаст.",
    }),
  ],
];

// Объяснение ошибки. Для ошибки в написании, если нашлась незакрытая скобка или кавычка, — где она.
export function explainError(error: ErrInfo, code: string, inputs: string[], lang: Lang) {
  if (error.name === "Overflow") {
    return {
      text:
        lang === "tj"
          ? "Натиҷа хеле зиёд аст — код баъд аз 1000 сатр қатъ карда шуд. Шояд давр тамом намешавад?"
          : "Слишком много вывода — код остановлен после 1000 строк. Может, цикл не заканчивается?",
      line: null,
      original: "",
    };
  }
  const message = error.message.trim();
  let text = "";
  for (const [pattern, explain] of RULES) {
    const match = message.match(pattern);
    if (match) {
      text = explain(match, inputs)[lang];
      break;
    }
  }
  let line = error.line;
  // Номер за пределами кода ученика — это строка самого запускателя (например, у prompt): не показываем
  if (line !== null && line > code.split("\n").length) line = null;
  if (error.name === "SyntaxError") {
    const problem = findBracketProblem(code);
    if (problem) {
      line = problem.line; // номер строки показывается рядом с текстом, в самом тексте его не повторяем
      const hint =
        problem.kind === "quote"
          ? { ru: "Кавычка не закрыта.", tj: "Нохунак пӯшида нашудааст." }
          : problem.kind === "unclosed"
            ? {
                ru: `Скобка \`${problem.char}\` не закрыта.`,
                tj: `Қавси \`${problem.char}\` пӯшида нашудааст.`,
              }
            : {
                ru: `Лишняя скобка \`${problem.char}\`.`,
                tj: `Қавси зиёдатӣ: \`${problem.char}\`.`,
              };
      text = hint[lang]; // точное место понятнее общего «неожиданный символ»
    }
    if (!text) {
      text =
        lang === "tj"
          ? "Дар навишти код хато ҳаст: компютер онро фаҳмида натавонист."
          : "Ошибка в написании кода: компьютер не смог его понять.";
    }
  }
  return { text, line, original: `${error.name}: ${message}` };
}
