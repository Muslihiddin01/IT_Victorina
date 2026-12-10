// Курс по месяцам: темы и вопросы, которые учитель утвердил в декабре 2026.
// В базу их кладёт миграция «2026-12-course-v1» в seed.ts — она заменяет все старые темы.
// Новые темы и месяцы добавляются сюда же (месяц 3 — потом) и новой миграцией.

import type { WebQuestion } from "../seed-web";
import { MONTH_1 } from "./month1";
import { MONTH_2 } from "./month2";

export type CourseTopic = {
  month: 1 | 2 | 3;
  title: string;
  titleTj: string;
  // [вопрос, варианты (первый — правильный), пояснение, то же по-таджикски]
  questions: WebQuestion[];
};

export const COURSE: CourseTopic[] = [...MONTH_1, ...MONTH_2];
