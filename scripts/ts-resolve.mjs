// Чтобы scripts/check-python.mjs мог читать файлы .ts сайта: «@/…» и пути без расширения
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const src = new URL("../src/", import.meta.url);

export async function resolve(specifier, context, next) {
  const base = specifier.startsWith("@/")
    ? new URL(specifier.slice(2), src)
    : specifier.startsWith(".") && context.parentURL?.startsWith(src.href)
      ? new URL(specifier, context.parentURL)
      : null;
  if (base) {
    for (const end of [".ts", ".tsx", "/index.ts"]) {
      const file = fileURLToPath(base) + end;
      if (existsSync(file)) return { url: pathToFileURL(file).href, shortCircuit: true };
    }
  }
  return next(specifier, context);
}
