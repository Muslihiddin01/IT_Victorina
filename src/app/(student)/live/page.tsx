import type { Metadata } from "next";
import { Suspense } from "react";

import { PageLoader } from "@/components/ui";

import { LiveGame } from "./live";

export const metadata: Metadata = { title: "Игра — IT Викторина" };

// Игра на доске: вопрос на экране учителя, а здесь, в телефоне, — кнопки ответов, очки и место
export default function LivePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <LiveGame />
    </Suspense>
  );
}
