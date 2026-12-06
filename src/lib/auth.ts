import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

import { getDb } from "./db";
import { HttpError } from "./http";
export { hashPassword, verifyPassword } from "./password";
import { GUEST, type Me, type Role } from "./types";

export const SESSION_COOKIE = "quiz_session";
const SESSION_DAYS = 30;
// Гость: зашёл без логина, чтобы посмотреть сайт. В базе его нет — только эта cookie.
// Тренироваться может, но ничего не сохраняется и в комнаты учителя входить нельзя.
const GUEST_COOKIE = "quiz_guest";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizeLogin(login: string) {
  return login.trim().toLowerCase();
}

// Вход: создаём сессию и кладём её ключ в cookie
export async function startSession(res: NextResponse, userId: string) {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  // Заодно убираем просроченные сессии, чтобы таблица не росла бесконечно
  await db.query("DELETE FROM sessions WHERE expires_at < now()");
  await db.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2::uuid, now() + make_interval(days => $3::int))`,
    [tokenHash(token), userId, SESSION_DAYS],
  );
  res.cookies.set(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * 24 * 60 * 60 });
  res.cookies.delete(GUEST_COOKIE);
}

// Войти гостем. Cookie живёт до закрытия браузера.
export async function startGuest(req: NextRequest, res: NextResponse) {
  await endSession(req, res);
  res.cookies.set(GUEST_COOKIE, "1", cookieOptions);
}

export async function endSession(req: NextRequest, res: NextResponse) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash(token)]);
  }
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(GUEST_COOKIE);
}

export async function getUser(req: NextRequest): Promise<Me | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    const rows = await db.query<Me>(
      `SELECT u.id, u.name, u.login, u.role
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [tokenHash(token)],
    );
    if (rows[0]) return rows[0];
  }
  return req.cookies.get(GUEST_COOKIE)?.value === "1" ? GUEST : null;
}

// role — кому можно. Гостю можно только туда, где role не указана (тренировки без сохранения).
export async function requireUser(req: NextRequest, role?: Role): Promise<Me> {
  const user = await getUser(req);
  if (!user) throw new HttpError(401, "Нужно войти в систему");
  if (role && user.role === "guest") throw new HttpError(403, "В гостевом режиме это недоступно");
  if (role && user.role !== role) throw new HttpError(403, "Нет доступа");
  return user;
}
