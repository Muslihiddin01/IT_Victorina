// Запуск кода ученика (практика JavaScript). Работает в отдельном потоке (Web Worker):
// бесконечный цикл не повесит страницу — сайт просто остановит этот поток через 3 секунды.
//
// Запрос:  { codes, fn?, calls? }
//   codes — код ученика: как есть и с другими значениями его переменных; каждый запускается отдельно.
//   fn/calls — для задач на функции: имя функции и с какими аргументами её вызвать.
// Ответ:   { compileError } или { cases: [{ logs, error }], calls?: [{ value, error }], fnMissing? }
// Строка вывода — { text, canon }: text — как показать, canon — для сравнения (ключи объектов по алфавиту).

"use strict";

var MAX_LINES = 1000; // больше строк — скорее всего, бесконечный вывод
var MAX_TEXT = 5000; // одна строка вывода не длиннее

// Как console.log показывает значения. Строка сама по себе — без кавычек, внутри массива — в кавычках.
function show(value, canon, depth, seen) {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") return Object.is(value, -0) ? "0" : String(value);
  if (typeof value === "bigint") return value + "n";
  if (value === undefined) return "undefined";
  if (value === null) return "null";
  if (typeof value === "boolean" || typeof value === "symbol") return value.toString();
  if (typeof value === "function") return value.name ? "[Function: " + value.name + "]" : "[Function]";
  if (seen.indexOf(value) >= 0) return "[Circular]";
  if (depth > 6) return Array.isArray(value) ? "[...]" : "{...}";
  seen.push(value);
  var out;
  try {
    if (Array.isArray(value)) {
      var items = [];
      for (var i = 0; i < value.length && i < 200; i++) items.push(show(value[i], canon, depth + 1, seen));
      if (value.length > 200) items.push("...");
      out = "[" + items.join(", ") + "]";
    } else if (value instanceof Map) {
      var pairs = [];
      value.forEach(function (v, k) {
        pairs.push(show(k, canon, depth + 1, seen) + " => " + show(v, canon, depth + 1, seen));
      });
      out = "Map(" + value.size + ") {" + (pairs.length ? " " + pairs.join(", ") + " " : "") + "}";
    } else if (value instanceof Set) {
      var list = [];
      value.forEach(function (v) {
        list.push(show(v, canon, depth + 1, seen));
      });
      out = "Set(" + value.size + ") {" + (list.length ? " " + list.join(", ") + " " : "") + "}";
    } else if (value instanceof Date) {
      out = isNaN(value) ? "Invalid Date" : value.toISOString();
    } else if (value instanceof Error) {
      out = value.name + ": " + value.message;
    } else {
      var keys = Object.keys(value);
      if (canon) keys.sort();
      var fields = keys.map(function (key) {
        var name = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
        return name + ": " + show(value[key], canon, depth + 1, seen);
      });
      out = fields.length ? "{ " + fields.join(", ") + " }" : "{}";
    }
  } finally {
    seen.pop();
  }
  return out;
}

function cut(text) {
  return text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) + "…" : text;
}

// Одна строка console.log: значения через пробел
function line(args) {
  var text = [];
  var canon = [];
  for (var i = 0; i < args.length; i++) {
    var value = args[i];
    text.push(typeof value === "string" ? value : show(value, false, 0, []));
    canon.push(typeof value === "string" ? value : show(value, true, 0, []));
  }
  return { text: cut(text.join(" ")), canon: cut(canon.join(" ")) };
}

// Значение, которое вернула функция: строку показываем в кавычках, чтобы было видно, что это строка
function returned(value) {
  return { text: cut(show(value, false, 0, [])), canon: cut(show(value, true, 0, [])) };
}

function Overflow() {}

function makeConsole(logs) {
  function log() {
    if (logs.length >= MAX_LINES) throw new Overflow();
    logs.push(line(arguments));
  }
  return { log: log, info: log, warn: log, error: log, debug: log, table: log, dir: log, clear: function () {} };
}

