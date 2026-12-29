import "server-only";

import { ms, type Db } from "./db";
import { HttpError } from "./errors";
import { HOMEWORK_COLUMNS, mapHomework, mapSubmission, SUBMISSION_COLUMNS } from "./homework";
import { practiceProgress } from "./homework-practice";
import { pickQuestions } from "./rooms";
import type { MyPenalty, PenaltyAdmin, PenaltyQuestion, PenaltyStage, PenaltyStudent } from "./types";

// Отработка для тех, кто не сдал домашку:
// 20 минут — сдать домашку целиком (всё, что задал учитель) → 2 балла, не успел → 0;
// потом тест из 5 вопросов на 5 минут: 5 верных → 2 балла, 3–4 → 1, меньше → 0.
export const PENALTY_HW_MIN = 20;
export const PENALTY_TEST_MIN = 5;
export const PENALTY_QUESTIONS = 5;
// Запас после домашки, чтобы успеть нажать «Начать тест» и решить его. Потом отработка закрывается сама.
const PENALTY_SLACK_MIN = 5;
export const PENALTY_TOTAL_MIN = PENALTY_HW_MIN + PENALTY_TEST_MIN + PENALTY_SLACK_MIN;

const MINUTE = 60_000;

export function hwPoints(hwDoneAt: number | null) {
  return hwDoneAt === null ? 0 : 2;
}

export function testPoints(correct: number, total: number) {
  if (total > 0 && correct >= total) return 2;
  if (correct >= 3) return 1;
  return 0;
}

// Вопрос вместе с правильным ответом — так он хранится в базе, ученику уходит без correct
type StoredQuestion = PenaltyQuestion & { correct: number };

type Row = {
  penalty_id: number;
  user_id: string;
  homework_id: number;
  hw_ends_at: Date;
  ends_at: Date;
  closed_at: Date | null;
  hw_done_at: Date | null;
  questions: StoredQuestion[] | null;
  answers: Record<string, number>;
  test_started_at: Date | null;
  finished_at: Date | null;
  correct: number | null;
};

const ROW_COLUMNS = `ps.penalty_id, ps.user_id, p.homework_id, p.hw_ends_at, p.ends_at, p.closed_at, ps.hw_done_at,
  ps.questions, ps.answers, ps.test_started_at, ps.finished_at, ps.correct`;

function testEndsAt(row: Row) {
  const started = ms(row.test_started_at);
  if (started === null) return null;
  return Math.min(started + PENALTY_TEST_MIN * MINUTE, ms(row.ends_at)!);
}

function stageOf(row: Row, now: number): PenaltyStage {
  if (row.finished_at) return "done";
  if (row.closed_at || now > ms(row.ends_at)!) return "done";
  if (row.test_started_at) return now > testEndsAt(row)! ? "done" : "test";
  if (row.hw_done_at || now > ms(row.hw_ends_at)!) return "ready";
  return "homework";
}

function grade(row: Row) {
  const questions = row.questions ?? [];
  const correct = questions.filter((q) => row.answers?.[String(q.n)] === q.correct).length;
  return { correct, total: questions.length || PENALTY_QUESTIONS };
}

// Время вышло, а итог ещё не записан — записываем (ученик закрыл вкладку, учитель завершил отработку и т. п.)
async function finishExpired(db: Db, where: string, params: unknown[]) {
  const rows = await db.query<Row>(
    `SELECT ${ROW_COLUMNS}
       FROM penalty_students ps JOIN homework_penalties p ON p.id = ps.penalty_id
      WHERE ps.finished_at IS NULL AND ${where}`,
    params,
  );
  const now = Date.now();
  for (const row of rows) {
    if (stageOf(row, now) !== "done") continue;
    const { correct } = grade(row);
    await db.query(
      `UPDATE penalty_students SET finished_at = now(), correct = $3::int
        WHERE penalty_id = $1::int AND user_id = $2::uuid AND finished_at IS NULL`,
      [row.penalty_id, row.user_id, correct],
    );
  }
}

