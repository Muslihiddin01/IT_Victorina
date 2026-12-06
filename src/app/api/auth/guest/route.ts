import { startGuest } from "@/lib/auth";
import { json, route } from "@/lib/http";
import { GUEST } from "@/lib/types";

// POST /api/auth/guest — войти без логина, чтобы посмотреть сайт.
// Гость может тренироваться, но его результаты нигде не сохраняются, а в комнаты учителя входить нельзя.
export const POST = route(async (req) => {
  const res = json({ user: GUEST });
  await startGuest(req, res);
  return res;
});
