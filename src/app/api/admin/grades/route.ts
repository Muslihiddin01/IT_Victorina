import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { saveGrades, savedGrades } from "@/lib/grade-settings";
import { validGrades, type Grades } from "@/lib/grades";
import { HttpError, json, readJson, route } from "@/lib/http";

// GET /api/admin/grades — пороги оценок с сервера (null — ещё не сохраняли, действуют обычные)
export const GET = route(async (req) => {
  await requireUser(req, "admin");
  return json({ grades: await savedGrades(await getDb()) });
});

// PUT /api/admin/grades { grades } — новые пороги: по ним считаются оценки и у учителя, и в журнале ученика
export const PUT = route(async (req) => {
  await requireUser(req, "admin");
  const { grades } = await readJson<{ grades?: Partial<Grades> }>(req);
  if (!grades || !validGrades(grades)) {
    throw new HttpError(400, "Пороги должны быть от 1 до 100 и идти по убыванию: 5 > 4 > 3 > 2 > 1");
  }
  await saveGrades(await getDb(), grades);
  return json({ ok: true });
});