// Ученик сдал домашку через обычную форму — если идёт его отработка, домашняя часть засчитана
export async function markPenaltyHomework(db: Db, homeworkId: number, userId: string) {
  await db.query(
    `UPDATE penalty_students ps SET hw_done_at = now()
       FROM homework_penalties p
      WHERE p.id = ps.penalty_id AND p.homework_id = $1::int AND ps.user_id = $2::uuid
        AND ps.hw_done_at IS NULL AND p.closed_at IS NULL AND now() <= p.hw_ends_at`,
    [homeworkId, userId],
  );
}

// Незаконченная отработка ученика (если есть) — по ней шапка и «Домашка» зовут ученика
export async function activePenalty(db: Db, userId: string): Promise<{ id: number; homeworkId: number } | null> {
  await finishExpired(db, "ps.user_id = $1::uuid", [userId]);
  const [row] = await db.query<{ id: number; homework_id: number }>(
    `SELECT p.id, p.homework_id FROM penalty_students ps JOIN homework_penalties p ON p.id = ps.penalty_id
      WHERE ps.user_id = $1::uuid AND ps.finished_at IS NULL AND p.closed_at IS NULL AND now() <= p.ends_at
      ORDER BY p.starts_at DESC LIMIT 1`,
    [userId],
  );
  return row ? { id: Number(row.id), homeworkId: Number(row.homework_id) } : null;
}

async function getRow(db: Db, penaltyId: string | number, userId: string) {
  const id = Number(penaltyId);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Отработка не найдена");
  await finishExpired(db, "ps.penalty_id = $1::int AND ps.user_id = $2::uuid", [id, userId]);
  const [row] = await db.query<Row>(
    `SELECT ${ROW_COLUMNS}
       FROM penalty_students ps JOIN homework_penalties p ON p.id = ps.penalty_id
      WHERE ps.penalty_id = $1::int AND ps.user_id = $2::uuid`,
    [id, userId],
  );
  if (!row) throw new HttpError(404, "Отработка не найдена");
  return row;
}

// Ученику — без правильного ответа
function withoutAnswer(question: StoredQuestion): PenaltyQuestion {
  const { n, topic, text, options, topicTj, textTj, optionsTj, image } = question;
  return { n, topic, text, options, topicTj, textTj, optionsTj, image };
}

// Всё, что нужно странице отработки ученика
export async function getMyPenalty(db: Db, penaltyId: string | number, userId: string): Promise<MyPenalty> {
  const row = await getRow(db, penaltyId, userId);
  const [hw] = await db.query(
    `SELECT ${HOMEWORK_COLUMNS}, ${SUBMISSION_COLUMNS}
       FROM homeworks h LEFT JOIN homework_submissions s ON s.homework_id = h.id AND s.user_id = $2::uuid
      WHERE h.id = $1::int`,
    [row.homework_id, userId],
  );
  const homework = mapHomework(hw as never);
  const progress = (await practiceProgress(db, [homework], [userId]))(homework, userId);
  const now = Date.now();
  const stage = stageOf(row, now);
  const hwDoneAt = ms(row.hw_done_at);
  const { correct, total } = grade(row);
  return {
    id: Number(row.penalty_id),
    homework: { ...homework, submission: mapSubmission(hw as never, homework.dueAt), progress },
    stage,
    hwEndsAt: ms(row.hw_ends_at)!,
    endsAt: ms(row.ends_at)!,
    hwMinutes: PENALTY_HW_MIN,
    testMinutes: PENALTY_TEST_MIN,
    testEndsAt: testEndsAt(row),
    hwDoneAt,
    // Вопросы — только во время теста и без правильных ответов
    questions: stage === "test" ? (row.questions ?? []).map(withoutAnswer) : null,
    answers: stage === "test" ? Object.fromEntries(Object.entries(row.answers ?? {}).map(([n, a]) => [Number(n), a])) : {},
    correct: stage === "done" ? (row.correct ?? correct) : null,
    total,
    hwPoints: hwPoints(hwDoneAt),
    testPoints: stage === "done" ? testPoints(row.correct ?? correct, total) : null,
    serverNow: now,
  };
}

