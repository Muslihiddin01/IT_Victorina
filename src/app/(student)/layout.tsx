import type { ReactNode } from "react";

import { StudentShell } from "@/components/student-shell";

// Страницы ученика (вход по коду, тренировка, печатание, JavaScript, журнал) живут в одной рамке:
// шапка грузится один раз, а при переходе по меню меняется только содержимое страницы.
// Скобки в имени папки (student) на адрес не влияют: страницы по-прежнему /join, /practice и т. д.
export default function StudentLayout({ children }: { children: ReactNode }) {
  return <StudentShell>{children}</StudentShell>;
}
