import type { Metadata } from "next";

import { MyJournalPage } from "./my-journal";

export const metadata: Metadata = { title: "Журнал — IT Викторина" };

// Журнал ученика: его оценки за тесты, рекорд печатания и пройденные темы JavaScript
export default function JournalPage() {
  return <MyJournalPage />;
}
