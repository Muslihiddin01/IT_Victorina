import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { HttpError, json, readJson, route } from "@/lib/http";
import { finishLive, loadLive, nextStep, openQuestion, pauseStep } from "@/lib/live";
import { jsonOrNull } from "@/lib/questions";
import { getParticipants, getRoom, pickQuestions } from "@/lib/rooms";
import { goalAt } from "@/lib/typing-goals";
import type { RoomDetail } from "@/lib/types";

// GET /api/admin/rooms/:id — комната, ученики и их результаты (учитель обновляет каждые 2 секунды)
export const GET = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const room = await getRoom(db, id);
  const participants = await getParticipants(db, room.id);
  const detail: RoomDetail = {
    room,
    participants,
    typingGoal: room.kind === "typing" ? await goalAt(db, room.startedAt) : null,
    serverNow: Date.now(),
  };
  return json(detail);
});

// PATCH /api/admin/rooms/:id — { action: "start" }, { action: "finish" }, { action: "extend", minutes }
// или (игра на доске) { action: "next" | "pause" | "resume", n, phase } — «Дальше», «Пауза», «Продолжить»
export const PATCH = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const { action, minutes, n, phase } = await readJson<{ action?: string; minutes?: number; n?: number; phase?: string }>(
    req,
  );
  const db = await getDb();
  const room = await getRoom(db, id);

  if (action === "next") {
    await nextStep(db, await loadLive(db, room), { n, phase });
    return json({ ok: true });
  }
  if (action === "pause" || action === "resume") {
    await pauseStep(db, await loadLive(db, room), { n, phase }, action === "pause");
    return json({ ok: true });
  }

  // Печатание: вопросов нет, время у каждого ученика своё (с первой буквы), поэтому ends_at не нужен.
  // Комната открыта, пока учитель не нажмёт «Завершить».
  if (action === "start" && room.kind === "typing") {
    const rows = await db.query(
      "UPDATE rooms SET status = 'running', started_at = now() WHERE id = $1::uuid AND status = 'waiting' RETURNING id",
      [room.id],
    );
    if (rows.length === 0) throw new HttpError(409, "Тест уже запущен");
    return json({ ok: true });
  }

  if (action === "start") {
    await db.tx(async (tx) => {
      // FOR UPDATE — чтобы двойной клик не запустил тест дважды
      const [locked] = await tx.query<{ status: string }>(
        "SELECT status FROM rooms WHERE id = $1::uuid FOR UPDATE",
        [room.id],
      );
      if (locked.status !== "waiting") throw new HttpError(409, "Тест уже запущен");

      const questions = await pickQuestions(tx, room.topicIds, room.questionCount);
      if (questions.length === 0) throw new HttpError(400, "В выбранных темах нет вопросов");
      for (const [index, question] of questions.entries()) {
        await tx.query(
          `INSERT INTO room_questions (room_id, n, topic_title, text, options, correct, explanation,
                                      topic_title_tj, text_tj, options_tj, explanation_tj, image)
           VALUES ($1::uuid, $2::int, $3, $4, $5::text::jsonb, $6::int, $7, $8, $9, $10::text::jsonb, $11, $12)`,
          [
            room.id, index + 1, question.topic, question.text, JSON.stringify(question.options), question.correct,
            question.explanation, question.topicTj, question.textTj, jsonOrNull(question.optionsTj),
            question.explanationTj, question.image,
          ],
        );
      }
      // У игры на доске общего времени нет (ends_at пустой): сразу открываем первый вопрос
      await tx.query(
        `UPDATE rooms SET status = 'running', question_count = $2::int, started_at = now(),
                ends_at = CASE WHEN kind = 'live' THEN NULL ELSE now() + make_interval(mins => duration_min) END
          WHERE id = $1::uuid`,
        [room.id, questions.length],
      );
      if (room.kind === "live") await openQuestion(tx, room.id, 1);
    });
    return json({ ok: true });
  }

  // Продлить тест для всех. Если время уже вышло, добавляем минуты от текущего момента.
  if (action === "extend") {
    if (room.kind !== "quiz") throw new HttpError(400, "У этой комнаты нет общего времени");
    const add = Math.round(Number(minutes));
    if (!(add >= 1 && add <= 60)) throw new HttpError(400, "Продлить можно на 1–60 минут");
    const rows = await db.query(
      `UPDATE rooms SET ends_at = GREATEST(ends_at, now()) + make_interval(mins => $2::int)
        WHERE id = $1::uuid AND status = 'running' RETURNING id`,
      [room.id, add],
    );
    if (rows.length === 0) throw new HttpError(409, "Продлить можно только идущий тест");
    return json({ ok: true });
  }

  if (action === "finish") {
    if (room.status === "finished") return json({ ok: true });
    if (room.kind === "live") {
      await finishLive(db, room.id);
      return json({ ok: true });
    }
    await db.query("UPDATE rooms SET status = 'finished', finished_at = now() WHERE id = $1::uuid", [room.id]);
    return json({ ok: true });
  }

  throw new HttpError(400, "Неизвестное действие");
});

// DELETE /api/admin/rooms/:id — удалить комнату вместе с результатами
export const DELETE = route(async (req, { id }) => {
  await requireUser(req, "admin");
  const db = await getDb();
  const room = await getRoom(db, id);
  await db.query("DELETE FROM rooms WHERE id = $1::uuid", [room.id]);
  return json({ ok: true });
});
