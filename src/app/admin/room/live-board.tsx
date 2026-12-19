"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { CheckIcon, DownloadIcon, PlayIcon, PlusIcon, TrashIcon, UsersIcon } from "@/components/icons";
import { QrCode } from "@/components/qr-code";
import { QuestionImage } from "@/components/question-image";
import { ErrorText, Keycaps, Spinner } from "@/components/ui";
import { api, plural } from "@/lib/client";
import { LETTERS, OPTION_COLORS, READ_SEC } from "@/lib/live-config";
import { LiveSound } from "@/lib/live-sound";
import type { LiveBoard, LivePlayer, Room } from "@/lib/types";

// Доска игры: учитель выводит её на проектор. Вопрос и варианты крупно, ученики отвечают с телефонов.
// Учитель ведёт игру одной кнопкой: «Начать» → (вопрос идёт сам) → «Дальше» → «Следующий вопрос» → … → итоги.
export function LiveBoardScreen({ room }: { room: Room }) {
  const router = useRouter();
  const [data, setData] = useState<LiveBoard | null>(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    try {
      const board = await api<LiveBoard>(`/api/admin/rooms/${room.id}/live`);
      setData(board);
      setOffset(board.serverNow - Date.now());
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
    const tick = setInterval(() => setNow(Date.now()), 200);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [load]);

  const sound = useSound();

  async function act(action: "start" | "next" | "finish") {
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
  const serverNow = now + offset;
  let phase = data?.phase ?? "lobby";
  if (data && (phase === "ready" || phase === "question")) {
    if (data.readAt !== null && serverNow < data.readAt) phase = "ready";
    else phase = "question";
  }
  const left = data?.endsAt ? Math.max(0, Math.ceil((data.endsAt - serverNow) / 1000)) : 0;
  const readLeft = data?.readAt ? Math.max(0, data.readAt - serverNow) : 0;

  useMusic(sound, data, phase, left);

  return (
    <div className="live-bg fixed inset-0 z-50 flex flex-col overflow-y-auto text-white">
      <TopBar data={data} room={room} sound={sound} />
      <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col px-5 pb-6 sm:px-8">
        <ErrorText>{error}</ErrorText>
        {!data ? (
          <div className="grid flex-1 place-items-center">
            <Spinner className="size-8" />
          </div>
        ) : phase === "lobby" ? (
          <Lobby data={data} busy={busy} onStart={() => act("start")} onDelete={remove} confirm={confirmDelete} setConfirm={setConfirmDelete} />
        ) : phase === "ready" ? (
          <Ready data={data} readLeft={readLeft} />
        ) : phase === "question" || phase === "reveal" ? (
          <QuestionView data={data} reveal={phase === "reveal"} left={left} busy={busy} onNext={() => act("next")} />
        ) : phase === "board" ? (
          <Leaders data={data} busy={busy} onNext={() => act("next")} />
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
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 sm:px-8">
      <Link href="/admin" className="text-[15px] font-semibold text-white/70 hover:text-white">
        ← Комнаты
      </Link>
      {/* На узком экране название прячем — места мало, а на проекторе оно видно */}
      <h1 className="hidden min-w-0 flex-1 truncate font-display text-lg font-bold lg:block">{room.title}</h1>
      <span className="flex-1 lg:hidden" />
      {inGame && (
        <span className="flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 text-[15px] font-semibold">
          Код для опоздавших
          <span className="font-display tracking-[0.2em]">{room.code}</span>
        </span>
      )}
      {sound.ready ? (
        // Разные key: кнопка «Включить звук» заменяется новой, и то же нажатие не выключает звук обратно
        <button key="toggle" className="btn btn-sm live-ghost-btn" onClick={sound.toggle} aria-pressed={!sound.muted}>
          {sound.muted ? "Звук выключен" : "Звук включён"}
        </button>
      ) : (
        <button key="unlock" className="btn btn-sm btn-white" onClick={sound.unlock}>
          <PlayIcon className="size-4" /> Включить звук
        </button>
      )}
      <button
        className="btn btn-sm live-ghost-btn"
        onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}
      >
        {full ? "Выйти из полного экрана" : "На весь экран"}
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
    <div className="flex flex-1 flex-col gap-8 py-4">
      <section className="flex flex-wrap items-center justify-center gap-x-14 gap-y-6 text-center">
        <div>
          <p className="text-xl text-white/80">Зайдите на {host} и введите код</p>
          <Keycaps value={data.code} className="mt-4 justify-center text-[clamp(56px,9vw,120px)]" />
        </div>
        {joinUrl && (
          <div>
            <QrCode text={joinUrl} label={`QR-код для входа в игру ${data.code}`} className="size-[clamp(150px,17vw,230px)]" />
            <p className="mt-2 text-white/80">или наведите камеру телефона</p>
          </div>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-white/10 px-6 py-4">
        <p className="flex items-center gap-3 font-display text-[clamp(24px,2.6vw,36px)] font-bold">
          <UsersIcon className="size-[1em]" />
          {data.joined} {plural(data.joined, ["игрок", "игрока", "игроков"])}
        </p>
        <p className="text-white/80">
          {data.total} {plural(data.total, ["вопрос", "вопроса", "вопросов"])} · {data.sec} секунд на ответ
        </p>
        <button className="btn btn-white text-xl" disabled={busy || data.joined === 0} onClick={onStart}>
          {busy ? <Spinner /> : <PlayIcon className="size-5" />} Начать игру
        </button>
      </section>

      {data.joined === 0 ? (
        <p className="text-center text-xl text-white/70">Ждём первого игрока…</p>
      ) : (
        <ul className="flex flex-wrap justify-center gap-3">
          {data.players.map((player, i) => (
            <li
              key={`${i}-${player.name}`}
              className="live-pop rounded-full bg-white px-5 py-2.5 text-[clamp(17px,1.6vw,24px)] font-bold text-ink shadow-[0_4px_0_rgb(10_24_110/0.45)]"
            >
              {player.name}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto text-center text-sm text-white/60">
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
  return (
    <p className="flex flex-wrap items-center justify-center gap-3 text-[clamp(16px,1.4vw,20px)] text-white/80">
      <span className="rounded-full bg-white/15 px-3 py-1 font-bold text-white">
        Вопрос {data.n} из {data.total}
      </span>
      {data.question?.topic}
    </p>
  );
}

function QuestionCard({ text, big = false }: { text: string; big?: boolean }) {
  return (
    <div
      className={`rounded-[28px] bg-white px-6 py-6 text-center font-bold leading-snug text-ink shadow-[0_6px_0_rgb(10_24_110/0.45)] sm:px-10 ${
        big ? "text-[clamp(28px,3.8vw,56px)]" : "text-[clamp(22px,2.7vw,40px)]"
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
      <div className="mx-auto h-3 w-full max-w-xl overflow-hidden rounded-full bg-white/20">
        <div className="h-full rounded-full bg-sun transition-[width] duration-200 ease-linear" style={{ width: `${part * 100}%` }} />
      </div>
      <p className="text-center text-xl text-white/80">Читаем вопрос… ответы откроются через секунду</p>
    </div>
  );
}

function QuestionView({
  data,
  reveal,
  left,
  busy,
  onNext,
}: {
  data: LiveBoard;
  reveal: boolean;
  left: number;
  busy: boolean;
  onNext: () => void;
}) {
  const question = data.question;
  if (!question) return null;
  const correct = reveal ? question.correct : null;
  const most = Math.max(1, ...(data.counts ?? [0]));
  const last = data.n >= data.total;

  return (
    <div className="flex flex-1 flex-col gap-5 py-3">
      <QuestionHead data={data} />
      <QuestionCard text={question.text} />

      <div className="flex flex-1 items-center justify-between gap-6">
        <div
          className={`grid size-[clamp(96px,11vw,150px)] flex-none place-items-center rounded-full border-4 font-display text-[clamp(40px,5vw,68px)] font-bold tabular-nums ${
            reveal
              ? "border-white/30 bg-white/10 text-white/60"
              : left <= 5
                ? "animate-pulse border-sun bg-sun text-[#5c3b00]"
                : "border-white/40 bg-white/15"
          }`}
          aria-label={`Осталось ${left} секунд`}
        >
          {reveal ? <CheckIcon className="size-[0.8em]" /> : left}
        </div>
        <div className="flex min-w-0 flex-1 justify-center">
          <QuestionImage id={question.image} className="!max-h-[28vh] !border-white/30" />
        </div>
        <div className="flex-none text-center">
          <p className="font-display text-[clamp(40px,5vw,68px)] font-bold tabular-nums leading-none">{data.answered}</p>
          <p className="mt-1 text-white/80">ответили из {data.joined}</p>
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
              className={`relative flex min-h-[clamp(76px,12vh,140px)] items-center gap-4 overflow-hidden rounded-[22px] px-5 py-4 text-[clamp(18px,2.1vw,32px)] font-bold leading-snug transition-opacity duration-500 ${
                correct !== null && !right ? "opacity-35" : ""
              }`}
              style={{ background: color.bg, color: color.text, boxShadow: `0 6px 0 ${color.edge}` }}
            >
              <span className="keycap size-[1.8em] flex-none text-[0.85em]" style={{ color: color.edge }}>
                {LETTERS[i]}
              </span>
              <span className="min-w-0 flex-1">{option}</span>
              {reveal && (
                <span className="flex flex-none items-center gap-2 font-display tabular-nums">
                  {right && <CheckIcon className="size-[1.1em]" />}
                  {count}
                </span>
              )}
              {reveal && (
                <span
                  className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-white/70 transition-transform duration-700"
                  style={{ transform: `scaleX(${count / most})` }}
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ul>

      {reveal ? (
        <div className="flex flex-wrap items-center gap-4">
          {question.explanation ? (
            <p className="min-w-0 flex-1 rounded-2xl bg-white/12 px-5 py-3 text-[clamp(16px,1.5vw,22px)] leading-relaxed">
              {question.explanation}
            </p>
          ) : (
            <span className="flex-1" />
          )}
          <button className="btn btn-white ml-auto text-xl" disabled={busy} onClick={onNext}>
            {busy ? <Spinner /> : null} {last ? "Итоги игры →" : "Рейтинг →"}
          </button>
        </div>
      ) : (
        <div className="flex justify-end">
          <button className="btn btn-sm live-ghost-btn" disabled={busy} onClick={onNext}>
            Закончить вопрос сейчас
          </button>
        </div>
      )}
    </div>
  );
}

function Leaders({ data, busy, onNext }: { data: LiveBoard; busy: boolean; onNext: () => void }) {
  const top = data.players.slice(0, data.boardTop);
  const more = data.players.length - top.length;
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 py-6">
      <h2 className="text-center font-display text-[clamp(30px,3.6vw,52px)] font-bold">Рейтинг</h2>
      <p className="-mt-4 text-center text-lg text-white/75">
        после вопроса {data.n} из {data.total}
      </p>
      <ol className="space-y-3">
        {top.map((player) => (
          <LeaderRow key={player.place} player={player} />
        ))}
      </ol>
      {more > 0 && (
        <p className="text-center text-white/70">
          и ещё {more} {plural(more, ["игрок", "игрока", "игроков"])}
        </p>
      )}
      <div className="mt-auto flex justify-end">
        <button className="btn btn-white text-xl" disabled={busy} onClick={onNext}>
          {busy ? <Spinner /> : null} Следующий вопрос →
        </button>
      </div>
    </div>
  );
}

function LeaderRow({ player }: { player: LivePlayer }) {
  return (
    <li
      className="live-pop flex items-center gap-4 rounded-[20px] bg-white px-5 py-3 text-ink shadow-[0_5px_0_rgb(10_24_110/0.45)]"
      style={{ animationDelay: `${player.place * 0.08}s` }}
    >
      <span className="keycap size-12 flex-none text-xl">{player.place}</span>
      <span className="min-w-0 flex-1 truncate text-[clamp(20px,2vw,28px)] font-bold">{player.name}</span>
      {player.gained > 0 && (
        <span className="rounded-full bg-green-soft px-3 py-1 font-bold text-green">+{formatPoints(player.gained)}</span>
      )}
      <span className="font-display text-[clamp(20px,2vw,28px)] font-bold tabular-nums">{formatPoints(player.score)}</span>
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
        <Step player={second} height="h-[clamp(120px,22vh,220px)]" delay={0.9} tone="bg-white/25" />
        <Step player={first} height="h-[clamp(170px,32vh,320px)]" delay={1.6} tone="bg-sun text-[#5c3b00]" />
        <Step player={third} height="h-[clamp(90px,15vh,160px)]" delay={0.3} tone="bg-white/15" />
      </div>

      {rest.length > 0 && (
        <ol className="mx-auto flex max-w-5xl flex-wrap justify-center gap-2">
          {rest.map((player) => (
            <li key={player.place} className="rounded-full bg-white/12 px-4 py-2 font-semibold">
              {player.place}. {player.name} · {formatPoints(player.score)}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-center gap-3">
        <a className="btn btn-white" href={`/api/admin/rooms/${roomId}/export`}>
          <DownloadIcon className="size-5" /> Результаты (Excel)
        </a>
        <button className="btn live-ghost-btn" disabled={busy} onClick={onDuplicate}>
          <PlusIcon className="size-5" /> Такая же игра
        </button>
        <Link className="btn live-ghost-btn" href="/admin">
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
          <button className="inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white" onClick={() => setConfirm(true)}>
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
      <p className="mb-2 text-white/80">
        {formatPoints(player.score)} · верно {player.correct}
      </p>
      <div className={`grid w-full place-items-center rounded-t-[22px] ${height} ${tone}`}>
        <span className="font-display text-[clamp(44px,6vw,96px)] font-bold">{player.place}</span>
      </div>
    </div>
  );
}

function formatPoints(n: number) {
  return n.toLocaleString("ru-RU");
}
