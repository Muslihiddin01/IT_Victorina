"use client";

import Link from "next/link";

import { CheckIcon } from "@/components/icons";
import { byTopic, withHomework } from "@/lib/homework-view";
import { useLang } from "@/lib/i18n";
import { pick } from "@/lib/js/define";
import type { MyHomework } from "@/lib/types";

import { Step } from "./step";

// Задачи из тренировки и печатание на скорость: ученик решает их на обычных страницах, сайт отмечает сам
export function PracticeSteps({ homework }: { homework: MyHomework }) {
  const { lang, t } = useLang();
  const { practice, typingWpm, progress } = homework;
  const solved = new Set(progress.solved);
  const next = practice.find((ref) => !solved.has(ref.id));
  const typed = typingWpm !== null && (progress.typingBest ?? 0) >= typingWpm;

  return (
    <>
      {practice.length > 0 && (
        <Step n={1} title={t.hwStepPractice} hint={t.hwProgress(solved.size, practice.length)} done={!next}>
          {next && (
            <Link href={withHomework(next.href, homework.id)} className="btn btn-primary w-full text-lg">
              {solved.size > 0 ? t.jsContinue : t.hwStartPractice} →
            </Link>
          )}
          {byTopic(practice).map(([id, refs]) => (
            <div key={id} className="mt-4">
              <p className="text-[15px] font-semibold text-muted">{pick(refs[0].topic, lang)}</p>
              <ul className="mt-1.5 divide-y divide-line overflow-hidden rounded-xl border border-line">
                {refs.map((ref) => {
                  const ok = solved.has(ref.id);
                  return (
                    <li key={ref.id}>
                      <Link
                        href={withHomework(ref.href, homework.id)}
                        className="flex items-center gap-3 px-3 py-2.5 transition hover:bg-paper"
                      >
                        <span
                          className={`grid size-6 flex-none place-items-center rounded-md ${
                            ok ? "bg-green text-white" : "border-[1.5px] border-key-edge"
                          }`}
                          aria-hidden
                        >
                          {ok && <CheckIcon className="size-4" />}
                        </span>
                        <span className="min-w-0 flex-1 leading-snug">{pick(ref.title, lang)}</span>
                        {ok && <span className="sr-only">✓</span>}
                        <span className="flex-none text-muted" aria-hidden>
                          ›
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </Step>
      )}

      {typingWpm !== null && (
        <Step
          n={practice.length > 0 ? 2 : 1}
          title={t.hwStepTyping(typingWpm)}
          hint={progress.typingBest === null ? t.hwTypingHint : t.hwTypingBest(progress.typingBest)}
          done={typed}
        >
          <Link
            href={withHomework("/typing", homework.id)}
            className={`btn w-full ${typed ? "btn-soft" : next ? "btn-soft" : "btn-primary text-lg"}`}
          >
            {typed ? t.again : t.hwStartTyping} →
          </Link>
        </Step>
      )}
    </>
  );
}
