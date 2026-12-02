import type { Metadata } from "next";
import { Suspense } from "react";

import { FullScreenLoader } from "@/components/ui";

import { JsPractice } from "./js-practice";

export const metadata: Metadata = { title: "JavaScript — IT Викторина" };

// Практика JavaScript: /js — темы, /js?topic=if — объяснение темы, /js?topic=if&task=3 — задача
export default function JsPage() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <JsPractice />
    </Suspense>
  );
}
