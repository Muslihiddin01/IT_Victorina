import type { ReactNode } from "react";

import { CheckIcon } from "@/components/icons";

// Один шаг домашки: номер (или галочка), что сделать и место для ответа
export function Step({
  n,
  title,
  hint,
  done,
  children,
}: {
  n: number;
  title: string;
  hint: string;
  done: boolean;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start gap-3">
        <span
          className={`grid size-8 flex-none place-items-center rounded-lg font-display text-[15px] font-bold ${
            done ? "bg-green text-white" : "bg-cobalt-soft text-cobalt"
          }`}
          aria-hidden
        >
          {done ? <CheckIcon className="size-4" /> : n}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[17px] font-bold leading-snug">{title}</p>
          <p className="mt-1 whitespace-pre-wrap text-[15px] leading-snug text-muted">{hint}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}
