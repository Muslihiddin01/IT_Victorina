"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { CountUp } from "@/components/count-up";
import { HolidayCorners } from "@/components/holiday";
import { LiveBackdrop, nextOffset, SmoothBar, SmoothRing } from "@/components/live-ui";
import {
  ArrowRightIcon,
  CheckIcon,
  DownloadIcon,
  FlameIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/icons";
import { QrCode } from "@/components/qr-code";
import { QuestionImage } from "@/components/question-image";
import { ErrorText, Keycaps, Spinner } from "@/components/ui";
import { api, plural } from "@/lib/client";
import { BOARD_SEC, LETTERS, OPTION_COLORS, READ_SEC, REVEAL_SEC } from "@/lib/live-config";
import { LiveSound } from "@/lib/live-sound";
import type { LiveBoard, LivePlayer, Room } from "@/lib/types";

type Action = "start" | "next" | "pause" | "resume";

// Доска игры: учитель выводит её на проектор. Вопрос и варианты крупно, ученики отвечают с телефонов.
// Игра идёт сама: вопрос → правильный ответ → рейтинг → следующий вопрос. Учитель может поставить паузу или
// нажать «Дальше».
export function LiveBoardScreen({ room }: { room: Room }) {
  const router = useRouter();
  const [data, setData] = useState<LiveBoard | null>(null);
  const [offset, setOffset] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    try {
      const sentAt = Date.now();
      const board = await api<LiveBoard>(`/api/admin/rooms/${room.id}/live`);
      const gotAt = Date.now();
      setData(board);
      setOffset((previous) => nextOffset(previous, board.serverNow, sentAt, gotAt));
      setNow(Date.now());
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    }
  }, [room.id]);

  // Доска спрашивает раз в секунду (даже в фоне: её показывает проектор), а часы тикают чаще — для таймера
  useEffect(() => {
    const first = setTimeout(load, 0);
    const poll = setInterval(load, 1000);
    const tick = setInterval(() => setNow(Date.now()), 100);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [load]);

  const sound = useSound();

  async function act(action: Action) {
    if (busy || !data) return;
    setBusy(true);
    sound.unlock();
    try {
      await api(`/api/admin/rooms/${room.id}`, {
        method: "PATCH",
        body: { action, n: data.n, phase: data.phase },
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  // Такая же игра: те же темы, число вопросов и время, но новые вопросы и новый код
  async function duplicate() {
    setBusy(true);
    try {
      const copy = await api<{ id: string }>("/api/admin/rooms", {
        method: "POST",
        body: {
          kind: "live",
          title: room.title,
          questionCount: data?.total || room.questionCount,
          topicIds: room.topicIds,
          liveSec: room.liveSec ?? 20,
        },
      });
      router.push(`/admin/room?id=${copy.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/api/admin/rooms/${room.id}`, { method: "DELETE" });
      router.push("/admin");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
      setBusy(false);
    }
  }

  // Этап по часам: между опросами сервера вопрос сам переходит от чтения к ответам
  const serverNow = now + (offset ?? 0);
  let phase = data?.phase ?? "lobby";
  if (data && (phase === "ready" || phase === "question")) {
    phase = data.readAt !== null && serverNow < data.readAt ? "ready" : "question";
  }
  const leftMs = data?.endsAt ? Math.max(0, data.endsAt - serverNow) : 0;
  const left = Math.ceil(leftMs / 1000);
  const readLeft = data?.readAt ? Math.max(0, data.readAt - serverNow) : 0;

  useMusic(sound, data, phase, left);

  const auto = data && (phase === "reveal" || phase === "board") && (
    <AutoBar
      data={data}
      phase={phase}
      serverNow={serverNow}
      busy={busy}
      onNext={() => act("next")}
      onPause={() => act(data.paused ? "resume" : "pause")}
    />
  );

  return (
    <div className="live-bg fixed inset-0 z-50 flex flex-col overflow-y-auto text-white">
      <LiveBackdrop />
      {/* Как у учеников: когда открыт правильный ответ, весь экран плавно становится зелёным */}
      <div
        className={`live-tone pointer-events-none fixed inset-0 ${phase === "reveal" ? "live-tone-good opacity-100" : "opacity-0"}`}
        aria-hidden
      />
      {(phase === "lobby" || phase === "podium") && <HolidayCorners />}
      <TopBar data={data} room={room} sound={sound} />
      <main className="relative mx-auto flex w-full max-w-[1500px] flex-1 flex-col px-5 pb-6 sm:px-8">
        <ErrorText>{error}</ErrorText>
        {!data ? (
          <div className="grid flex-1 place-items-center">
            <Spinner className="size-8" />
          </div>
        ) : phase === "lobby" ? (
          <Lobby
            data={data}
            busy={busy}
            onStart={() => act("start")}
            onDelete={remove}
            confirm={confirmDelete}
            setConfirm={setConfirmDelete}
          />
        ) : phase === "ready" ? (
          <Ready data={data} readLeft={readLeft} />
        ) : phase === "question" || phase === "reveal" ? (
          <QuestionView
            data={data}
            reveal={phase === "reveal"}
            leftMs={leftMs}
            busy={busy}
            onSkip={() => act("next")}
            footer={auto}
          />
        ) : phase === "board" ? (
          <Leaders key={data.n} data={data} footer={auto} />
        ) : (
          <Podium
            data={data}
            roomId={room.id}
            busy={busy}
            onDuplicate={duplicate}
            onDelete={remove}
            confirm={confirmDelete}
            setConfirm={setConfirmDelete}
          />
        )}
      </main>
    </div>
  );
}

// ---- Звук: один движок на доску. Браузер включает звук только после нажатия, поэтому ловим первое нажатие.
type SoundState = { engine: LiveSound | null; ready: boolean; muted: boolean; unlock: () => void; toggle: () => void };

function useSound(): SoundState {
  const engine = useRef<LiveSound | null>(null);
  const [current, setCurrent] = useState<LiveSound | null>(null);
  const [ready, setReady] = useState(false);
  const [muted, setMuted] = useState(() => typeof window !== "undefined" && localStorage.getItem("live:sound") === "off");

  const unlock = useCallback(() => {
    engine.current ??= new LiveSound();
    const sound = engine.current;
    sound.unlock().then(() => {
      setCurrent(sound);
      setReady(sound.ready);
    });
  }, []);

  useEffect(() => {
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [unlock]);

  const toggle = useCallback(() => {
    engine.current ??= new LiveSound();
    const next = !engine.current.muted;
    engine.current.setMuted(next);
    setMuted(next);
  }, []);

  return { engine: current, ready, muted, unlock, toggle };
}

// Музыка под этап игры: лобби и рейтинг — бодрая петля, вопрос — напряжённая, конец времени — сигнал, итоги — фанфары
function useMusic(sound: SoundState, data: LiveBoard | null, phase: string, left: number) {
  const { engine, ready } = sound;
  const revealed = useRef(0);
  const cheered = useRef(false);
  const joined = useRef<number | null>(null);
  const lastTick = useRef(-1);

  // Зависим от номера вопроса, а не от data: data меняется при каждом опросе (раз в секунду)
  // и сбрасывал бы отложенный запуск музыки после фанфар
  const loaded = data !== null;
  const n = data?.n ?? 0;
  useEffect(() => {
    if (!engine || !ready || !loaded) return;
    if (phase === "lobby" || phase === "board") engine.play("lobby");
    else if (phase === "ready" || phase === "question") engine.play("question");
    else if (phase === "reveal") {
      engine.play(null);
      if (revealed.current !== n) {
        revealed.current = n;
        engine.timeUp();
      }
    } else if (phase === "podium") {
      if (cheered.current) {
        engine.play("lobby");
        return;
      }
      cheered.current = true;
      engine.play(null);
      engine.fanfare();
      const later = setTimeout(() => engine.play("lobby"), 4500);
      return () => clearTimeout(later);
    }
  }, [engine, ready, loaded, n, phase]);

  // Новый игрок в лобби — «пик»
  useEffect(() => {
    if (!data) return;
    if (engine && ready && phase === "lobby" && joined.current !== null && data.joined > joined.current) engine.pop();
    joined.current = data.joined;
  }, [engine, ready, data, phase]);

  // Последние 5 секунд — тиканье
  useEffect(() => {
    if (!engine || !ready || phase !== "question") return;
    if (left !== lastTick.current && left > 0 && left <= 5) engine.tick(left <= 3);
    lastTick.current = left;
  }, [engine, ready, phase, left]);
}

// ---- Части доски

function TopBar({ data, room, sound }: { data: LiveBoard | null; room: Room; sound: SoundState }) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const inGame = data && data.phase !== "lobby" && data.phase !== "podium";

  return (
    <header className="relative flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3 sm:px-8">
      <Link href="/admin" className="live-chip hover:bg-white/20">
        ← Комнаты
      </Link>
      {inGame ? (
        <span className="live-chip whitespace-nowrap !font-bold">
          Вопрос {data.n} из {data.total}
        </span>
      ) : (
        // На узком экране название прячем — места мало, а на проекторе оно видно
        <h1 className="hidden min-w-0 truncate font-display text-lg font-bold text-white/90 lg:block">{room.title}</h1>
      )}
      <span className="flex-1" />
      {inGame && (
        <span className="live-chip whitespace-nowrap">
          <UsersIcon className="size-4" /> {data.joined}
          <span className="mx-1 h-4 w-px bg-white/25" />
          Код <span className="font-display tracking-[0.2em]">{room.code}</span>
        </span>
      )}
      {sound.ready ? (
        // Разные key: кнопка «Включить звук» заменяется новой, и то же нажатие не выключает звук обратно
        <button key="toggle" className="live-chip hover:bg-white/20" onClick={sound.toggle} aria-pressed={!sound.muted}>
          {sound.muted ? "Звук выключен" : "Звук включён"}
        </button>
      ) : (
        <button key="unlock" className="btn btn-sm btn-white" onClick={sound.unlock}>
          <PlayIcon className="size-4" /> Включить звук
        </button>
      )}
      <button
        className="live-chip hover:bg-white/20"
        onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
      >
        {full ? "Выйти из полноэкранного" : "На весь экран"}
      </button>
    </header>
  );
}

function Lobby({
  data,
  busy,
  onStart,
  onDelete,
  confirm,
  setConfirm,
}: {
  data: LiveBoard;
  busy: boolean;
  onStart: () => void;
  onDelete: () => void;
  confirm: boolean;
  setConfirm: (value: boolean) => void;
}) {
  const host = typeof window !== "undefined" ? window.location.host : "";
  const joinUrl = typeof window !== "undefined" ? `${window.location.origin}/join?code=${data.code}` : "";
  return (
    <div className="flex flex-1 flex-col gap-7 py-4">
      <section className="live-glass mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-14 gap-y-6 rounded-[32px] px-8 py-8 text-center">
        <div>
          <p className="text-xl text-white/75">
            Зайдите на <span className="font-semibold text-white">{host}</span> и введите код
          </p>
          <Keycaps value={data.code} className="mt-4 justify-center text-[clamp(56px,9vw,120px)]" />
        </div>
        {joinUrl && (
          <div>
            <QrCode
              text={joinUrl}
              label={`QR-код для входа в игру ${data.code}`}
              className="mx-auto size-[clamp(150px,15vw,220px)] shadow-[0_20px_50px_-20px_rgb(0_0_0/0.6)]"
            />
            <p className="mt-3 text-white/70">или наведите камеру телефона</p>
          </div>
        )}
      </section>

      <section className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4">
        <p className="flex items-center gap-3 font-display text-[clamp(24px,2.6vw,36px)] font-bold">
          <span className="grid size-[1.6em] place-items-center rounded-2xl bg-white/15">
            <UsersIcon className="size-[0.8em]" />
          </span>
          {data.joined} {plural(data.joined, ["игрок", "игрока", "игроков"])}
        </p>
        <p className="text-white/70">
          {data.total} {plural(data.total, ["вопрос", "вопроса", "вопросов"])} · {data.sec} секунд на ответ
        </p>
        <button className="btn btn-white live-cta text-xl" disabled={busy || data.joined === 0} onClick={onStart}>
          {busy ? <Spinner /> : <PlayIcon className="size-5" />} Начать игру
        </button>
      </section>

      {data.joined === 0 ? (
        <p className="flex items-center justify-center gap-3 text-xl text-white/65">
          <span className="live-dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          Ждём первого игрока
        </p>
      ) : (
        <ul className="mx-auto flex max-w-6xl flex-wrap justify-center gap-3">
          {data.players.map((player) => (
            <li key={player.id} className="live-pop live-chip !px-5 !py-2.5 text-[clamp(17px,1.6vw,24px)] !font-bold">
              {player.name}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto text-center text-sm text-white/55">
        {confirm ? (
          <span className="inline-flex items-center gap-3">
            Удалить игру?
            <button className="font-semibold text-white underline" onClick={() => setConfirm(false)}>
              Отмена
            </button>
            <button className="font-semibold text-white underline" disabled={busy} onClick={onDelete}>
              Удалить
            </button>
          </span>
        ) : (
          <button className="inline-flex items-center gap-1.5 hover:text-white" onClick={() => setConfirm(true)}>
            <TrashIcon className="size-4" /> Удалить игру
          </button>
        )}
      </div>
    </div>
  );
}

function QuestionHead({ data }: { data: LiveBoard }) {
  const done = Math.min(1, (data.n - 1) / Math.max(1, data.total));
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 text-[clamp(15px,1.3vw,19px)] text-white/75">
      <span className="h-1.5 w-28 overflow-hidden rounded-full bg-white/15" aria-hidden>
        <span className="block h-full rounded-full bg-white/70" style={{ width: `${done * 100}%` }} />
      </span>
      {data.question?.topic}
    </div>
  );
}

function QuestionCard({ text, big = false }: { text: string; big?: boolean }) {
  return (
    <div
      className={`live-pop rounded-[32px] bg-white px-6 py-7 text-center font-bold leading-snug text-ink shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] sm:px-12 ${
        big ? "text-[clamp(28px,3.8vw,58px)]" : "text-[clamp(22px,2.7vw,42px)]"
      }`}
    >
      {text}
    </div>
  );
}

// Вопрос уже на доске, отвечать пока нельзя: все читают
function Ready({ data, readLeft }: { data: LiveBoard; readLeft: number }) {
  if (!data.question) return null;
  const part = Math.min(1, readLeft / (READ_SEC * 1000));
  return (
    <div className="flex flex-1 flex-col justify-center gap-8 py-6">
      <QuestionHead data={data} />
      <QuestionCard text={data.question.text} big />
      <SmoothBar
        key={data.n}
        from={part}
        to={0}
        ms={readLeft}
        className="mx-auto h-2 w-full max-w-xl bg-white/15"
        barClassName="bg-white"
      />
      <p className="text-center text-xl text-white/75">Читаем вопрос — варианты сейчас появятся</p>
    </div>
  );
}

// Кольцо таймера: убывает плавно, в последние 5 секунд — жёлтое и пульсирует
function TimerRing({ n, leftMs, total, reveal }: { n: number; leftMs: number; total: number; reveal: boolean }) {
  const part = reveal ? 0 : Math.min(1, leftMs / total);
  if (reveal) {
    return (
      <span
        className="live-pop grid size-[clamp(104px,11vw,156px)] flex-none place-items-center rounded-full bg-white/20 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.5)] ring-[12px] ring-white/10"
        aria-label="Правильный ответ"
      >
        <CheckIcon className="size-[45%]" />
      </span>
    );
  }
  const left = Math.ceil(leftMs / 1000);
  const hurry = !reveal && left <= 5;
  return (
    <div
      className={`relative size-[clamp(104px,11vw,156px)] flex-none ${hurry ? "live-throb" : ""}`}
      aria-label={reveal ? "Время вышло" : `Осталось ${left} секунд`}
    >
      {/* Кольцо крутит браузер плавно; после конца времени — пустое кольцо */}
      <SmoothRing
        key={reveal ? `done-${n}` : `run-${n}`}
        part={part}
        ms={reveal ? 0 : leftMs}
        color={hurry ? "#ffc53d" : "#ffffff"}
      />
      <span
        className={`absolute inset-0 grid place-items-center font-display text-[clamp(38px,4.6vw,64px)] font-bold tabular-nums ${
          hurry ? "text-sun" : ""
        }`}
      >
        {reveal ? <CheckIcon className="size-[0.75em] text-white/80" /> : left}
      </span>
    </div>
  );
}

function QuestionView({
  data,
  reveal,
  leftMs,
  busy,
  onSkip,
  footer,
}: {
  data: LiveBoard;
  reveal: boolean;
  leftMs: number;
  busy: boolean;
  onSkip: () => void;
  footer: ReactNode;
}) {
  const question = data.question;
  if (!question) return null;
  const correct = reveal ? question.correct : null;
  const most = Math.max(1, ...(data.counts ?? [0]));
  const answeredPart = data.joined ? data.answered / data.joined : 0;
  const rightCount = question.correct !== null ? (data.counts?.[question.correct] ?? 0) : 0;
  const rightPart = data.joined ? rightCount / data.joined : 0;

  return (
    <div className="flex flex-1 flex-col gap-5 py-3">
      <QuestionHead data={data} />
      <QuestionCard text={question.text} />

      <div className="flex flex-1 items-center justify-between gap-6">
        <TimerRing n={data.n} leftMs={leftMs} total={data.sec * 1000} reveal={reveal} />
        <div className="flex min-w-0 flex-1 justify-center">
          <QuestionImage id={question.image} className="!max-h-[28vh] !border-white/30" />
        </div>
        <div
          className={`w-[clamp(120px,12vw,170px)] flex-none rounded-[24px] px-4 py-4 text-center ${
            reveal ? "live-pop bg-black/20 backdrop-blur-md" : "live-glass"
          }`}
        >
          <p className="font-display text-[clamp(36px,4.4vw,60px)] font-bold tabular-nums leading-none">
            {reveal ? rightCount : data.answered}
          </p>
          <p className="mt-1.5 text-white/80">{reveal ? `верно из ${data.joined}` : `ответили из ${data.joined}`}</p>
          <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
            <span
              className="block h-full rounded-full bg-white transition-[width] duration-500"
              style={{ width: `${(reveal ? rightPart : answeredPart) * 100}%` }}
            />
          </span>
        </div>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {question.options.map((option, i) => {
          const color = OPTION_COLORS[i % OPTION_COLORS.length];
          const right = correct === i;
          const count = data.counts?.[i] ?? 0;
          return (
            <li
              key={i}
              className={`live-tile relative flex min-h-[clamp(76px,12vh,140px)] items-center gap-4 overflow-hidden rounded-[26px] px-5 py-4 text-[clamp(18px,2.1vw,32px)] font-bold leading-snug transition-[opacity,transform,filter] duration-500 ${
                correct !== null && !right ? "scale-[0.97] opacity-35 saturate-[0.35]" : ""
              } ${right ? "live-right" : ""}`}
              style={
                {
                  "--tile": color.bg,
                  "--edge": color.edge,
                  color: color.text,
                  animationDelay: `${i * 0.06}s`,
                } as CSSProperties
              }
            >
              <span className="grid size-[1.8em] flex-none place-items-center rounded-[14px] bg-white/25 font-display text-[0.8em] backdrop-blur-sm">
                {LETTERS[i]}
              </span>
              <span className="min-w-0 flex-1">{option}</span>
              {reveal && (
                <span className="live-pop flex flex-none items-center gap-2 rounded-full bg-black/15 px-3 py-1 font-display text-[0.85em] tabular-nums">
                  {right && <CheckIcon className="size-[1em]" />}
                  {count}
                </span>
              )}
              {reveal && (
                <span
                  className="absolute inset-x-0 bottom-0 h-2 origin-left bg-white/60 transition-transform duration-1000 ease-out"
                  style={{ transform: `scaleX(${count / most})` }}
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ul>

      {reveal ? (
        <div className="flex flex-col gap-4">
          {question.explanation && (
            <p className="live-glass rounded-[20px] px-5 py-3 text-[clamp(16px,1.5vw,22px)] leading-relaxed">
              {question.explanation}
            </p>
          )}
          {footer}
        </div>
      ) : (
        <div className="flex justify-end">
          <button className="live-chip hover:bg-white/20" disabled={busy} onClick={onSkip}>
            Закончить вопрос сейчас
          </button>
        </div>
      )}
    </div>
  );
}

// Игра сама идёт дальше: полоска показывает, сколько осталось. «Пауза» — учитель хочет объяснить.
function AutoBar({
  data,
  phase,
  serverNow,
  busy,
  onNext,
  onPause,
}: {
  data: LiveBoard;
  phase: "reveal" | "board";
  serverNow: number;
  busy: boolean;
  onNext: () => void;
  onPause: () => void;
}) {
  const total = (phase === "reveal" ? REVEAL_SEC : BOARD_SEC) * 1000;
  const leftMs = data.nextAt ? Math.max(0, data.nextAt - serverNow) : total;
  const part = data.paused ? 0 : 1 - leftMs / total;
  const last = data.n >= data.total;
  const what = phase === "reveal" ? "Рейтинг" : last ? "Итоги игры" : "Следующий вопрос";
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="min-w-[200px] flex-1">
        <p className="mb-2 text-[15px] text-white/75">
          {data.paused ? "Пауза — игра ждёт вас" : `${what} через ${Math.ceil(leftMs / 1000)} с`}
        </p>
        <SmoothBar
          key={`${data.n}-${phase}-${data.paused}`}
          from={part}
          to={data.paused ? 0 : 1}
          ms={data.paused ? 0 : leftMs}
          className="h-1.5 bg-white/15"
          barClassName="bg-white"
        />
      </div>
      <button className="live-chip !px-4 !py-2.5 hover:bg-white/20" disabled={busy} onClick={onPause}>
        {data.paused ? <PlayIcon className="size-4" /> : <PauseIcon className="size-4" />}
        {data.paused ? "Продолжить" : "Пауза"}
      </button>
      <button className="btn btn-white text-lg" disabled={busy} onClick={onNext}>
        {busy ? <Spinner /> : null} {what} <ArrowRightIcon className="size-5" />
      </button>
    </div>
  );
}

// Рейтинг после вопроса. Сначала строки стоят как до вопроса, рядом появляется «+500», очки плавно
// докручиваются до нового значения, потом строки сами переезжают на новые места.
const MOVE_AT = 2300;

function Leaders({ data, footer }: { data: LiveBoard; footer: ReactNode }) {
  const top = data.players.slice(0, data.boardTop);
  const more = data.players.length - top.length;
  const before = [...top]
    .sort((a, b) => b.score - b.gained - (a.score - a.gained) || a.place - b.place)
    .map((player) => player.id);
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMoved(true), MOVE_AT);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 py-6">
      <div className="text-center">
        <h2 className="font-display text-[clamp(30px,3.6vw,52px)] font-bold">Рейтинг</h2>
        <p className="mt-1 text-lg text-white/70">
          после вопроса {data.n} из {data.total}
        </p>
      </div>
      <ol
        className="relative"
        style={{ "--row": "clamp(62px, 8.5vh, 84px)", height: `calc(${top.length} * (var(--row) + 12px))` } as CSSProperties}
      >
        {top.map((player, index) => {
          const from = before.indexOf(player.id);
          const at = moved ? index : from;
          return (
            <LeaderRow
              key={player.id}
              player={player}
              at={at}
              place={moved ? player.place : from + 1}
              rose={moved && index < from}
              delay={from * 0.07}
            />
          );
        })}
      </ol>
      {more > 0 && (
        <p className="text-center text-white/65">
          и ещё {more} {plural(more, ["игрок", "игрока", "игроков"])}
        </p>
      )}
      <div className="mt-auto">{footer}</div>
    </div>
  );
}

function LeaderRow({
  player,
  at,
  place,
  rose,
  delay,
}: {
  player: LivePlayer;
  at: number;
  place: number;
  rose: boolean;
  delay: number;
}) {
  const first = place === 1;
  return (
    <li
      className="absolute inset-x-0 top-0 h-[var(--row)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ transform: `translateY(calc(${at} * (var(--row) + 12px)))` }}
    >
      <div
        className={`live-pop flex h-full items-center gap-4 rounded-[22px] px-5 transition-colors duration-500 ${
          first ? "bg-sun text-[#4a2f00]" : "bg-white text-ink"
        } shadow-[0_18px_40px_-22px_rgb(0_0_0/0.7)]`}
        style={{ animationDelay: `${delay}s` }}
      >
        <span
          className={`grid size-[calc(var(--row)-22px)] flex-none place-items-center rounded-2xl font-display text-[clamp(18px,1.8vw,26px)] font-bold ${
            first ? "bg-white/45" : "bg-cobalt-soft text-cobalt"
          }`}
        >
          {place}
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-2 text-[clamp(20px,2vw,28px)] font-bold">
          <span className="truncate">{player.name}</span>
          {rose && <span className="live-pop text-[0.7em] text-green">▲</span>}
        </span>
        {player.streak >= 2 && (
          <span
            className="live-pop flex flex-none items-center gap-1 rounded-full bg-[#fff0e6] px-2.5 py-1 font-bold text-[#e0561b]"
            style={{ animationDelay: `${0.5 + delay}s` }}
            title={`${player.streak} верных подряд`}
          >
            <FlameIcon className="size-4" /> {player.streak}
          </span>
        )}
        {player.gained > 0 && (
          <span
            className="live-pop flex-none rounded-full bg-green-soft px-3 py-1 font-bold text-green"
            style={{ animationDelay: `${0.6 + delay}s` }}
          >
            +{formatPoints(player.gained)}
          </span>
        )}
        <span className="w-[5.2em] flex-none text-right font-display text-[clamp(20px,2vw,28px)] font-bold tabular-nums">
          <CountUp from={player.score - player.gained} to={player.score} delay={900} duration={1300} />
        </span>
      </div>
    </li>
  );
}

function Podium({
  data,
  roomId,
  busy,
  onDuplicate,
  onDelete,
  confirm,
  setConfirm,
}: {
  data: LiveBoard;
  roomId: string;
  busy: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
  confirm: boolean;
  setConfirm: (value: boolean) => void;
}) {
  const [first, second, third] = data.players;
  const rest = data.players.slice(3);
  return (
    <div className="flex flex-1 flex-col gap-8 py-4">
      <h2 className="text-center font-display text-[clamp(32px,4vw,56px)] font-bold">Итоги игры</h2>

      <div className="mx-auto grid w-full max-w-4xl grid-cols-3 items-end gap-3 sm:gap-6">
        <Step player={second} height="h-[clamp(120px,22vh,220px)]" delay={0.9} tone="live-glass" />
        <Step
          player={first}
          height="h-[clamp(170px,32vh,320px)]"
          delay={1.6}
          tone="bg-gradient-to-b from-[#ffd666] to-[#ffb020] text-[#4a2f00] shadow-[0_30px_80px_-30px_#ffb020]"
        />
        <Step player={third} height="h-[clamp(90px,15vh,160px)]" delay={0.3} tone="live-glass" />
      </div>

      {rest.length > 0 && (
        <ol className="mx-auto flex max-w-5xl flex-wrap justify-center gap-2">
          {rest.map((player) => (
            <li key={player.id} className="live-chip">
              {player.place}. {player.name} · {formatPoints(player.score)}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-center gap-3">
        <a className="btn btn-white" href={`/api/admin/rooms/${roomId}/export`}>
          <DownloadIcon className="size-5" /> Результаты (Excel)
        </a>
        <button className="live-chip !px-4 !py-2.5 hover:bg-white/20" disabled={busy} onClick={onDuplicate}>
          <PlusIcon className="size-5" /> Такая же игра
        </button>
        <Link className="live-chip !px-4 !py-2.5 hover:bg-white/20" href="/admin">
          Все комнаты
        </Link>
        {confirm ? (
          <span className="inline-flex items-center gap-3 text-white/80">
            Удалить игру с результатами?
            <button className="font-semibold text-white underline" onClick={() => setConfirm(false)}>
              Отмена
            </button>
            <button className="font-semibold text-white underline" disabled={busy} onClick={onDelete}>
              Удалить
            </button>
          </span>
        ) : (
          <button className="inline-flex items-center gap-1.5 text-sm text-white/55 hover:text-white" onClick={() => setConfirm(true)}>
            <TrashIcon className="size-4" /> Удалить
          </button>
        )}
      </div>
    </div>
  );
}

function Step({
  player,
  height,
  delay,
  tone,
}: {
  player: LivePlayer | undefined;
  height: string;
  delay: number;
  tone: string;
}): ReactNode {
  if (!player) return <div />;
  return (
    <div className="live-rise flex flex-col items-center text-center" style={{ animationDelay: `${delay}s` }}>
      <p className="w-full truncate font-display text-[clamp(18px,2.2vw,32px)] font-bold">{player.name}</p>
      <p className="mb-2 text-white/75">
        <CountUp from={0} to={player.score} delay={delay * 1000 + 300} duration={1400} /> · верно {player.correct}
      </p>
      <div className={`grid w-full place-items-center rounded-t-[26px] ${height} ${tone}`}>
        <span className="font-display text-[clamp(44px,6vw,96px)] font-bold">{player.place}</span>
      </div>
    </div>
  );
}

function formatPoints(n: number) {
  return n.toLocaleString("ru-RU");
}
