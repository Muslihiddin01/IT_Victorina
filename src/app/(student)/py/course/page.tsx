import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/ui";

import { PyCourse } from "./py-course";

export const metadata: Metadata = { title: "Python с нуля — IT Викторина" };

// Курс: /py/course — уроки, /py/course?topic=pc-if&task=3 — задача
export default function PyCoursePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PyCourse />
    </Suspense>
  );
}
