"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { CountUp } from "@/components/count-up";
import { SantaHat } from "@/components/holiday";
import { CheckIcon, ClockIcon, CrossIcon, FlameIcon } from "@/components/icons";
import { LiveBackdrop, nextOffset, SmoothBar } from "@/components/live-ui";
import { useMe } from "@/components/student-shell";
import { ErrorText, KeysLoader, PageLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { LangSwitch, localize, RU_TEXT, useLang } from "@/lib/i18n";
import { LETTERS, OPTION_COLORS, streakBonus } from "@/lib/live-config";
import type { LiveMe } from "@/lib/types";

type Tone = "good" | "bad" | "none" | null;

export function LiveGame() {
  const me = useMe();
  const roomId = useSearchParams().get("room");
  const { t } = useLang();
  if (!me) return <PageLoader />;
  if (!roomId) {
    return (
      <Stage>
        <div className="flex flex-1 flex-col justify-center py-8">
          <h1 className="font-display text-[28px] font-bold">{t.liveTitle}</h1>
          <Link href="/join" className="btn btn-white mt-6 w-full text-lg">
            {t.liveAnotherCode}
          </Link>
        </div>
      </Stage>
    );
  }
  // key — другая игра начинается с чистого листа
  return <Game key={roomId} roomId={roomId} name={me.name} />;
}

// Телефон в игре выглядит так же, как доска учителя: тёмный цветной фон на весь экран, белый текст.
// Меню ученика на время игры прячем — ничего не должно отвлекать.
// После ответа весь экран плавно окрашивается (tone): верно — зелёный, неверно — красный.
function Stage({
  children,
  tone = null,
  left,
  right,
}: {
  children: ReactNode;
  tone?: Tone;
  left?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="live-bg fixed inset-0 z-50 flex flex-col overflow-y-auto text-white">
      <LiveBackdrop />
      <div
        className={`live-tone pointer-events-none fixed inset-0 ${tone ? `live-tone-${tone} opacity-100` : "opacity-0"}`}
        aria-hidden
      />
      <header className="relative mx-auto flex w-full max-w-lg items-center justify-between gap-3 px-4 pt-4">
        {left ?? (
          <span className="flex items-center gap-1.5" aria-hidden>
            <span className="relative grid size-8 place-items-center rounded-[10px] bg-white font-display text-sm font-bold text-cobalt">
              I
              <SantaHat className="-left-2.5 -top-4 w-8" />
            </span>
            <span className="grid size-8 place-items-center rounded-[10px] bg-white font-display text-sm font-bold text-cobalt">
              T
            </span>
          </span>
        )}
        <div className="flex items-center gap-2">
          {right}
          <LangSwitch tone="dark" />
        </div>
      </header>
      <div className="relative mx-auto flex w-full max-w-lg flex-1 flex-col px-4">{children}</div>
    </div>
  );
}

function Game({ roomId, name }: { roomId: string; name: string }) {
  const { t, err, lang } = useLang();
  const [data, setData] = useState<LiveMe | null>(null);
  const [offset, setOffset] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [sending, setSending] = useState<number | null>(null);
  const over = useRef(false);

  const take = useCallback((next: LiveMe, sentAt: number) => {
    const gotAt = Date.now();
    setData(next);
    setOffset((previous) => nextOffset(previous, next.serverNow, sentAt, gotAt));
    setNow(gotAt);
    over.current = next.phase === "podium";
  }, []);

  // Запрос к игре: заодно замеряем, когда отправили, — для точных часов
  const request = useCallback(
    async (init?: { method: "POST"; body: { n: number; choice: number } }) => {
      const sentAt = Date.now();
      take(await api<LiveMe>(`/api/rooms/${roomId}/live`, init), sentAt);
    },
    [roomId, take],
  );

  const load = useCallback(async () => {
    try {
      await request();
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : RU_TEXT.error);
    }
  }, [request]);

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
      await request({ method: "POST", body: { n: data.n, choice } });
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
    return (
      <Stage>
        {error ? (
          <div className="py-8">
            <ErrorText>{err(error)}</ErrorText>
            <Link href="/join" className="btn btn-white mt-6 w-full">
              {t.liveAnotherCode}
            </Link>
          </div>
        ) : (
          <div className="grid flex-1 place-items-center">
            <Spinner className="size-8" />
          </div>
        )}
      </Stage>
    );
  }

  // Этап по часам: между опросами вопрос сам переходит от чтения к ответам
  const serverNow = now + (offset ?? 0);
  let phase = data.phase;
  if (phase === "ready" || phase === "question") {
    phase = data.readAt !== null && serverNow < data.readAt ? "ready" : "question";
  }
  const leftMs = data.endsAt ? Math.max(0, data.endsAt - serverNow) : 0;
  const left = Math.ceil(leftMs / 1000);
  const readLeft = data.readAt ? Math.max(0, Math.ceil((data.readAt - serverNow) / 1000)) : 0;
  const question = data.question ? localize(data.question, lang) : null;
  const inGame = phase !== "lobby" && phase !== "podium";
  const outcome = (phase === "reveal" || phase === "board") && question !== null;
  // После конца времени очки «докручиваются» от старых к новым
  const gained = outcome && data.myPoints ? data.myPoints : 0;
  const tone: Tone = outcome ? (data.myChoice === null ? "none" : data.myCorrect ? "good" : "bad") : null;

  return (
    <Stage
      tone={tone}
      left={inGame ? <span className="live-chip whitespace-nowrap !px-3 !py-1.5 text-sm !font-bold">{t.liveQuestionOf(data.n, data.total)}</span> : undefined}
      right={
        inGame ? (
          <span className="live-chip whitespace-nowrap !px-3 !py-1.5 font-display text-sm !font-bold tabular-nums">
            {gained ? (
              <CountUp from={data.score - gained} to={data.score} delay={700} duration={1200} format={t.livePoints} />
            ) : (
              t.livePoints(data.score)
            )}
          </span>
        ) : undefined
      }
    >
      <div className="flex flex-1 flex-col gap-5 py-5">
        <ErrorText>{err(error)}</ErrorText>

        {phase === "lobby" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
            <KeysLoader className="text-[26px]" />
            <h1 className="font-display text-[28px] font-bold leading-tight">{t.liveIn(name)}</h1>
            <p className="text-lg leading-relaxed text-white/75">{t.liveWatch}</p>
            <p className="live-chip">{t.livePlayers(data.joined)}</p>
          </div>
        )}

        {phase === "ready" && question && (
          <div className="flex flex-1 flex-col justify-center gap-6 text-center">
            <p className="text-lg font-semibold text-white/75">{t.liveRead}</p>
            <p
              className="live-pop rounded-[24px] bg-white p-5 text-xl font-bold leading-snug text-ink shadow-[0_24px_60px_-28px_rgb(0_0_0/0.7)]"
              lang={question.htmlLang}
            >
              {question.text}
            </p>
            <p className="font-display text-[64px] font-bold leading-none tabular-nums">{readLeft}</p>
          </div>
        )}

        {phase === "question" && question && data.myChoice === null && (
          <>
            <div className="flex items-center gap-3">
              <SmoothBar
                key={data.n}
                from={Math.min(1, leftMs / (data.sec * 1000))}
                to={0}
                ms={leftMs}
                className="h-3 flex-1 bg-white/15"
                barClassName={left <= 5 ? "bg-sun" : "bg-white"}
              />
              <span className={`w-8 text-right font-display text-xl font-bold tabular-nums ${left <= 5 ? "text-sun" : ""}`}>
                {left}
              </span>
            </div>
            {data.streak >= 1 && (
              <p className="live-slide flex items-center gap-2 rounded-2xl border border-[#ffb38a]/40 bg-[#ff7a45]/20 px-3 py-2 text-[15px] font-semibold text-[#ffd9c4]">
                <FlameIcon className="size-5 flex-none text-[#ff9a5c]" />
                {t.liveStreakHint(data.streak, streakBonus(data.streak + 1))}
              </p>
            )}
            <p className="text-xl font-bold leading-snug" lang={question.htmlLang}>
              {question.text}
            </p>
            <p className="-mt-2 text-white/70">{t.liveChoose}</p>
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
          <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
            <span className="live-pop grid size-24 place-items-center rounded-full bg-white/15 ring-8 ring-white/5">
              <CheckIcon className="size-12" />
            </span>
            <h2 className="font-display text-[32px] font-bold leading-tight">{t.liveAccepted}</h2>
            <div className="w-full">
              <OptionButton index={data.myChoice} text={question.options[data.myChoice]} disabled />
            </div>
            <p className="live-chip">{t.liveWaiting(data.answered, data.joined)}</p>
          </div>
        )}

        {outcome && question && <Outcome data={data} options={question.options} board={phase === "board"} />}

        {phase === "podium" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <h1 className="font-display text-[32px] font-bold">{t.liveOver}</h1>
            {data.place !== null && (
              <span
                className={`live-pop grid size-28 place-items-center rounded-[32px] font-display text-[52px] font-bold ${
                  data.place <= 3
                    ? "bg-gradient-to-b from-[#ffd666] to-[#ffb020] text-[#4a2f00] shadow-[0_24px_60px_-20px_#ffb020]"
                    : "live-glass"
                }`}
                aria-hidden
              >
                {data.place}
              </span>
            )}
            {data.place !== null && <p className="text-xl font-bold">{t.livePlace(data.place, data.joined)}</p>}
            <p className="font-display text-3xl font-bold">
              <CountUp from={0} to={data.score} delay={300} duration={1200} format={t.livePoints} />
            </p>
            <p className="text-lg text-white/75">{t.liveCorrectOf(data.correctCount, data.total)}</p>
            <Link href="/join" className="btn btn-white mt-4 w-full text-lg">
              {t.liveAnotherCode}
            </Link>
          </div>
        )}
      </div>
    </Stage>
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

