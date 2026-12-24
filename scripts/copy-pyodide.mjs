// Python для браузера (Pyodide) — из node_modules в public/pyodide/<версия>/. Запускается сам перед dev и build.
// В git эти файлы не лежат (около 13 МБ). Версия в адресе: файлы можно хранить в браузере сколько угодно.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const from = join(root, "node_modules", "pyodide");
const { version } = JSON.parse(readFileSync(join(from, "package.json"), "utf8"));

const runner = readFileSync(join(root, "src", "lib", "py", "runner.ts"), "utf8");
if (!runner.includes(`PYODIDE_VERSION = "${version}"`)) {
  throw new Error(`Обновите PYODIDE_VERSION в src/lib/py/runner.ts: установлен pyodide ${version}`);
}

const all = join(root, "public", "pyodide");
const to = join(all, version);
mkdirSync(to, { recursive: true });
for (const old of readdirSync(all)) if (old !== version) rmSync(join(all, old), { recursive: true });
for (const file of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  const target = join(to, file);
  if (!existsSync(target) || statSync(target).size !== statSync(join(from, file)).size) copyFileSync(join(from, file), target);
}
