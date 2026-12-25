"use client";

import { CodePractice } from "@/components/code-practice/practice";
import { PY_COURSE_PRACTICE } from "@/lib/py/practice";

export function PyCourse() {
  return <CodePractice practice={PY_COURSE_PRACTICE} />;
}
