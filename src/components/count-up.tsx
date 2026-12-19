"use client";

import { useEffect, useState } from "react";

// Число плавно «прокручивается» от from к to: 2 000 → 2 500. Начинает через delay мс.
export function CountUp({
  from,
  to,
  delay = 0,
  duration = 1200,
  format = (n: number) => n.toLocaleString("ru-RU"),
}: {
  from: number;
  to: number;
  delay?: number;
  duration?: number;
  format?: (n: number) => string;
}) {
  const [value, setValue] = useState(from);

  useEffect(() => {
    let frame = 0;
    let start = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => {
      if (reduce || from === to) {
        setValue(to);
        return;
      }
      const step = (time: number) => {
        start ||= time;
        const k = Math.min(1, (time - start) / duration);
        setValue(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
        if (k < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [from, to, delay, duration]);

  return <>{format(value)}</>;
}
