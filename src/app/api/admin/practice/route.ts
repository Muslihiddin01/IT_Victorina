import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { PRACTICE_CATALOG } from "@/lib/homework-practice";
import { json, route } from "@/lib/http";
import { goalAt } from "@/lib/typing-goals";

// GET /api/admin/practice — задачи «Тренировки», которые можно задать на дом, и нынешняя норма печатания
export const GET = route(async (req) => {
  await requireUser(req, "admin");
  return json({ sections: PRACTICE_CATALOG, typingGoal: await goalAt(await getDb(), null) });
});