// Номер строки ошибки в коде ученика: new Function добавляет 2 строки сверху.
// early — ошибка в написании: строку знает только Firefox, Chrome её не сообщает.
function errorInfo(error, early) {
  if (error instanceof Overflow) return { name: "Overflow", message: "", line: null };
  if (!(error instanceof Error)) {
    return { name: "Error", message: "Uncaught " + show(error, false, 0, []), line: null };
  }
  var lineNo = null;
  var match = early ? null : String(error.stack || "").match(/(?:<anonymous>|> Function|> eval):(\d+):\d+/);
  if (match) lineNo = Number(match[1]) - 2;
  else if (typeof error.lineNumber === "number") lineNo = error.lineNumber - 2; // Firefox
  return { name: error.name, message: error.message, line: lineNo !== null && lineNo >= 1 ? lineNo : null };
}

function noPrompt() {
  throw new Error("prompt() is not available here");
}

// Код ученика превращается в функцию: console — её параметр.
// Для задач на функции в конце возвращаем саму функцию ученика (если он её создал).
function compile(code, fnName) {
  var tail = fnName ? "\n;return typeof " + fnName + " === 'undefined' ? undefined : " + fnName + ";" : "\n";
  return Function("console", "alert", "prompt", code + tail);
}

function clone(value) {
  return typeof structuredClone === "function" ? structuredClone(value) : JSON.parse(JSON.stringify(value));
}

function execute(request) {
  var codes = request.codes && request.codes.length ? request.codes : [""];
  var fnName = request.fn && /^[A-Za-z_$][\w$]*$/.test(request.fn) ? request.fn : null;

  var reply = { cases: [] };
  for (var c = 0; c < codes.length; c++) {
    var logs = [];
    var console = makeConsole(logs);
    var error = null;
    var fn;
    var program = null;
    try {
      program = compile(codes[c], fnName);
    } catch (e) {
      // Ошибка в написании видна уже на коде как есть; в других наборах её быть не должно, но на всякий случай
      if (c === 0) return { compileError: errorInfo(e, true) };
      error = errorInfo(e, true);
    }
    if (program) {
      try {
        fn = program(console, console.log, noPrompt);
      } catch (e) {
        error = errorInfo(e);
      }
    }
    reply.cases.push({ logs: logs, error: error });

    // Функция: вызываем её с каждым набором аргументов и запоминаем, что вернула
    if (fnName && c === 0 && !error) {
      if (typeof fn !== "function") {
        reply.fnMissing = true;
        continue;
      }
      reply.calls = [];
      var calls = request.calls || [];
      for (var k = 0; k < calls.length; k++) {
        var outcome = { value: null, error: null };
        try {
          outcome.value = returned(fn.apply(undefined, clone(calls[k])));
        } catch (e) {
          outcome.error = errorInfo(e);
        }
        reply.calls.push(outcome);
      }
    }
  }
  return reply;
}

// В браузере: прячем сеть и хранилища (коду ученика они не нужны) и ждём запрос
if (typeof self !== "undefined" && typeof self.postMessage === "function" && typeof window === "undefined") {
  var post = self.postMessage.bind(self);
  [
    "postMessage",
    "close",
    "importScripts",
    "fetch",
    "XMLHttpRequest",
    "WebSocket",
    "EventSource",
    "indexedDB",
    "caches",
    "Worker",
  ].forEach(function (name) {
    try {
      Object.defineProperty(self, name, { value: undefined, configurable: true, writable: true });
    } catch {
      // не получилось — не страшно
    }
  });
  self.onmessage = function (event) {
    var reply;
    try {
      reply = execute(event.data);
    } catch (error) {
      reply = { compileError: { name: "Error", message: String(error && error.message), line: null } };
    }
    post({ type: "done", reply: reply });
  };
}