export async function startPenaltyTest(db: Db, penaltyId: string, userId: string) {
  const row = await getRow(db, penaltyId, userId);
  const stage = stageOf(row, Date.now());
  if (stage === "test") return;
  if (stage === "homework") throw new HttpError(409, "Сначала сдайте домашнее задание");
  if (stage === "done") throw new HttpError(409, "Отработка уже закончилась");
  const [penalty] = await db.query<{ topic_ids: number[] }>("SELECT topic_ids FROM homework_penalties WHERE id = $1::int", [
    row.penalty_id,
  ]);
  const picked = await pickQuestions(db, penalty?.topic_ids ?? [], PENALTY_QUESTIONS);
  if (picked.length === 0) throw new HttpError(409, "В выбранных темах нет вопросов. Скажите учителю");
  const questions: StoredQuestion[] = picked.map((q, n) => ({
    n,
    topic: q.topic,
    text: q.text,
    options: q.options,
    correct: q.correct,
    topicTj: q.topicTj,
    textTj: q.textTj,
    optionsTj: q.optionsTj,
    image: q.image,
  }));
  await db.query(
    `UPDATE penalty_students SET questions = $3::jsonb, answers = '{}', test_started_at = now()
      WHERE penalty_id = $1::int AND user_id = $2::uuid AND test_started_at IS NULL`,
    [row.penalty_id, userId, JSON.stringify(questions)],
  );
}

// Ответ сохраняем сразу на сервере: закрыл вкладку или сел телефон — ответы не пропадут
export async function savePenaltyAnswer(db: Db, penaltyId: string, userId: string, n: unknown, option: unknown) {
  const row = await getRow(db, penaltyId, userId);
  if (stageOf(row, Date.now()) !== "test") throw new HttpError(409, "Время теста вышло");
  const question = (row.questions ?? []).find((q) => q.n === n);
  if (!question || typeof option !== "number" || !Number.isInteger(option) || option < 0 || option >= question.options.length) {
    throw new HttpError(400, "Неверный формат запроса");
  }
  await db.query(
    `UPDATE penalty_students SET answers = answers || jsonb_build_object($3::text, $4::int)
      WHERE penalty_id = $1::int AND user_id = $2::uuid AND finished_at IS NULL`,
    [row.penalty_id, userId, String(n), option],
  );
}

export async function finishPenaltyTest(db: Db, penaltyId: string, userId: string) {
  const row = await getRow(db, penaltyId, userId);
  if (row.finished_at) return;
  if (!row.test_started_at) throw new HttpError(409, "Тест ещё не начат");
  const { correct } = grade(row);
  await db.query(
    `UPDATE penalty_students SET finished_at = now(), correct = $3::int
      WHERE penalty_id = $1::int AND user_id = $2::uuid AND finished_at IS NULL`,
    [row.penalty_id, userId, correct],
  );
}

// ———— Для учителя ————

