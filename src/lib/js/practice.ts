import type { Practice } from "@/lib/practice/types";

import { checkRequest, exampleRequest, expectedRequest, judge, runRequest } from "./check";
import { TOPICS } from "./course";
import { explainError } from "./errors";
import { runCode, warmUp } from "./runner";
import { formatValue } from "./vars";

export const JS_PRACTICE: Practice = {
  id: "js",
  path: "/js",
  code: "js",
  title: "JavaScript",
  lead: {
    ru: "Пиши настоящий код и сразу запускай его. В каждой теме сначала короткое объяснение, потом задачи.",
    tj: "Коди ҳақиқӣ навис ва фавран иҷро кун. Дар ҳар мавзӯъ аввал шарҳи кӯтоҳ, баъд масъалаҳо.",
  },
  placeholder: { ru: "// пиши код здесь", tj: "// кодро дар ин ҷо навис" },
  topics: TOPICS,
  empty: "undefined",
  shown: "text",
  format: formatValue,
  declare: (name, value) => `let ${name} = ${value};`,
  warmUp,
  useLoadState: () => "ready",
  run: (code) => runCode(runRequest(code)),
  play: (code) => runCode(runRequest(code)),
  example: (task, solution) => runCode(exampleRequest(task, solution)),
  async check(task, solution, code, lang) {
    const [expected, reply] = await Promise.all([
      runCode(expectedRequest(task, solution)),
      runCode(checkRequest(task, code)),
    ]);
    return { reply, verdict: judge(task, lang, code, expected, reply) };
  },
  explain: explainError,
};
