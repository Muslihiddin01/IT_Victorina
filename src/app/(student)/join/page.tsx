"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useCallback, useEffect, useState, type FormEvent } from "react";

import { useMe } from "@/components/student-shell";
import { ErrorText, PageLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { RU_TEXT, useLang } from "@/lib/i18n";
import { setCurrent, takePendingCode, unfinishedTest } from "@/lib/test-storage";
import type { Me } from "@/lib/types";

export default function JoinPage() {
  const me = useMe();
  const admin = me?.role === "admin";
  useEffect(() => {
    if (admin) window.location.replace("/admin"); // у учителя своя панель
  }, [admin]);
  if (!me || admin) return <PageLoader />;
  if (me.role === "guest") return <GuestNoRooms />;
  return <JoinForm me={me} />;
}

// Гость в комнаты учителя не входит: тесты — только для учеников с логином
function GuestNoRooms() {
  const { t } = useLang();
  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
      <h1 className="font-display text-[28px] font-bold leading-tight">{t.roomCode}</h1>
      <p className="mt-3 text-lg leading-relaxed">{t.guestNoRooms}</p>
      <Link href="/practice" className="btn btn-primary mt-6 w-full text-lg">
        {t.navPractice} →
      </Link>
    </div>
  );
}

function JoinForm({ me }: { me: Me }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Страница открывается только в браузере (после загрузки ученика), поэтому localStorage можно читать сразу
  const [unfinished] = useState(() => unfinishedTest(me.id));
  const { t, err } = useLang();

  // Войти в комнату и открыть тест
  const enter = useCallback(
    async (value: string) => {
      const room = await api<{ roomId: string; title: string; kind: string }>("/api/rooms/join", {
        method: "POST",
        body: { code: value },
      });
      // Печатание на скорость — своя страница, без офлайн-режима: открываем её здесь же, шапка остаётся.
      // Next не закрывает эту страницу, а прячет — очищаем форму вместе с переходом, чтобы потом она была пустой.
      // Игра на доске — тоже своя страница: вопрос на доске, а здесь только кнопки ответов
      if (room.kind === "typing" || room.kind === "live") {
        startTransition(() => {
          router.push(room.kind === "live" ? `/live?room=${room.roomId}` : `/typing?room=${room.roomId}`);
          setCode("");
          setBusy(false);
        });
        return;
      }
      setCurrent({ roomId: room.roomId, userId: me.id, name: me.name, title: room.title });
      // Тест — полной загрузкой страницы, чтобы браузер сохранил её для работы без интернета
      window.location.assign("/test");
    },
    [me, router],
  );

  const failed = useCallback((e: unknown) => {
    setError(e instanceof Error ? e.message : RU_TEXT.error);
    setBusy(false);
  }, []);

  useEffect(() => {
    // Пришли по QR-коду (код запомнила рамка страницы) — сразу входим в комнату
    const pending = takePendingCode();
    if (!pending) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCode(pending);
    setBusy(true);
    enter(pending).catch(failed);
  }, [me, enter, failed]);

  async function join(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    await enter(code).catch(failed);
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
      <p className="text-lg text-muted">{t.hello(me.name)}</p>
      <h1 className="mt-1 font-display text-[28px] font-bold leading-tight">{t.roomCode}</h1>
      <p className="mt-2 text-lg leading-relaxed">{t.roomCodeHint}</p>

      {unfinished && (
        <a href="/test" className="btn btn-green mt-6 w-full text-lg">
          {t.backToTest(unfinished.title)}
        </a>
      )}

      <form onSubmit={join} className="mt-6 space-y-4">
        <input
          className="input text-center font-display !text-[40px] font-bold tracking-[0.4em] !py-4"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          placeholder="0000"
          aria-label={t.roomCode}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
        />
        <ErrorText>{err(error)}</ErrorText>
        <button className="btn btn-primary w-full text-lg" disabled={busy || code.length !== 4}>
          {busy ? <Spinner /> : null}
          {t.joinRoom}
        </button>
      </form>
    </div>
  );
}
