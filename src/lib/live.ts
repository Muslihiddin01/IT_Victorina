import "server-only";

import { ms, type Db } from "./db";
import { HttpError } from "./http";
import { LIVE_SECONDS, READ_SEC } from "./live-config";
import type { LiveBoard, LiveCommon, LiveMe, LivePhase, LiveQuestion, Room } from "./types";

// «Игра на доске»: вопрос показывается на экране учителя (проектор), ученики отвечают с телефонов.
// Отдельного таймера на сервере нет — этап игры считается по времени при каждом запросе:
//   ready    — вопрос уже на доске, ученики его читают (READ_SEC секунд), отвечать ещё нельзя;
//   question — идёт время на ответ (live_sec секунд);
//   reveal   — время вышло или ответили все: показываем правильный ответ;
//   board    — учитель нажал «Дальше»: таблица лидеров;
//   podium   — игра окончена: три лучших.

// Ответ, который пришёл чуть позже конца времени (медленный интернет), ещё принимаем
const LATE_MS = 1500;
// Сколько строк в таблице лидеров на доске
const BOARD_TOP = 5;

export function isLiveSeconds(value: unknown): value is (typeof LIVE_SECONDS)[number] {
  return LIVE_SECONDS.includes(value as never);
}

// Очки: верный ответ — от 1000 (сразу) до 500 (в последнюю секунду), неверный — 0
export function pointsFor(correct: boolean, elapsedMs: number, sec: number) {
  if (!correct) return 0;
  const part = Math.min(1, Math.max(0, elapsedMs / (sec * 1000)));
  return Math.round(1000 * (1 - part / 2));
}

type LiveRow = {
  live_sec: number | null;
  live_n: number;
  live_phase: string;
  q_started_at: Date | null;
  q_ends_at: Date | null;
};

export type LiveRoom = {
  room: Room;
  sec: number;
  n: number;
  boardShown: boolean;
  readAt: number | null; // с этого момента можно отвечать
  endsAt: number | null; // время на ответ заканчивается
  phase: LivePhase;
};

export async function loadLive(db: Db, room: Room): Promise<LiveRoom> {
  if (room.kind !== "live") throw new HttpError(409, "Это не игра на доске");
  const [row] = await db.query<LiveRow>(
    "SELECT live_sec, live_n, live_phase, q_started_at, q_ends_at FROM rooms WHERE id = $1::uuid",
    [room.id],
  );
  const readAt = ms(row.q_started_at);
  const endsAt = ms(row.q_ends_at);
  const now = Date.now();
  let phase: LivePhase;
  if (room.status === "waiting") phase = "lobby";
  else if (room.status === "finished") phase = "podium";
  else if (row.live_phase === "board") phase = "board";
  else if (readAt !== null && now < readAt) phase = "ready";
  else if (endsAt !== null && now < endsAt) phase = "question";
  else phase = "reveal";
  return {
    room,
    sec: row.live_sec ?? 20,
    n: row.live_n,
    boardShown: row.live_phase === "board",
    readAt,
    endsAt,
    phase,
  };
}

type QuestionRow = {
  topic: string;
  text: string;
  options: string[];
  correct: number;
  explanation: string;
  topic_tj: string | null;
  text_tj: string | null;
  options_tj: string[] | null;
  explanation_tj: string;
  image: string | null;
};

async function questionOf(db: Db, live: LiveRoom) {
  if (live.n < 1) return null;
  const [row] = await db.query<QuestionRow>(
    `SELECT topic_title AS topic, text, options, correct, explanation, topic_title_tj AS topic_tj,
            text_tj, options_tj, explanation_tj, image
       FROM room_questions WHERE room_id = $1::uuid AND n = $2::int`,
    [live.room.id, live.n],
  );
  return row ?? null;
}

// Правильный ответ и пояснение уходят в браузер только после конца времени
function shown(live: LiveRoom, row: QuestionRow | null): LiveQuestion | null {
  if (!row || live.phase === "lobby" || live.phase === "podium") return null;
  const open = live.phase === "reveal" || live.phase === "board";
  return {
    n: live.n,
    topic: row.topic,
    text: row.text,
    options: row.options,
    topicTj: row.topic_tj,
    textTj: row.text_tj,
    optionsTj: row.options_tj?.length === row.options.length ? row.options_tj : null,
    image: row.image,
    correct: open ? row.correct : null,
    explanation: open ? row.explanation : "",
    explanationTj: open ? row.explanation_tj : "",
  };
}

