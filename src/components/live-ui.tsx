"use client";

import { useState, type CSSProperties } from "react";

import { Snowfall } from "@/components/holiday";

// Общие части «Игры на доске» — для доски учителя и телефона ученика.

// Мягкие цветные пятна плавают за всем — фон «живой», но не отвлекает
export function LiveBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <span className="live-blob left-[-10%] top-[-15%] size-[45vw] bg-[#7b6cff]" />
      <span className="live-blob right-[-12%] top-[10%] size-[38vw] bg-[#22c3ff] [animation-delay:-6s]" />
      <span className="live-blob bottom-[-20%] left-[25%] size-[42vw] bg-[#ff5fa2] [animation-delay:-12s]" />
      <span className="live-grid absolute inset-0" />
      <Snowfall count={40} />
    </div>
  );
}

// Полоска, которая плавно едет от from к to (доли 0…1) за ms миллисекунд.
// Двигает её сам браузер (CSS-анимация), поэтому опросы сервера раз в секунду её не дёргают.
// Значения запоминаются при появлении — новый отрезок времени начинают сменой key у родителя.
export function SmoothBar({
  from,
  to,
  ms,
  className = "",
  barClassName = "",
}: {
  from: number;
  to: number;
  ms: number;
  className?: string;
  barClassName?: string;
}) {
  const [run] = useState(() => ({ from, to, ms: Math.max(0, ms) }));
  return (
    <div className={`overflow-hidden rounded-full ${className}`}>
      <div
        className={`h-full rounded-full ${barClassName}`}
        style={
          {
            "--from": `${run.from * 100}%`,
            width: `${run.to * 100}%`,
            animation: `live-bar ${run.ms}ms linear backwards`,
          } as CSSProperties
        }
      />
    </div>
  );
}

// Кольцо таймера: плавно убывает от доли part до нуля за ms миллисекунд (тоже CSS-анимация)
export function SmoothRing({ part, ms, color }: { part: number; ms: number; color: string }) {
  const [run] = useState(() => ({ part: Math.min(1, Math.max(0, part)), ms: Math.max(0, ms) }));
  const r = 52;
  const length = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
      <circle cx="60" cy="60" r={r} fill="rgb(255 255 255 / 0.08)" stroke="rgb(255 255 255 / 0.15)" strokeWidth="9" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={length}
        className="transition-[stroke] duration-300"
        style={
          {
            "--from": `${length * (1 - run.part)}`,
            strokeDashoffset: length,
            animation: `live-ring ${run.ms}ms linear backwards`,
          } as CSSProperties
        }
      />
    </svg>
  );
}

// Сдвиг часов сервера относительно телефона. Берём середину запроса и сглаживаем: иначе из-за разной
// скорости интернета счётчик секунд прыгал бы на каждом опросе.
export function nextOffset(previous: number | null, serverNow: number, sentAt: number, gotAt: number) {
  const estimate = serverNow - (sentAt + gotAt) / 2;
  if (previous === null || Math.abs(estimate - previous) > 2000) return estimate;
  return previous + (estimate - previous) * 0.2;
}
