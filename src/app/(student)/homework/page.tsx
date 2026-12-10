import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/ui";

import { HomeworkPage } from "./homework";

export const metadata: Metadata = { title: "Домашка — IT Викторина" };

// Домашние задания ученика: список заданий его группы и сдача (ZIP, GitHub, ссылка на сайт)
export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <HomeworkPage />
    </Suspense>
  );
}
