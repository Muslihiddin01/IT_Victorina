// Курс по месяцам: темы и вопросы, которые учитель утвердил в декабре 2026.
// В базу их кладёт миграция «2026-12-course-v1» в seed.ts — она заменяет все старые темы.
// Новые темы добавляются сюда же и новой миграцией.

import type { WebQuestion } from "../seed-web";
import { MONTH_1 } from "./month1";
import { IDE_QUESTION, MONTH_1_EXAM } from "./month1-exam";
import { MONTH_2 } from "./month2";
import { MONTH_2_EXAM } from "./month2-exam";
import { REACT_TOPIC } from "./month2-react";

export { IDE_QUESTION, REACT_TOPIC };

export type CourseTopic = {
  month: 1 | 2 | 3;
  title: string;
  titleTj: string;
  // [вопрос, варианты (первый — правильный), пояснение, то же по-таджикски]
  questions: WebQuestion[];
};

// Первая версия курса (миграция 2026-12-course-v1). Не менять: она уже применена.
export const COURSE: CourseTopic[] = [...MONTH_1, ...MONTH_2];

// Темы из экзаменов 1-го и 2-го месяца (миграция 2026-12-course-exam)
export const COURSE_EXAM: CourseTopic[] = [...MONTH_1_EXAM, ...MONTH_2_EXAM];
