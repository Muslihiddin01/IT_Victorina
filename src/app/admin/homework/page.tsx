import { Suspense } from "react";

import { Spinner } from "@/components/ui";

import { HomeworkAdmin } from "./homework-admin";

// Домашние задания: учитель задаёт их группе и смотрит, кто что сдал (?id= — одно задание)
export default function HomeworkPage() {
  return (
    <Suspense fallback={<Spinner className="size-6 text-cobalt" />}>
      <HomeworkAdmin />
    </Suspense>
  );
}