type PlayerRow = { id: string; name: string; score: number | null; answered: number | null; joined_at: Date };

async function players(db: Db, roomId: string) {
  return db.query<PlayerRow>(
    `SELECT id, name, score, answered, joined_at FROM participants WHERE room_id = $1::uuid
      ORDER BY coalesce(score, 0) DESC, joined_at`,
    [roomId],
  );
}

async function answersOf(db: Db, live: LiveRoom) {
  if (live.n < 1) return [];
  return db.query<{ participant_id: string; choice: number; points: number; correct: boolean }>(
    "SELECT participant_id, choice, points, correct FROM live_answers WHERE room_id = $1::uuid AND n = $2::int",
    [live.room.id, live.n],
  );
}

function common(live: LiveRoom, joined: number, answered: number): LiveCommon {
  return {
    roomId: live.room.id,
    title: live.room.title,
    code: live.room.code,
    phase: live.phase,
    n: live.n,
    total: live.room.questionCount,
    sec: live.sec,
    readAt: live.readAt,
    endsAt: live.endsAt,
    joined,
    answered,
    serverNow: Date.now(),
  };
}

// Что видит доска учителя
export async function boardView(db: Db, live: LiveRoom): Promise<LiveBoard> {
  const [list, answers, row] = await Promise.all([players(db, live.room.id), answersOf(db, live), questionOf(db, live)]);
  const question = shown(live, row);
  const open = question?.correct !== null && question !== null;
  const counts = row ? row.options.map((_, i) => answers.filter((a) => a.choice === i).length) : [];
  const gained = new Map(answers.map((a) => [a.participant_id, a.points]));
  return {
    ...common(live, list.length, answers.length),
    question,
    counts: open ? counts : null,
    players: list.map((p, i) => ({
      name: p.name,
      score: p.score ?? 0,
      correct: p.answered ?? 0,
      place: i + 1,
      gained: gained.get(p.id) ?? 0,
    })),
    boardTop: BOARD_TOP,
  };
}

// Что видит телефон ученика: вопрос без правильного ответа, свой ответ, очки и место
export async function myView(db: Db, live: LiveRoom, participantId: string): Promise<LiveMe> {
  const [list, answers, row] = await Promise.all([players(db, live.room.id), answersOf(db, live), questionOf(db, live)]);
  const question = shown(live, row);
  const mine = answers.find((a) => a.participant_id === participantId) ?? null;
  const open = live.phase === "reveal" || live.phase === "board";
  // Пока время идёт, очки за этот вопрос не показываем: по ним видно, верно ли ответил, — и можно подсказать соседу
  const pending = new Map(open ? [] : answers.map((a) => [a.participant_id, a]));
  const ranked = list
    .map((p) => {
      const a = pending.get(p.id);
      return { id: p.id, score: (p.score ?? 0) - (a?.points ?? 0), answered: (p.answered ?? 0) - (a?.correct ? 1 : 0) };
    })
    .sort((x, y) => y.score - x.score);
  const index = ranked.findIndex((p) => p.id === participantId);
  const me = ranked[index];
  return {
    ...common(live, list.length, answers.length),
    question,
    myChoice: mine?.choice ?? null,
    myPoints: open && mine ? mine.points : null,
    myCorrect: open ? Boolean(mine?.correct) : null,
    score: me?.score ?? 0,
    correctCount: me?.answered ?? 0,
    place: index >= 0 ? index + 1 : null,
  };
}

