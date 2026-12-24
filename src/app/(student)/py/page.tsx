import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/ui";

import { PyPractice } from "./py-practice";

export const metadata: Metadata = { title: "Python — IT Викторина" };

// Практика Python: /py — темы, /py?topic=keys — разминка по символам, /py?topic=py-if&task=3 — задача
export default function PyPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PyPractice />
    </Suspense>
  );
}
