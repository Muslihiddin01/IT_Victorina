import type { ReactNode } from "react";

import { SantaHat } from "@/components/holiday";

// Код комнаты из отдельных клавиш: 4 8 2 1
export function Keycaps({ value, className = "" }: { value: string; className?: string }) {
  return (
    <div className={`flex gap-[0.28em] ${className}`} aria-label={`Код ${value}`}>
      {value.split("").map((digit, index) => (
        <span key={index} className="keycap size-[1.5em]">
          {digit}
        </span>
      ))}
    </div>
  );
}

// Логотип: две клавиши «I» и «T»
// compact — на узких телефонах прячем слово, остаются только клавиши «IT»
export function Logo({
  light = false,
  label = "Викторина",
  compact = false,
}: {
  light?: boolean;
  label?: string;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex gap-1 text-[13px]">
        <span
          className={`keycap relative size-[1.9em] ${light ? "" : "!bg-cobalt !text-white !shadow-[0_0.15em_0_var(--color-cobalt-edge)]"} -rotate-6`}
        >
          I
          <SantaHat className="-left-[0.45em] -top-[0.85em] w-[1.45em]" />
        </span>
        <span className={`keycap size-[1.9em] ${light ? "" : "!bg-cobalt !text-white !shadow-[0_0.15em_0_var(--color-cobalt-edge)]"} rotate-6`}>
          T
        </span>
      </span>
      <span
        className={`font-display text-[15px] font-semibold ${light ? "text-white" : "text-ink"} ${
          compact ? "max-[440px]:hidden" : ""
        }`}
      >
        {label}
      </span>
    </span>
  );
}

export function Spinner({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-soft px-3.5 py-2.5 text-[15px] font-medium text-red-edge">
      {children}
    </p>
  );
}

// Загрузка: клавиши «I», «T» и Enter нажимаются по очереди (анимация — .loader-keys в globals.css).
// Spinner остаётся только внутри кнопок.
export function KeysLoader({ className = "text-[18px]" }: { className?: string }) {
  return (
    <span role="status" aria-label="Загрузка" className={`loader-keys ${className}`}>
      <span className="keycap loader-key" aria-hidden>
        I
      </span>
      <span className="keycap loader-key" aria-hidden>
        T
      </span>
      <span className="keycap loader-key" aria-hidden>
        <svg className="size-[0.9em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
          <path d="M19 5v6a3 3 0 0 1-3 3H6" strokeLinecap="round" />
          <path d="m10 9-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </span>
  );
}

// Загрузка части страницы: занимает свободное место и стоит посередине
export function PageLoader() {
  return (
    <div className="grid flex-1 place-items-center py-16">
      <KeysLoader />
    </div>
  );
}

export function FullScreenLoader() {
  return (
    <main className="grid flex-1 place-items-center">
      <KeysLoader className="text-[24px]" />
    </main>
  );
}
