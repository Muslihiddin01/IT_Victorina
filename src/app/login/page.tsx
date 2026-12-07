"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";

import { ArrowRightIcon, EnterIcon, InfoIcon, PlayIcon } from "@/components/icons";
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

// Клавиши-призраки на фоне. На широком экране они стоят по краям, в полях слева и справа от содержимого,
// поэтому на текст не наезжают при любой ширине. Уже 1280 px — полей нет, там призраков нет.
const GHOSTS: { key: string; style: CSSProperties }[] = [
  { key: "<", style: { top: "9%", left: "-1.5rem", fontSize: 26, rotate: "-10deg", animationDelay: "-4s" } },
  { key: ";", style: { top: "45%", left: "-1.25rem", fontSize: 22, rotate: "14deg", animationDelay: "-3s" } },
  { key: "/", style: { bottom: "9%", left: "-1rem", fontSize: 28, rotate: "8deg", animationDelay: "-1s" } },
  { key: "?", style: { top: "20%", right: "-1.25rem", fontSize: 26, rotate: "12deg", animationDelay: "-2s" } },
  { key: "=", style: { top: "56%", right: "-1rem", fontSize: 22, rotate: "-6deg", animationDelay: "-5s" } },
  { key: "}", style: { bottom: "10%", right: "-1.5rem", fontSize: 30, rotate: "-12deg", animationDelay: "-6s" } },
];

// Значки к пунктам «что есть на сайте» — такие же пары клавиш, как в «Тренировке»
const FEATURE_KEYS: [string, string, string][] = [
  ["1", "2", ""],
  ["?", "!", ""],
  ["{", "}", "!bg-sun-soft !text-[#7a4f00]"],
  ["A", "Z", "!bg-cobalt-soft"],
];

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
    <main className="login-bg relative isolate flex flex-1 flex-col overflow-hidden text-white">
      <div aria-hidden className="login-dots pointer-events-none absolute inset-0 -z-10" />
      {/* На телефоне — одна клавиша справа от названия */}
      <span
        aria-hidden
        className="login-ghost -z-10 select-none lg:hidden"
        style={{ top: "15%", right: "6%", fontSize: 26, rotate: "12deg" }}
      >
        ?
      </span>

      <div className="absolute right-5 top-5 z-10 lg:right-10 lg:top-8">
        <LangSwitch tone="dark" />
      </div>

      <div className="relative mx-auto grid w-full max-w-md flex-1 content-center gap-8 px-5 pb-10 pt-6 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-center lg:gap-20 lg:px-10 lg:py-16">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hidden select-none xl:block">
          {GHOSTS.map(({ key, style }) => (
            <span key={key} className="login-ghost" style={style}>
              {key}
            </span>
          ))}
        </div>

        {/* Слева (на телефоне — сверху): «IT» и Enter, название и что есть на сайте */}
        <section>
          <div className="flex items-start gap-2.5 text-[30px] lg:gap-3 lg:text-[46px]" aria-hidden>
            <span className="keycap login-press size-[1.75em] -rotate-6">I</span>
            <span className="keycap login-press mt-[0.3em] size-[1.75em] rotate-[5deg]" style={{ animationDelay: "0.4s" }}>
              T
            </span>
            <span
              className="keycap login-enter login-press ml-1 mt-[0.1em] h-[1.75em] w-[2.6em]"
              style={{ animationDelay: "0.7s" }}
            >
              <EnterIcon className="size-[0.8em]" />
            </span>
          </div>
          <h1 className="mt-6 font-display text-[34px] font-bold leading-[1.1] tracking-tight lg:mt-9 lg:text-[64px]">
            Викторина
          </h1>
          <p className="mt-3 max-w-md text-lg leading-relaxed text-white/85 lg:mt-4 lg:text-xl">{t.loginLead}</p>

          <ul className="mt-12 hidden grid-cols-2 gap-3 lg:grid">
            {t.loginFeatures.map((feature, i) => {
              const [a, b, tone] = FEATURE_KEYS[i] ?? ["", "", ""];
              return (
                <li key={feature.title} className="rounded-2xl border border-white/12 bg-white/[0.07] p-4">
                  <span className="flex gap-1.5 text-[15px]" aria-hidden>
                    <span className={`keycap size-[1.9em] -rotate-6 ${tone}`}>{a}</span>
                    <span className={`keycap size-[1.9em] rotate-6 ${tone}`}>{b}</span>
                  </span>
                  <span className="mt-3 block font-semibold leading-snug">{feature.title}</span>
                  <span className="mt-1 block text-[15px] leading-snug text-white/70">{feature.hint}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Справа (на телефоне — снизу): вход по логину, а под ним — без регистрации */}
        <section>
          <form
            onSubmit={submit}
            className="login-rise space-y-4 rounded-[24px] bg-white p-6 text-ink shadow-[0_6px_0_var(--color-cobalt-edge),0_30px_60px_-24px_rgb(6_18_90/0.6)]"
          >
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

          <div
            className="my-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-white/55"
            aria-hidden
          >
            <span className="h-px flex-1 bg-white/20" />
            {t.or}
            <span className="h-px flex-1 bg-white/20" />
          </div>

          {/* Без логина: посмотреть сайт и потренироваться, ничего не сохраняется */}
          <button
            type="button"
            className="login-rise group flex w-full items-center gap-3.5 rounded-[20px] border border-white/20 bg-white/10 p-4 text-left shadow-[0_4px_0_rgb(14_32_140/0.55)] transition-[background-color,translate,box-shadow] duration-100 hover:bg-white/[0.16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
            style={{ animationDelay: "0.12s" }}
            disabled={busy !== null}
            onClick={() => enter("guest")}
            aria-labelledby="guest-title"
            aria-describedby="guest-hint guest-note"
          >
            <span className="keycap login-enter size-11 flex-none -rotate-6 text-lg" aria-hidden>
              <PlayIcon className="size-[0.85em] translate-x-[0.05em]" />
            </span>
            <span className="min-w-0 flex-1">
              <span id="guest-title" className="block text-[17px] font-bold leading-snug">
                {t.guestEnter}
              </span>
              <span id="guest-hint" className="mt-0.5 block text-[15px] leading-snug text-white/75">
                {t.guestEnterHint}
              </span>
            </span>
            <span className="flex-none text-white/70 transition-transform group-hover:translate-x-1" aria-hidden>
              {busy === "guest" ? <Spinner /> : <ArrowRightIcon className="size-5" />}
            </span>
          </button>
          <p id="guest-note" className="mt-3 flex gap-2 px-1 text-sm leading-snug text-white/65">
            <InfoIcon className="mt-px size-4 flex-none" />
            {t.guestEnterNote}
          </p>

          {!adminReady && (
            <p className="mt-6 rounded-xl bg-white/10 px-4 py-3 text-[15px] text-white">
              Админ не настроен: добавьте переменные ADMIN_LOGIN и ADMIN_PASSWORD в настройках сервера.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