// Ответ ученика: один раз на вопрос, только пока идёт время. Ответили все — время заканчивается сразу.
export async function answer(db: Db, roomId: string, participantId: string, n: number, choice: number) {
  await db.tx(async (tx) => {
    const [room] = await tx.query<{
      status: string;
      live_n: number;
      live_phase: string;
      live_sec: number;
      question_count: number;
      started: Date;
      ends: Date;
      now: Date;
    }>(
      `SELECT status, live_n, live_phase, live_sec, question_count, q_started_at AS started, q_ends_at AS ends,
              now() AS now
         FROM rooms WHERE id = $1::uuid FOR UPDATE`,
      [roomId],
    );
    if (!room || room.status !== "running" || room.live_n !== n || room.live_phase !== "question") {
      throw new HttpError(409, "Этот вопрос уже закрыт");
    }
    const now = ms(room.now)!;
    const started = ms(room.started)!;
    const ends = ms(room.ends)!;
    if (now < started) throw new HttpError(409, "Ещё рано — читай вопрос на доске");
    if (now > ends + LATE_MS) throw new HttpError(409, "Этот вопрос уже закрыт");

    const [question] = await tx.query<{ correct: number; options: string[] }>(
      "SELECT correct, options FROM room_questions WHERE room_id = $1::uuid AND n = $2::int",
      [roomId, n],
    );
    if (!question || !(choice >= 0 && choice < question.options.length)) {
      throw new HttpError(400, "Неверный формат запроса");
    }
    const correct = choice === question.correct;
    const elapsed = Math.min(now, ends) - started;
    const points = pointsFor(correct, elapsed, room.live_sec);
    const inserted = await tx.query(
      `INSERT INTO live_answers (room_id, participant_id, n, choice, ms, points, correct)
       VALUES ($1::uuid, $2::uuid, $3::int, $4::int, $5::int, $6::int, $7)
       ON CONFLICT (participant_id, n) DO NOTHING RETURNING n`,
      [roomId, participantId, n, choice, elapsed, points, correct],
    );
    if (inserted.length === 0) throw new HttpError(409, "Ты уже ответил на этот вопрос");
    await tx.query(
      `UPDATE participants SET score = coalesce(score, 0) + $2::int, answered = coalesce(answered, 0) + $3::int,
              total = $4::int, last_seen_at = now()
        WHERE id = $1::uuid`,
      [participantId, points, correct ? 1 : 0, room.question_count],
    );
    // Ответили все, кто в игре, — не ждём конца времени
    await tx.query(
      `UPDATE rooms SET q_ends_at = now()
        WHERE id = $1::uuid AND q_ends_at > now()
          AND NOT EXISTS (SELECT 1 FROM participants p WHERE p.room_id = $1::uuid
                           AND NOT EXISTS (SELECT 1 FROM live_answers a WHERE a.participant_id = p.id AND a.n = $2::int))`,
      [roomId, n],
    );
  });
}

// Открыть вопрос n: сначала READ_SEC секунд на чтение, потом время на ответ
export async function openQuestion(db: Db, roomId: string, n: number) {
  await db.query(
    `UPDATE rooms SET live_n = $2::int, live_phase = 'question',
            q_started_at = now() + make_interval(secs => $3::int),
            q_ends_at = now() + make_interval(secs => $3::int + coalesce(live_sec, 20))
      WHERE id = $1::uuid`,
    [roomId, n, READ_SEC],
  );
}

// Учитель нажал «Дальше». step — этап и вопрос, которые он видел: двойной клик не перепрыгнет через вопрос.
export async function nextStep(db: Db, live: LiveRoom, step: { n?: number; phase?: string }) {
  if (step.n !== live.n || step.phase !== live.phase) return; // уже перешли — ничего не делаем
  const roomId = live.room.id;
  if (live.phase === "ready" || live.phase === "question") {
    // «Пропустить»: время на ответ заканчивается сейчас
    await db.query("UPDATE rooms SET q_started_at = least(q_started_at, now()), q_ends_at = now() WHERE id = $1::uuid", [
      roomId,
    ]);
    return;
  }
  const last = live.n >= live.room.questionCount;
  if (live.phase === "reveal" && !last) {
    await db.query("UPDATE rooms SET live_phase = 'board' WHERE id = $1::uuid", [roomId]);
    return;
  }
  if (live.phase === "board" && !last) {
    await openQuestion(db, roomId, live.n + 1);
    return;
  }
  if (live.phase === "reveal" || live.phase === "board") await finishLive(db, roomId);
}

export async function finishLive(db: Db, roomId: string) {
  await db.query(
    "UPDATE rooms SET status = 'finished', finished_at = now() WHERE id = $1::uuid AND status <> 'finished'",
    [roomId],
  );
  // Чтобы в списке комнат было видно, сколько человек доиграли
  await db.query("UPDATE participants SET submitted_at = coalesce(submitted_at, now()) WHERE room_id = $1::uuid", [
    roomId,
  ]);
}
