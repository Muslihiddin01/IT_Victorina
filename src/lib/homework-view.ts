// Домашние задания: форматирование для браузера (и учителя, и ученика)

import { useEffect, useState } from "react";

import type { PracticeRef } from "@/lib/types";

// Текущее время для «срок прошёл / меньше суток». Раз в полминуты обновляется — страница не залипает
// на «не сдано», если ученик держит её открытой, пока срок истекает.
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export const MONTHS_RU = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

// 1765551600000 → «12 декабря, 18:00». Месяцы передаём сами: у таджикского свои названия.
export function formatDue(timestamp: number, months: string[] = MONTHS_RU) {
  const d = new Date(timestamp);
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${d.getDate()} ${months[d.getMonth()]}, ${time}`;
}

// Для <input type="datetime-local">: «2026-12-12T18:00» в часовом поясе браузера
export function toLocalInput(timestamp: number) {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Задачи из тренировки по темам, в том же порядке: [тема, задачи]
export function byTopic(refs: PracticeRef[]): [string, PracticeRef[]][] {
  const groups = new Map<string, PracticeRef[]>();
  for (const ref of refs) groups.set(ref.topic.ru, [...(groups.get(ref.topic.ru) ?? []), ref]);
  return [...groups];
}

// Адрес задачи, открытой из домашки: страница покажет, сколько осталось, и дорогу назад
export function withHomework(href: string, homeworkId: number) {
  return `${href}${href.includes("?") ? "&" : "?"}hw=${homeworkId}`;
}

// 320 КБ, 1,4 МБ
export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} МБ`;
}

// Красиво показать ссылку: без https:// и последней косой черты
export function shortUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
