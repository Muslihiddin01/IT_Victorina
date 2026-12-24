"use client";

import { CodePractice } from "@/components/code-practice/practice";
import { SymbolsCard, SymbolsWarmUp } from "@/components/code-practice/symbols";
import { PY_PRACTICE } from "@/lib/py/practice";

export function PyPractice() {
  return (
    <CodePractice
      practice={PY_PRACTICE}
      extra={{ topic: "keys", card: (open) => <SymbolsCard onOpen={open} />, page: (back) => <SymbolsWarmUp onBack={back} /> }}
    />
  );
}
