import { useSyncExternalStore } from "react";

import type { Practice } from "@/lib/practice/types";

import { formatPy, judgePy, pyCheck, pyExample, pyExpected } from "./check";
import { PY_TOPICS } from "./course";
import { explainPyError } from "./errors";
import { getState, load, runPython, subscribe } from "./runner";

export const PY_PRACTICE: Practice = {
  id: "py",
  path: "/py",
  code: "python",
  title: "Python",
  lead: {
    ru: "Пиши код сам, без AI, и сразу запускай его. В каждой теме сначала короткое объяснение, потом задачи.",
    tj: "Кодро худат, бе AI навис ва фавран иҷро кун. Дар ҳар мавзӯъ аввал шарҳи кӯтоҳ, баъд масъалаҳо.",
  },
  placeholder: { ru: "# пиши код здесь", tj: "# кодро дар ин ҷо навис" },
  topics: PY_TOPICS,
  empty: "None",
  shown: "canon",
  format: formatPy,
  declare: (name, value) => `${name} = ${value}`,
  warmUp: () => void load(),
  useLoadState: () => useSyncExternalStore(subscribe, getState, () => "loading"),
  run: (code, input) => runPython({ codes: [{ code, input }] }),
  example: (task, solution) => runPython(pyExample(task, solution)),
  async check(task, solution, code, lang) {
    const [expected, reply] = await Promise.all([runPython(pyExpected(task, solution)), runPython(pyCheck(task, code))]);
    return { reply, verdict: judgePy(task, lang, code, expected, reply) };
  },
  explain: explainPyError,
};
