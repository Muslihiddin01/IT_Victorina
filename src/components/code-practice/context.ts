import { createContext, useContext } from "react";

import type { Practice } from "@/lib/practice/types";

// Какой язык сейчас открыт: страницы JavaScript и Python одинаковые, отличается только это
export const PracticeContext = createContext<Practice | null>(null);

export function usePractice() {
  const practice = useContext(PracticeContext);
  if (!practice) throw new Error("PracticeContext не задан");
  return practice;
}
