// Курс «Python с нуля» (/py/course): уроки по порядку, нагрузка растёт понемногу. Задачи свои.
// print (2 урока, только числа) → input (2, только числа) → только строки → строки и числа вместе →
// 2 дополнительных урока → условия → циклы → списки → свои функции → работа со строками → итог.

import type { Topic } from "@/lib/js/define";

import { digits, inputOutput } from "./basics";
import { if1, if2 } from "./conditions";
import { mathFunctions, sepEnd } from "./extra";
import { def1, def2 } from "./functions";
import { list1, list2 } from "./lists";
import { loop1, loop2, loop3 } from "./loops";
import { numbers, variables } from "./numbers";
import { final, strings } from "./strings";
import { output, textInput } from "./text";

export const PY_COURSE: Topic[] = [
  numbers, variables, inputOutput, digits,
  output, textInput,
  sepEnd, mathFunctions,
  if1, if2, loop1, loop2, loop3, list1, list2, def1, def2, strings, final,
];
