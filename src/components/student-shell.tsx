"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { createContext, Suspense, use, useEffect, useState, type ReactNode } from "react";

import { ErrorText, Logo } from "@/components/ui";
import { api } from "@/lib/client";
import { LangSwitch, RU_TEXT, useLang } from "@/lib/i18n";
import { clearCurrent, savePendingCode } from "@/lib/test-storage";
import type { Me, MyHomework } from "@/lib/types";

const MeContext = createContext<Me | null>(null);

// Кто вошёл. null — ещё загружается: страница пока показывает загрузку (<PageLoader />),
// но свои данные может начать грузить сразу, не дожидаясь.
export function useMe() {
  return use(MeContext);
}

// Общая рамка страниц ученика: шапка с меню «Тест по коду | Домашка | Тренировка | Журнал» и место для страницы.
// Рамка живёт в layout, поэтому при переходе по меню шапка не загружается заново — меняется только содержимое.
// Во время самого теста (/test) её нет: там ничего не должно отвлекать.
export function StudentShell({ children }: { children: ReactNode }) {
  const { t, err } = useLang();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(0);
  const [penaltyId, setPenaltyId] = useState<number | null>(null);
  const pathname = usePathname();

  // Сколько домашних заданий ещё не сдано — число на вкладке «Домашка».
  // Пересчитываем при каждом переходе: ученик сдал задание — число сразу уменьшилось.
  useEffect(() => {
    if (me?.role !== "student") return;
    api<{ homeworks: MyHomework[]; penaltyId: number | null }>("/api/homework")
      .then(({ homeworks, penaltyId }) => {
        setPending(homeworks.filter((hw) => !hw.submission).length);
        setPenaltyId(penaltyId);
      })
      .catch(() => {});
  }, [me, pathname]);

  useEffect(() => {
    // Пришли по QR-коду: /join?code=1234. Запоминаем код сразу — он понадобится и после входа в аккаунт.
    if (window.location.pathname === "/join") {
      const fromLink = new URLSearchParams(window.location.search).get("code");
      if (fromLink) {
        savePendingCode(fromLink);
        window.history.replaceState(null, "", "/join");
      }
    }
    api<{ user: Me | null }>("/api/me")
      .then(({ user }) => {
        if (!user) window.location.replace("/login");
        else setMe(user);
      })
      .catch((e) => setError(e instanceof Error ? e.message : RU_TEXT.error));
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-12 pt-4 sm:px-6">
      <StudentHeader pending={pending} />
      {me?.role === "guest" && (
        <p className="mt-3 rounded-2xl bg-sun-soft px-4 py-2.5 text-[15px] leading-snug text-[#7a4f00]">
          {t.guestBanner}{" "}
          <button className="font-semibold text-cobalt underline-offset-2 hover:underline" onClick={logout}>
            {t.guestSignIn} →
          </button>
        </p>
      )}
      {/* Идёт отработка — зовём на неё с любой страницы, кроме «Домашки» (там свой вызов) */}
      {penaltyId !== null && pathname !== "/homework" && (
        <Link
          href={`/homework?penalty=${penaltyId}`}
          className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-red px-4 py-3 text-white shadow-[0_3px_0_var(--color-red-edge)]"
        >
          <span className="text-[15px] font-semibold leading-snug">{t.penBanner}</span>
          <span className="flex-none rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-red">{t.penOpen}</span>
        </Link>
      )}
      <main className="flex flex-1 flex-col">
        {error ? (
          <div className="mt-6">
            <ErrorText>{err(error)}</ErrorText>
          </div>
        ) : (
          <MeContext value={me}>{children}</MeContext>
        )}
      </main>
    </div>
  );
}

async function logout() {
  // На общем компьютере следующий ученик не должен попасть в чужой тест.
  // Сами ответы остаются на устройстве и найдутся, когда этот ученик войдёт снова.
  clearCurrent();
  await api("/api/auth/logout", { method: "POST" }).catch(() => {});
  window.location.assign("/login");
}

function StudentHeader({ pending }: { pending: number }) {
  const { t } = useLang();

  return (
    <header className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Logo compact />
        <div className="flex items-center gap-3">
          <LangSwitch />
          <button className="whitespace-nowrap text-[15px] font-semibold text-muted hover:text-ink" onClick={logout}>
            {t.logout}
          </button>
        </div>
      </div>
      {/* Часть адреса после «?» видна только в браузере — до этого меню рисуется по одному пути */}
      <Suspense fallback={<Tabs search="" pending={pending} />}>
        <TabsWithSearch pending={pending} />
      </Suspense>
    </header>
  );
}

function TabsWithSearch({ pending }: { pending: number }) {
  return <Tabs search={useSearchParams().toString()} pending={pending} />;
}

type Tab = "join" | "homework" | "practice" | "journal";

// Какой пункт меню подсвечен: печатание от учителя (/typing?room=…) — это «Тест по коду», а не тренировка
function tabOf(pathname: string, room: boolean): Tab {
  if (pathname === "/journal") return "journal";
  if (pathname === "/homework") return "homework";
  if (pathname === "/join" || (pathname === "/typing" && room)) return "join";
  return "practice";
}

function Tabs({ search, pending }: { search: string; pending: number }) {
  const { t } = useLang();
  const pathname = usePathname();
  const active = tabOf(pathname, new URLSearchParams(search).has("room"));
  const tabs = [
    { key: "join", href: "/join", label: t.navTest },
    { key: "homework", href: "/homework", label: t.navHomework },
    { key: "practice", href: "/practice", label: t.navPractice },
    { key: "journal", href: "/journal", label: t.navJournal },
  ] as const;

  return (
    <nav className="grid grid-cols-4 gap-1 rounded-2xl bg-line/70 p-1" aria-label="Меню">
      {tabs.map((tab) => {
        const here = tab.key === active;
        const className = `relative flex items-center justify-center rounded-xl px-1 py-2 text-center text-[13px] leading-tight transition sm:px-3 sm:text-[15px] ${
          here ? "bg-white font-bold text-ink shadow-[0_2px_0_var(--color-line)]" : "font-semibold text-muted hover:text-ink"
        }`;
        // Красный кружок с числом несданных домашних заданий
        const badge =
          tab.key === "homework" && pending > 0 ? (
            <span className="absolute -right-1 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[11px] font-bold text-white shadow-[0_1px_0_var(--color-red-edge)]">
              {pending}
            </span>
          ) : null;
        // На самой странице пункта нажимать нечего; изнутри раздела (тема тренировки, печатание, JavaScript) — можно вернуться
        return here && pathname === tab.href && !search ? (
          <span key={tab.key} aria-current="page" className={className}>
            {tab.label}
            {badge}
          </span>
        ) : (
          <Link key={tab.key} href={tab.href} className={className} aria-current={here ? "page" : undefined}>
            {tab.label}
            {badge}
          </Link>
        );
      })}
    </nav>
  );
}