export async function createPenalty(db: Db, homeworkId: number, groupId: number, topicIds: number[]) {
  await finishExpired(db, "p.homework_id = $1::int", [homeworkId]);
  const [running] = await db.query(
    `SELECT 1 FROM homework_penalties p
      WHERE p.homework_id = $1::int AND p.closed_at IS NULL AND now() <= p.ends_at
        AND EXISTS (SELECT 1 FROM penalty_students ps WHERE ps.penalty_id = p.id AND ps.finished_at IS NULL)`,
    [homeworkId],
  );
  if (running) throw new HttpError(409, "Отработка по этому заданию уже идёт");

  // Кто не сдал — ученики группы без сдачи
  const missing = await db.query<{ id: string }>(
    `SELECT u.id FROM users u
      WHERE u.role = 'student' AND u.group_id = $2::int
        AND NOT EXISTS (SELECT 1 FROM homework_submissions s WHERE s.homework_id = $1::int AND s.user_id = u.id)`,
    [homeworkId, groupId],
  );
  if (missing.length === 0) throw new HttpError(400, "Все сдали — отрабатывать некому");

  return db.tx(async (tx) => {
    const [penalty] = await tx.query<{ id: number }>(
      `INSERT INTO homework_penalties (homework_id, topic_ids, hw_ends_at, ends_at)
       VALUES ($1::int, $2::jsonb, now() + make_interval(mins => $3::int), now() + make_interval(mins => $4::int))
       RETURNING id`,
      [homeworkId, JSON.stringify(topicIds), PENALTY_HW_MIN, PENALTY_TOTAL_MIN],
    );
    for (const { id } of missing) {
      await tx.query("INSERT INTO penalty_students (penalty_id, user_id) VALUES ($1::int, $2::uuid)", [penalty.id, id]);
    }
    return Number(penalty.id);
  });
}

export async function listPenalties(db: Db, homeworkId: number): Promise<PenaltyAdmin[]> {
  await finishExpired(db, "p.homework_id = $1::int", [homeworkId]);
  const penalties = await db.query<{
    id: number;
    topic_ids: number[];
    starts_at: Date;
    hw_ends_at: Date;
    ends_at: Date;
    closed_at: Date | null;
  }>(
    "SELECT id, topic_ids, starts_at, hw_ends_at, ends_at, closed_at FROM homework_penalties WHERE homework_id = $1::int ORDER BY starts_at DESC",
    [homeworkId],
  );
  if (penalties.length === 0) return [];
  const topics = await db.query<{ id: number; title: string }>("SELECT id, title FROM topics ORDER BY position, id");
  const rows = await db.query<Row & { name: string; login: string }>(
    `SELECT ${ROW_COLUMNS}, u.name, u.login
       FROM penalty_students ps JOIN homework_penalties p ON p.id = ps.penalty_id JOIN users u ON u.id = ps.user_id
      WHERE p.homework_id = $1::int
      ORDER BY u.name`,
    [homeworkId],
  );
  const now = Date.now();
  return penalties.map((penalty) => {
    const students: PenaltyStudent[] = rows
      .filter((row) => Number(row.penalty_id) === Number(penalty.id))
      .map((row) => {
        const stage = stageOf(row, now);
        const hwDoneAt = ms(row.hw_done_at);
        const { correct, total } = grade(row);
        const finalCorrect = stage === "done" ? (row.correct ?? correct) : null;
        return {
          userId: row.user_id,
          name: row.name,
          login: row.login,
          stage,
          hwDoneAt,
          answered: Object.keys(row.answers ?? {}).length,
          correct: finalCorrect,
          total,
          hwPoints: hwPoints(hwDoneAt),
          testPoints: finalCorrect === null ? null : testPoints(finalCorrect, total),
        };
      });
    const ids = new Set(penalty.topic_ids);
    return {
      id: Number(penalty.id),
      startsAt: ms(penalty.starts_at)!,
      hwEndsAt: ms(penalty.hw_ends_at)!,
      endsAt: ms(penalty.ends_at)!,
      closedAt: ms(penalty.closed_at),
      active: students.some((s) => s.stage !== "done"),
      topics: ids.size === 0 ? ["все темы"] : topics.filter((t) => ids.has(t.id)).map((t) => t.title),
      students,
    };
  });
}

export async function closePenalty(db: Db, penaltyId: number) {
  await db.query("UPDATE homework_penalties SET closed_at = now() WHERE id = $1::int AND closed_at IS NULL", [penaltyId]);
  await finishExpired(db, "ps.penalty_id = $1::int", [penaltyId]);
}
