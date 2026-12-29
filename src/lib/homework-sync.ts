import "server-only";

import type { Db } from "./db";
import { submitDonePractice } from "./homework-practice";
import { markPenaltyHomework } from "./penalty";

// Сдать домашки, в которых всё из тренировки уже сделано. Если у ученика идёт отработка — засчитать и там.
export async function syncPractice(db: Db, scope: { userId: string } | { groupId: number }) {
  for (const row of await submitDonePractice(db, scope)) {
    await markPenaltyHomework(db, Number(row.homework_id), row.user_id);
  }
}
