"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { CountUp } from "@/components/count-up";
import { CheckIcon, FlameIcon } from "@/components/icons";
import { useMe } from "@/components/student-shell";
import { ErrorText, KeysLoader, PageLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { localize, RU_TEXT, useLang } from "@/lib/i18n";
import { LETTERS, OPTION_COLORS, streakBonus } from "@/lib/live-config";
import type { LiveMe } from "@/lib/types";

export function LiveGame() {
  const me = useMe();
  const roomId = useSearchParams().get("room");
  const { t } = useLang();
  if (!me) return <PageLoader />;
  if (!roomId) {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
        <h1 className="font-display text-[28px] font-bold">{t.liveTitle}</h1>
        <Link href="/join" className="btn btn-primary mt-6 w-full text-lg">
          {t.liveAnotherCode}
        </Link>
      </div>
    );
  }
  // key — другая игра начинается с чистого листа
  return <Game key={roomId} roomId={roomId} name={me.name} />;
}

function Game({ roomId, name }: { roomId: string; name: string }) {
  const { t, err, lang } = useLang();
  const [data, setData] = useState<LiveMe | null>(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [sending, setSending] = useState<number | null>(null);
  const over = useRef(false);

  const take = useCallback((next: LiveMe) => {
    setData(next);
    setOffset(next.serverNow - Date.now());
    setNow(Date.now());
    over.current = next.phase === "podium";
  }, []);

  const load = useCallback(async () => {
    try {
      take(await api<LiveMe>(`/api/rooms/${roomId}/live`));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : RU_TEXT.error);
    }
  }, [roomId, take]);

  // Телефон спрашивает раз в секунду. Игра окончена — больше не спрашиваем.
  useEffect(() => {
    const first = setTimeout(load, 0);
    const poll = setInterval(() => {
      if (!over.current) load();
    }, 1000);
    const tick = setInterval(() => setNow(Date.now()), 200);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [load]);

  async function choose(choice: number) {
    if (!data || data.myChoice !== null || sending !== null) return;
    setSending(choice);
    setError("");
    try {
      take(await api<LiveMe>(`/api/rooms/${roomId}/live`, { method: "POST", body: { n: data.n, choice } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : RU_TEXT.error);
      load();
    } finally {
      setSending(null);
    }
  }

  // Ответ открылся — телефон коротко вздрагивает (верно — один раз, неверно — дважды)
  const buzzed = useRef(0);
  useEffect(() => {
    if (!data || data.phase !== "reveal" || buzzed.current === data.n) return;
    buzzed.current = data.n;
    navigator.vibrate?.(data.myCorrect ? 80 : [70, 60, 70]);
  }, [data]);

  if (!data) {
    return error ? (
      <div className="mx-auto w-full max-w-sm py-8">
        <ErrorText>{err(error)}</ErrorText>
        <Link href="/join" className="btn btn-primary mt-6 w-full">
          {t.liveAnotherCode}
        </Link>
      </div>
    ) : (
      <PageLoader />
    );
  }

  // Этап по часам: между опросами вопрос сам переходит от чтения к ответам
  const serverNow = now + offset;
  let phase = data.phase;
  if (phase === "ready" || phase === "question") {
    phase = data.readAt !== null && serverNow < data.readAt ? "ready" : "question";
  }
  const left = data.endsAt ? Math.max(0, Math.ceil((data.endsAt - serverNow) / 1000)) : 0;
  const readLeft = data.readAt ? Math.max(0, Math.ceil((data.readAt - serverNow) / 1000)) : 0;
  const question = data.question ? localize(data.question, lang) : null;
  const inGame = phase !== "lobby" && phase !== "podium";
  // После конца времени очки «докручиваются» от старых к новым
  const gained = (phase === "reveal" || phase === "board") && data.myPoints ? data.myPoints : 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 py-4">
      {inGame && (
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-cobalt-soft px-3 py-1 font-bold text-cobalt">
            {t.liveQuestionOf(data.n, data.total)}
          </span>
          <span className="font-display font-bold tabular-nums">
            {gained ? (
              <CountUp from={data.score - gained} to={data.score} delay={700} duration={1200} format={t.livePoints} />
            ) : (
              t.livePoints(data.score)
            )}
          </span>
        </div>
      )}
      <ErrorText>{err(error)}</ErrorText>

      {phase === "lobby" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <KeysLoader className="text-[26px]" />
          <h1 className="font-display text-[26px] font-bold leading-tight">{t.liveIn(name)}</h1>
          <p className="text-lg leading-relaxed text-muted">{t.liveWatch}</p>
          <p className="rounded-full bg-cobalt-soft px-4 py-1.5 font-semibold text-cobalt">{t.livePlayers(data.joined)}</p>
        </div>
      )}

      {phase === "ready" && question && (
        <div className="flex flex-1 flex-col justify-center gap-5 text-center">
          <p className="text-lg font-semibold text-muted">{t.liveRead}</p>
          <p className="panel p-5 text-xl font-bold leading-snug" lang={question.htmlLang}>
            {question.text}
          </p>
          <p className="font-display text-[64px] font-bold leading-none text-cobalt tabular-nums">{readLeft}</p>
        </div>
      )}

      {phase === "question" && question && data.myChoice === null && (
        <>
          <Timer left={left} sec={data.sec} />
          {data.streak >= 1 && (
            <p className="live-slide flex items-center gap-2 rounded-2xl bg-[#fff0e6] px-3 py-2 text-[15px] font-semibold text-[#c2410c]">
              <FlameIcon className="size-5 flex-none" />
              {t.liveStreakHint(data.streak, streakBonus(data.streak + 1))}
            </p>
          )}
          <p className="text-lg font-bold leading-snug" lang={question.htmlLang}>
            {question.text}
          </p>
          <p className="-mt-2 text-muted">{t.liveChoose}</p>
          <div className="grid gap-3" lang={question.htmlLang}>
            {question.options.map((option, i) => (
              <OptionButton
                key={i}
                index={i}
                text={option}
                disabled={sending !== null || left === 0}
                busy={sending === i}
                onClick={() => choose(i)}
              />
            ))}
          </div>
        </>
      )}

      {phase === "question" && question && data.myChoice !== null && (
        <div className="flex flex-1 flex-col justify-center gap-5 text-center">
          <h2 className="font-display text-[28px] font-bold">{t.liveAccepted}</h2>
          <OptionButton index={data.myChoice} text={question.options[data.myChoice]} disabled />
          <p className="text-lg text-muted">{t.liveWaiting(data.answered, data.joined)}</p>
        </div>
      )}

      {(phase === "reveal" || phase === "board") && question && (
        <Outcome data={data} options={question.options} board={phase === "board"} />
      )}

      {phase === "podium" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <h1 className="font-display text-[28px] font-bold">{t.liveOver}</h1>
          {data.place !== null && (
            <span
              className={`keycap size-24 text-[44px] ${data.place <= 3 ? "!bg-sun !text-[#5c3b00]" : ""}`}
              aria-hidden
            >
              {data.place}
            </span>
          )}
          {data.place !== null && <p className="text-xl font-bold">{t.livePlace(data.place, data.joined)}</p>}
          <p className="font-display text-2xl font-bold text-cobalt">{t.livePoints(data.score)}</p>
          <p className="text-lg text-muted">{t.liveCorrectOf(data.correctCount, data.total)}</p>
          <Link href="/join" className="btn btn-primary mt-4 w-full text-lg">
            {t.liveAnotherCode}
          </Link>
        </div>
      )}
    </div>
  );
}