// После конца времени: экран уже окрашен (Stage tone). Здесь — большой значок, очки, серия,
// правильный ответ (если ошибся) и карточка с местом внизу.
function Outcome({ data, options, board }: { data: LiveMe; options: string[]; board: boolean }) {
  const { t } = useLang();
  const correct = data.question?.correct ?? null;
  const missed = data.myChoice === null;
  const Icon = missed ? ClockIcon : data.myCorrect ? CheckIcon : CrossIcon;
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <span
          key={`${data.n}-${data.myCorrect}`}
          className="live-pop grid size-28 place-items-center rounded-full bg-white/20 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.5)] ring-[10px] ring-white/10"
        >
          <Icon className="size-14" />
        </span>
        <h2 className="font-display text-[44px] font-bold leading-none">
          {missed ? t.liveTimeUp : data.myCorrect ? t.liveCorrect : t.liveWrong}
        </h2>
        {data.myCorrect && data.myPoints !== null && (
          <p className="live-slide rounded-full bg-white px-7 py-2 font-display text-[32px] font-bold tabular-nums text-[#08724a] shadow-[0_16px_40px_-16px_rgb(0_0_0/0.45)] [animation-delay:0.2s]">
            +{data.myPoints.toLocaleString("ru-RU")}
          </p>
        )}
        {data.myCorrect && data.streak >= 2 && (
          <p className="live-slide flex items-center gap-1.5 rounded-full bg-black/15 px-4 py-1.5 font-semibold [animation-delay:0.45s]">
            <FlameIcon className="size-4 text-[#ffd27a]" />
            {t.liveStreak(data.streak)}
            {data.myBonus ? ` · ${t.liveBonus(data.myBonus)}` : ""}
          </p>
        )}
        {!data.myCorrect && correct !== null && (
          <div className="live-slide w-full text-left [animation-delay:0.2s]">
            <p className="mb-2 text-center font-semibold text-white/85">{t.liveRightAnswer}</p>
            <OptionButton index={correct} text={options[correct]} disabled />
          </div>
        )}
      </div>

      {data.place !== null && (
        <div className="flex items-center gap-4 rounded-[24px] bg-black/20 p-4 backdrop-blur-md">
          <span className="grid size-14 flex-none place-items-center rounded-2xl bg-white font-display text-2xl font-bold text-ink">
            {data.place}
          </span>
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight">{t.livePlace(data.place, data.joined)}</p>
            {board && <p className="mt-0.5 text-white/75">{t.liveSeeBoard}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
