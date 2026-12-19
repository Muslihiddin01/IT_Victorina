"use client";

import { useEffect, useState, type CSSProperties } from "react";

// Новогоднее оформление: шапка Санты на логотипе, падающий снег, ёлка и леденец.
// Включается само с 15 декабря по 14 января — убирать после праздников ничего не нужно.

export function isWinterHoliday(date: Date) {
  const month = date.getMonth(); // 0 — январь, 11 — декабрь
  const day = date.getDate();
  return (month === 11 && day >= 15) || (month === 0 && day <= 14);
}

// Дату узнаём уже в браузере (после первой отрисовки), чтобы сервер и браузер не спорили о «сегодня»
export function useHoliday() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setOn(isWinterHoliday(new Date())), 0);
    return () => clearTimeout(id);
  }, []);
  return on;
}

// Снежинки раскладываем по формуле, а не случайно: так одинаково при каждой отрисовке
const FLAKES = Array.from({ length: 48 }, (_, i) => {
  const glyph = i % 4 === 0;
  const fall = 9 + ((i * 7) % 9); // 9…17 секунд сверху вниз
  return {
    glyph,
    style: {
      left: `${(i * 37 + 11) % 100}%`,
      animationDuration: `${fall}s`,
      animationDelay: `-${(i * 1.7) % fall}s`,
    } as CSSProperties,
    inner: {
      width: glyph ? undefined : `${3 + (i % 4) * 1.6}px`,
      height: glyph ? undefined : `${3 + (i % 4) * 1.6}px`,
      fontSize: glyph ? `${11 + (i % 3) * 4}px` : undefined,
      opacity: 0.45 + ((i * 13) % 50) / 100,
      animationDuration: `${2.5 + (i % 5) * 0.6}s`,
    } as CSSProperties,
  };
});

// Падающий снег на тёмном фоне. count — сколько снежинок (на телефоне меньше).
// Лежит позади содержимого и не мешает нажимать.
export function Snowfall({ count = 36, className = "" }: { count?: number; className?: string }) {
  const on = useHoliday();
  if (!on) return null;
  return (
    <div className={`snow ${className}`} aria-hidden>
      {FLAKES.slice(0, count).map((flake, i) => (
        <span key={i} className={`snow-flake ${i >= count * 0.6 ? "max-sm:hidden" : ""}`} style={flake.style}>
          {flake.glyph ? (
            <span className="snow-sway block leading-none text-white" style={flake.inner}>
              ❄
            </span>
          ) : (
            <span className="snow-sway block rounded-full bg-white" style={flake.inner} />
          )}
        </span>
      ))}
    </div>
  );
}

// Шапка Санты — надевается на клавишу «I» логотипа. Родитель должен быть position: relative.
export function SantaHat({ className = "" }: { className?: string }) {
  const on = useHoliday();
  if (!on) return null;
  return (
    <svg viewBox="0 0 64 54" className={`santa-hat pointer-events-none absolute ${className}`} aria-hidden>
      <path d="M9 41C12 22 25 7 44 6c7-.4 12 3 13 9-6-2-11 1-13 7-1 5 1 12 3 19Z" fill="#e5373f" />
      <path d="M44 6c7-.4 12 3 13 9-6-2-11 1-13 7-1 5 1 12 3 19h-8c-3-9-3-19 5-35Z" fill="#b8222b" opacity=".55" />
      <rect x="3" y="37" width="52" height="14" rx="7" fill="#fff" />
      <rect x="3" y="45" width="52" height="6" rx="3" fill="#dde6f5" />
      <circle cx="56" cy="16" r="7.5" fill="#fff" />
      <circle cx="54" cy="14" r="2.5" fill="#fff" opacity=".9" />
      <circle cx="58" cy="19" r="3" fill="#dde6f5" />
    </svg>
  );
}

// Ёлка со звездой и мигающими огоньками
export function ChristmasTree({ className = "" }: { className?: string }) {
  const lights: [number, number, string][] = [
    [52, 52, "#ffd24a"],
    [72, 64, "#ff5b6e"],
    [44, 86, "#5cc8ff"],
    [80, 96, "#ffd24a"],
    [60, 104, "#ff5b6e"],
    [34, 124, "#ffd24a"],
    [70, 130, "#5cc8ff"],
    [92, 122, "#ff5b6e"],
  ];
  return (
    <svg viewBox="0 0 120 170" className={className} aria-hidden>
      <rect x="51" y="146" width="18" height="20" rx="4" fill="#8a5a2b" />
      <path d="M60 22 96 76H78l28 38H84l30 40H6l30-40H14l28-38H24Z" fill="#1f9d55" />
      <path d="M60 22 96 76H78l28 38H84l30 40H60Z" fill="#17824a" />
      <path
        d="M30 92c18 8 40 8 60-2M22 132c24 10 52 10 78-4"
        fill="none"
        stroke="#ffd24a"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".85"
      />
      {lights.map(([x, y, color], i) => (
        <circle key={i} cx={x} cy={y} r="5" fill={color} className="tree-light" style={{ animationDelay: `${i * 0.35}s` }} />
      ))}
      <path
        d="m60 4 4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L60 27.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5Z"
        fill="#ffd24a"
        className="tree-star"
      />
    </svg>
  );
}

// Леденец-тросточка в красно-белую полоску с зелёным бантиком
export function CandyCane({ className = "" }: { className?: string }) {
  const path = "M22 150V48a18 18 0 0 1 36 0v10";
  return (
    <svg viewBox="0 0 80 160" className={className} aria-hidden>
      <path d={path} fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" />
      <path d={path} fill="none" stroke="#e5373f" strokeWidth="15" strokeDasharray="9 11" />
      <path d={path} fill="none" stroke="#000" strokeOpacity=".08" strokeWidth="5" transform="translate(4 0)" />
      <path d="M22 92c-12-10-20-6-18 2 2 7 12 6 18-2Zm0 0c12-10 20-6 18 2-2 7-12 6-18-2Z" fill="#1f9d55" />
      <circle cx="22" cy="92" r="4.5" fill="#17824a" />
    </svg>
  );
}

// Ёлка слева внизу и леденец справа внизу — для больших экранов (доска на проекторе)
export function HolidayCorners() {
  const on = useHoliday();
  if (!on) return null;
  return (
    <div className="pointer-events-none fixed inset-0" aria-hidden>
      <ChristmasTree className="absolute -bottom-2 left-[2%] w-[clamp(90px,11vw,190px)]" />
      <CandyCane className="absolute -bottom-3 right-[3%] w-[clamp(44px,5vw,90px)] rotate-12" />
    </div>
  );
}
