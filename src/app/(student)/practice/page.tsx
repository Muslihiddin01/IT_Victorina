import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/ui";

import { Practice } from "./practice";

export const metadata: Metadata = { title: "Тренировка — IT Викторина" };

// Тренировка: ученик в любое время выбирает тему и решает вопросы, правильный ответ виден сразу.
// Suspense — потому что страница читает тему из адреса (useSearchParams)
export default function PracticePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Practice />
    </Suspense>
  );
}
