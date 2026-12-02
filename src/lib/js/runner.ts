// Запуск кода в браузере: в отдельном потоке (public/js-runner.js), чтобы бесконечный цикл
// не повесил страницу. Через 3 секунды поток просто останавливаем.

import type { Reply, RunRequest } from "./check";

const TIMEOUT = 3000;
const SCRIPT = "/js-runner.js";

// Один поток держим наготове — так «Запустить» срабатывает сразу, без ожидания загрузки
let spare: Worker | null = null;

function takeWorker() {
  const worker = spare ?? new Worker(SCRIPT);
  spare = null;
  return worker;
}

export function warmUp() {
  if (!spare && typeof Worker !== "undefined") {
    try {
      spare = new Worker(SCRIPT);
    } catch {
      spare = null;
    }
  }
}

export function runCode(request: RunRequest): Promise<Reply> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = takeWorker();
    } catch (e) {
      resolve({ compileError: { name: "Error", message: e instanceof Error ? e.message : String(e), line: null } });
      return;
    }
    const done = (reply: Reply) => {
      clearTimeout(timer);
      worker.terminate(); // каждый запуск — в чистом потоке: прошлый код ничего не оставит
      warmUp();
      resolve(reply);
    };
    const timer = setTimeout(() => done({ timeout: true }), TIMEOUT);
    worker.onmessage = (event: MessageEvent<{ type?: string; reply?: Reply }>) => {
      if (event.data?.type === "done" && event.data.reply) done(event.data.reply);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      done({ compileError: { name: "Error", message: event.message || "Error", line: null } });
    };
    worker.postMessage(request);
  });
}
