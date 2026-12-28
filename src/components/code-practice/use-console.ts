import { useState } from "react";

import type { Reply } from "@/lib/js/check";
import type { Practice } from "@/lib/practice/types";

type Session = { code: string; answers: string[]; seed: number };

// Консоль: запускает код, а когда он ждёт input(), принимает ответ ученика и продолжает.
// Продолжает тот код, который запустили: правки в редакторе подействуют после нового запуска.
export function useConsole(practice: Practice) {
  const [reply, setReply] = useState<Reply | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);

  async function play(next: Session) {
    setBusy(true);
    const result = await practice.play(next.code, next.answers, next.seed);
    setSession(next);
    setReply(result);
    setBusy(false);
  }

  return {
    reply,
    busy,
    step: session?.answers.length ?? 0,
    start: (code: string) => play({ code, answers: [], seed: Math.floor(Math.random() * 1e9) }),
    answer: (value: string) => {
      if (session && !busy) void play({ ...session, answers: [...session.answers, value] });
    },
    show: (next: Reply | null) => {
      setSession(null);
      setReply(next);
    },
  };
}
