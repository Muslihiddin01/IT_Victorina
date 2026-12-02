import "server-only";

import type { Db } from "./db";
import { DEFAULT_GRADES, GRADE_KEYS, validGrades, type Grades } from "./grades";

// Пороги оценок на сервере. Учитель меняет их кнопкой «Оценки», ученики видят оценки по ним в своём журнале.
// null — учитель ещё ни разу не сохранял (тогда действуют обычные 85/70/50/30/15).
export async function savedGrades(db: Db): Promise<Grades | null> {
  const [row] = await db.query<{ value: unknown }>("SELECT value FROM settings WHERE key = 'grades'");
  if (!row) return null;
  const raw = typeof row.value === "string" ? JSON.parse(row.value) : row.value;
  const grades = { ...DEFAULT_GRADES, ...(raw as Partial<Grades>) };
  return validGrades(grades) ? grades : null;
}

export async function gradesNow(db: Db): Promise<Grades> {
  return (await savedGrades(db)) ?? DEFAULT_GRADES;
}

export async function saveGrades(db: Db, grades: Grades): Promise<void> {
  const clean = Object.fromEntries(GRADE_KEYS.map((key) => [key, grades[key]]));
  await db.query(
    `INSERT INTO settings (key, value) VALUES ('grades', $1::text::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [JSON.stringify(clean)],
  );
}
