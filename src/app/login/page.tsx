"use client";

import { useEffect, useState, type FormEvent } from "react";

import { ErrorText, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { LangSwitch, RU_TEXT, useLang } from "@/lib/i18n";
import { hasPendingCode, unfinishedTest } from "@/lib/test-storage";
import type { Me } from "@/lib/types";

function goHome(user: Me) {
  if (user.role === "admin") window.location.assign("/admin");
  // Гостю в комнаты нельзя — сразу к тренировкам
  else if (user.role === "guest") window.location.assign("/practice");
  // Пришёл по QR-коду — сразу в комнату
  else if (hasPendingCode()) window.location.assign("/join");
  else window.location.assign(unfinishedTest(user.id) ? "/test" : "/join");
}

export default function LoginPage() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"login" | "guest" | null>(null);
  const [adminReady, setAdminReady] = useState(true);
  const { t, err } = useLang();

  // Уже вошёл — сразу дальше. Гость остаётся здесь: он пришёл, чтобы войти с логином.
  useEffect(() => {
    api<{ user: Me | null; adminReady: boolean }>("/api/me")
      .then(({ user, adminReady }) => {
        setAdminReady(adminReady);
        if (user && user.role !== "guest") goHome(user);
      })
      .catch(() => {});
  }, []);

  async function enter(kind: "login" | "guest") {
    setBusy(kind);
    setError("");
    try {
      const { user } =
        kind === "guest"
          ? await api<{ user: Me }>("/api/auth/guest", { method: "POST" })
          : await api<{ user: Me }>("/api/auth/login", { method: "POST", body: { login, password } });
      goHome(user);
    } catch (e) {
      setError(e instanceof Error ? e.message : RU_TEXT.signInFailed);
      setBusy(null);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    enter("login");
  }

  return (
    <main className="flex flex-1 flex-col bg-cobalt">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-10">
        <div className="flex items-start justify-between">
          <div className="flex gap-3 text-[40px]" aria-hidden>
            <span className="keycap size-[1.75em] -rotate-6">I</span>
            <span className="keycap mt-3 size-[1.75em] rotate-[5deg]">T</span>
          </div>
          <LangSwitch tone="dark" />
        </div>
        <h1 className="mt-8 font-display text-[34px] font-bold leading-tight text-white">Викторина</h1>
        <p className="mt-2 text-lg text-white/85">{t.loginLead}</p>

        <form onSubmit={submit} className="mt-8 space-y-4 rounded-[22px] bg-white p-5 shadow-[0_6px_0_var(--color-cobalt-edge)]">
          <div>
            <label className="label" htmlFor="login">
              {t.login}
            </label>
            <input
              id="login"
              className="input"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              {t.password}
            </label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <ErrorText>{err(error)}</ErrorText>
          <button className="btn btn-primary w-full text-lg" disabled={busy !== null}>
            {busy === "login" ? <Spinner /> : null}
            {t.signIn}
          </button>
        </form>

        {/* Без логина: посмотреть сайт и потренироваться, ничего не сохраняется */}
        <div className="mt-6 text-center">
          <button
            className="btn w-full border-2 border-white/40 bg-transparent text-lg text-white hover:bg-white/10"
            disabled={busy !== null}
            onClick={() => enter("guest")}
          >
            {busy === "guest" ? <Spinner /> : null}
            {t.guestEnter}
          </button>
          <p className="mt-2 text-[15px] leading-snug text-white/75">{t.guestEnterHint}</p>
        </div>

        {!adminReady && (
          <p className="mt-6 rounded-xl bg-white/10 px-4 py-3 text-[15px] text-white">
            Админ не настроен: добавьте переменные ADMIN_LOGIN и ADMIN_PASSWORD в настройках сервера.
          </p>
        )}
      </div>
    </main>
  );
}
