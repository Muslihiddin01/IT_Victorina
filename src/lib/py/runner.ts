// Запуск Python в браузере: отдельный поток (public/py-runner.js) с настоящим Python внутри.
// Python большой (первый раз — несколько мегабайт), поэтому поток один и живёт, пока открыта страница.

import type { Reply } from "@/lib/js/check";

export type PyRequest = {
  codes: { code: string; values?: Record<string, unknown>; input?: string[]; ask?: boolean; seed?: number }[];
  vars?: string[];
  fn?: string;
  calls?: unknown[][];
};

// Меняется вместе с пакетом pyodide (проверяет scripts/copy-pyodide.mjs)
const PYODIDE_VERSION = "314.0.8";
const RUNNER = 2; // увеличить, если поменялся public/py-runner.js: иначе браузер может взять старый
const TIMEOUT = 8000; // сам Python останавливает код через 3 секунды, это — запас на случай, если не смог

export type PyState = "loading" | "ready" | "failed";
type Message = { type: "ready" | "failed" | "done" | "crashed"; reply?: Reply; message?: string };

let worker: Worker | null = null;
let started: Promise<boolean> | null = null; // true — Python загрузился
let state: PyState = "loading";
let finish: ((message: Message) => void) | null = null;
let queue: Promise<unknown> = Promise.resolve(); // запуски идут по одному
const listeners = new Set<() => void>();

function setState(next: PyState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
export const getState = () => state;

function stop() {
  worker?.terminate();
  worker = null;
  started = null;
}

export function load(): Promise<boolean> {
  if (started) return started;
  setState("loading");
  started = new Promise<boolean>((resolve) => {
    const fail = () => {
      stop();
      setState("failed");
      resolve(false);
      finish?.({ type: "crashed" });
    };
    try {
      worker = new Worker(`/py-runner.js?v=${PYODIDE_VERSION}&r=${RUNNER}`, { type: "module" });
    } catch {
      fail();
      return;
    }
    worker.onmessage = (event: MessageEvent<Message>) => {
      if (event.data.type === "ready") {
        setState("ready");
        resolve(true);
      } else if (event.data.type === "failed") fail();
      else finish?.(event.data);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      fail();
    };
  });
  return started;
}

async function runNow(request: PyRequest): Promise<Reply> {
  if (!(await load())) return { loadFailed: true };
  const message = await new Promise<Message | null>((resolve) => {
    const timer = setTimeout(() => resolve(null), TIMEOUT);
    finish = (result) => {
      clearTimeout(timer);
      resolve(result);
    };
    worker!.postMessage(request);
  });
  finish = null;
  if (message?.type === "done" && message.reply) return message.reply;
  // Код завис или уронил Python: запускаем новый поток, файлы уже сохранены в браузере
  stop();
  void load();
  if (!message) return { timeout: true };
  return { cases: [{ logs: [], error: { name: "RecursionError", message: "maximum recursion depth exceeded", line: null } }] };
}

export function runPython(request: PyRequest): Promise<Reply> {
  const result = queue.then(() => runNow(request));
  queue = result.catch(() => null);
  return result;
}