function Timer({ left, sec }: { left: number; sec: number }) {
  const part = Math.min(1, left / sec);
  return (
    <div className="flex items-center gap-3">
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full transition-[width] duration-200 ease-linear ${left <= 5 ? "bg-sun" : "bg-cobalt"}`}
          style={{ width: `${part * 100}%` }}
        />
      </div>
      <span className="w-8 text-right font-display text-xl font-bold tabular-nums">{left}</span>
    </div>
  );
}

function OptionButton({
  index,
  text,
  disabled = false,
  busy = false,
  onClick,
}: {
  index: number;
  text: string;
  disabled?: boolean;
  busy?: boolean;
  onClick?: () => void;
}) {
  const color = OPTION_COLORS[index % OPTION_COLORS.length];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="live-tile flex min-h-[68px] w-full items-center gap-3 rounded-[20px] px-4 py-3 text-left text-[17px] font-bold leading-snug transition-transform duration-100 enabled:active:scale-[0.97] disabled:cursor-default"
      style={{ "--tile": color.bg, "--edge": color.edge, color: color.text, animationDelay: `${index * 0.05}s` } as CSSProperties}
    >
      <span className="grid size-10 flex-none place-items-center rounded-xl bg-white/25 font-display text-lg">
        {LETTERS[index]}
      </span>
      <span className="min-w-0 flex-1">{text}</span>
      {busy && <Spinner />}
    </button>
  );
}

// После конца времени: верно или нет, сколько очков, правильный ответ и место
function Outcome({ data, options, board }: { data: LiveMe; options: string[]; board: boolean }) {
  const { t } = useLang();
  const correct = data.question?.correct ?? null;
  const tone =
    data.myChoice === null ? "bg-line text-ink" : data.myCorrect ? "bg-green text-white" : "bg-red text-white";
  return (
    <div className="flex flex-1 flex-col justify-center gap-5 text-center">
      <div className={`live-pop rounded-[24px] px-5 py-7 ${tone}`}>
        <p className="flex items-center justify-center gap-2 font-display text-[30px] font-bold">
          {data.myCorrect && <CheckIcon className="size-8" />}
          {data.myChoice === null ? t.liveTimeUp : data.myCorrect ? t.liveCorrect : t.liveWrong}
        </p>
        {data.myCorrect && data.myPoints !== null && (
          <p className="live-slide mt-1 font-display text-3xl font-bold [animation-delay:0.2s]">
            +{data.myPoints.toLocaleString("ru-RU")}
          </p>
        )}
        {data.myCorrect && data.streak >= 2 && (
          <p className="live-slide mx-auto mt-3 flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 font-semibold [animation-delay:0.45s]">
            <FlameIcon className="size-4" />
            {t.liveStreak(data.streak)}
            {data.myBonus ? ` · ${t.liveBonus(data.myBonus)}` : ""}
          </p>
        )}
      </div>
      {!data.myCorrect && correct !== null && (
        <div>
          <p className="mb-2 font-semibold text-muted">{t.liveRightAnswer}</p>
          <OptionButton index={correct} text={options[correct]} disabled />
        </div>
      )}
      {data.place !== null && <p className="text-xl font-bold">{t.livePlace(data.place, data.joined)}</p>}
      {board && <p className="text-muted">{t.liveSeeBoard}</p>}
    </div>
  );
}
