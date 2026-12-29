"use client";

import { useState } from "react";

import type { PracticeSection } from "@/lib/types";

type Topic = PracticeSection["topics"][number];

// Задачи из «Тренировки» на дом: можно отметить тему целиком или раскрыть её и выбрать отдельные задачи
export function PracticePicker({
  sections,
  chosen,
  onChange,
}: {
  sections: PracticeSection[];
  chosen: Set<string>;
  onChange: (chosen: Set<string>) => void;
}) {
  // Раскрыт один раздел и одна тема: форма остаётся короткой. При правке сразу виден раздел с выбранными задачами.
  const [open, setOpen] = useState<string | null>(
    () => sections.find((section) => countIn(section.topics, chosen) > 0)?.id ?? null,
  );
  const [openTopic, setOpenTopic] = useState<string | null>(null);

  function toggle(ids: string[], on: boolean) {
    const next = new Set(chosen);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  }

  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
      {sections.map((section) => {
        const count = countIn(section.topics, chosen);
        const shown = open === section.id;
        return (
          <div key={section.id}>
            <button
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-paper"
              aria-expanded={shown}
              onClick={() => setOpen(shown ? null : section.id)}
            >
              <span className="min-w-0 flex-1 font-semibold">{section.title}</span>
              {count > 0 && (
                <span className="rounded-full bg-cobalt px-2 py-0.5 text-[13px] font-bold text-white">{count}</span>
              )}
              <Arrow open={shown} />
            </button>
            {shown && (
              <ul className="border-t border-line bg-paper/60 py-1">
                {section.topics.map((topic, i) => (
                  <TopicRow
                    key={topic.id}
                    topic={topic}
                    number={i + 1}
                    chosen={chosen}
                    open={openTopic === topic.id}
                    onOpen={() => setOpenTopic(openTopic === topic.id ? null : topic.id)}
                    onToggle={toggle}
                  />
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

function countIn(topics: Topic[], chosen: Set<string>) {
  return topics.reduce((sum, topic) => sum + topic.tasks.filter((task) => chosen.has(task.id)).length, 0);
}

function TopicRow({
  topic,
  number,
  chosen,
  open,
  onOpen,
  onToggle,
}: {
  topic: Topic;
  number: number;
  chosen: Set<string>;
  open: boolean;
  onOpen: () => void;
  onToggle: (ids: string[], on: boolean) => void;
}) {
  const count = countIn([topic], chosen);
  const total = topic.tasks.length;
  return (
    <li>
      <div className="flex items-center gap-1 pr-2 hover:bg-white">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-2 pl-3">
          <input
            type="checkbox"
            className="size-5 flex-none"
            checked={count === total}
            ref={(el) => {
              if (el) el.indeterminate = count > 0 && count < total;
            }}
            onChange={() => onToggle(topic.tasks.map((task) => task.id), count < total)}
          />
          <span className="min-w-0 text-[15px] leading-snug">
            {number}. {topic.title}
          </span>
        </label>
        <button
          type="button"
          className="flex flex-none items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-muted hover:text-ink"
          aria-expanded={open}
          aria-label={`Задачи темы «${topic.title}»`}
          onClick={onOpen}
        >
          <span className="tabular-nums">{count > 0 ? `${count} из ${total}` : total}</span>
          <Arrow open={open} />
        </button>
      </div>
      {open && (
        <ul className="mb-1 ml-6 border-l-2 border-line pl-2">
          {topic.tasks.map((task, i) => (
            <li key={task.id}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-white">
                <input
                  type="checkbox"
                  className="size-[18px] flex-none"
                  checked={chosen.has(task.id)}
                  onChange={(e) => onToggle([task.id], e.target.checked)}
                />
                <span className="min-w-0 text-[15px] leading-snug">
                  {i + 1}. {task.title}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function Arrow({ open }: { open: boolean }) {
  return (
    <span className={`flex-none text-muted transition-transform ${open ? "rotate-90" : ""}`} aria-hidden>
      ›
    </span>
  );
}

// Название по выбранным задачам, если учитель не написал своё: «Python с нуля: Условия»
export function suggestTitle(sections: PracticeSection[], chosen: Set<string>, typingWpm: number | null) {
  const topics = sections.flatMap((section) =>
    section.topics
      .filter((topic) => topic.tasks.some((task) => chosen.has(task.id)))
      .map((topic) => ({ section: section.title, title: topic.title })),
  );
  if (topics.length === 0) return typingWpm === null ? "" : `Печатание: ${typingWpm} слов в минуту`;
  const rest = topics.length > 2 ? ` и ещё ${topics.length - 2}` : "";
  return `${topics[0].section}: ${topics
    .slice(0, 2)
    .map((topic) => topic.title)
    .join(", ")}${rest}`.slice(0, 120);
}
