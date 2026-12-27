import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/ui";

import { PyTyping } from "./py-typing";

export const metadata: Metadata = { title: "Печатание Python — IT Викторина" };

// Печатание Python: /py/type — список текстов, /py/type?text=pt-if-1 — текст
export default function PyTypingPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PyTyping />
    </Suspense>
  );
}
