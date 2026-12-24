// Разбор кода ученика на куски: строки, комментарии, слова, числа, скобки.
// Нужен для подсветки в редакторе, для поиска незакрытых скобок и чтобы требования к коду
// («используй цикл») не обманывались словом в комментарии.

export type TokenKind = "comment" | "string" | "number" | "keyword" | "literal" | "builtin" | "name" | "punct" | "space";
export type Token = { kind: TokenKind; text: string; line: number };

const KEYWORDS = new Set([
  "let",
  "const",
  "var",
  "if",
  "else",
  "for",
  "while",
  "do",
  "of",
  "in",
  "function",
  "return",
  "break",
  "continue",
  "new",
  "switch",
  "case",
  "default",
  "typeof",
  "class",
  "this",
  "try",
  "catch",
  "throw",
]);
const LITERALS = new Set(["true", "false", "null", "undefined", "NaN", "Infinity"]);
const BUILTINS = new Set(["console", "Math", "Number", "String", "Array", "Object", "JSON", "Boolean", "parseInt"]);

// Python — подсветка и требования к коду
export type CodeLang = "js" | "python";
const PY_KEYWORDS = new Set([
  "if", "elif", "else", "for", "while", "in", "not", "and", "or", "def", "return", "break", "continue", "pass",
  "import", "from", "as", "class", "try", "except", "finally", "raise", "with", "lambda", "global", "is",
]);
const PY_LITERALS = new Set(["True", "False", "None"]);
const PY_BUILTINS = new Set(["print", "input", "int", "float", "str", "len", "range", "list", "dict", "round", "abs", "sum", "min", "max", "sorted", "enumerate", "type", "bool", "set", "tuple"]);

export function tokenize(code: string, lang: CodeLang = "js"): Token[] {
  const py = lang === "python";
  const keywords = py ? PY_KEYWORDS : KEYWORDS;
  const literals = py ? PY_LITERALS : LITERALS;
  const builtins = py ? PY_BUILTINS : BUILTINS;
  const tokens: Token[] = [];
  let line = 1;
  let i = 0;
  const push = (kind: TokenKind, end: number) => {
    const text = code.slice(i, end);
    tokens.push({ kind, text, line });
    for (const ch of text) if (ch === "\n") line++;
    i = end;
  };

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    if (py && ch === "#") {
      const end = code.indexOf("\n", i);
      push("comment", end === -1 ? code.length : end);
    } else if (!py && ch === "/" && next === "/") {
      const end = code.indexOf("\n", i);
      push("comment", end === -1 ? code.length : end);
    } else if (!py && ch === "/" && next === "*") {
      const end = code.indexOf("*/", i + 2);
      push("comment", end === -1 ? code.length : end + 2);
    } else if (ch === '"' || ch === "'" || ch === "`") {
      // Обычная строка заканчивается на своей кавычке или на конце строки (тогда она не закрыта)
      let j = i + 1;
      while (j < code.length && code[j] !== ch) {
        if (code[j] === "\\") j++;
        else if (code[j] === "\n" && ch !== "`") break;
        j++;
      }
      push("string", Math.min(code.length, code[j] === ch ? j + 1 : j));
    } else if (/\s/.test(ch)) {
      let j = i;
      while (j < code.length && /\s/.test(code[j])) j++;
      push("space", j);
    } else if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(next ?? ""))) {
      let j = i;
      while (j < code.length && /[0-9a-zA-Z._]/.test(code[j])) j++;
      push("number", j);
    } else if (/[A-Za-z_$Ѐ-ӿ]/.test(ch)) {
      let j = i;
      while (j < code.length && /[\w$Ѐ-ӿ]/.test(code[j])) j++;
      const word = code.slice(i, j);
      push(keywords.has(word) ? "keyword" : literals.has(word) ? "literal" : builtins.has(word) ? "builtin" : "name", j);
    } else {
      push("punct", i + 1);
    }
  }
  return tokens;
}

const isPunct = (token: Token | undefined, text: string) => token?.kind === "punct" && token.text === text;

// Код для проверки требований к решению («выведи через console.log(name)»): без комментариев и без пробелов
// перед скобкой и вокруг точки. Для JavaScript `console.log ()` и `student . name` — то же самое,
// что `console.log()` и `student.name`, поэтому и проверка не должна их различать.
export function codeForRules(code: string, lang: CodeLang = "js") {
  // Комментарий превращается в пробелы: «// for» в комментарии не считается циклом, а слова вокруг не склеиваются
  const tokens = tokenize(code, lang).map((token): Token =>
    token.kind === "comment" ? { ...token, kind: "space", text: token.text.replace(/[^\n]/g, " ") } : token,
  );
  return tokens
    .map((token, i) => {
      if (token.kind !== "space") return token.text;
      const next = tokens[i + 1];
      if (isPunct(next, "(") || isPunct(next, ".") || isPunct(tokens[i - 1], ".")) return "";
      return token.text;
    })
    .join("");
}

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSERS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

export type BracketProblem =
  | { kind: "unclosed"; char: string; line: number } // открыли и не закрыли
  | { kind: "extra"; char: string; line: number } // закрыли лишнюю или не ту
  | { kind: "quote"; line: number }; // кавычка не закрыта

// Первая проблема со скобками и кавычками — подсказка к синтаксической ошибке
export function findBracketProblem(code: string): BracketProblem | null {
  const stack: { char: string; line: number }[] = [];
  for (const token of tokenize(code)) {
    if (token.kind === "string") {
      const quote = token.text[0];
      if (token.text.length < 2 || token.text[token.text.length - 1] !== quote) return { kind: "quote", line: token.line };
      continue;
    }
    if (token.kind !== "punct") continue;
    if (PAIRS[token.text]) stack.push({ char: token.text, line: token.line });
    else if (CLOSERS[token.text]) {
      const open = stack.pop();
      if (!open) return { kind: "extra", char: token.text, line: token.line };
      if (open.char !== CLOSERS[token.text]) return { kind: "unclosed", char: open.char, line: open.line };
    }
  }
  const open = stack.pop();
  return open ? { kind: "unclosed", char: open.char, line: open.line } : null;
}
