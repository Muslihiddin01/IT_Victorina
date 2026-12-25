// Курс «Python с нуля» (/py/course): уроки по порядку. Программа — как в обычных вводных курсах
// (вывод → ввод → условия → функции → циклы → списки → строки), задачи свои.

import type { Topic } from "@/lib/js/define";

import { digits, inputOutput, mathFunctions, output } from "./basics";
import { if1, if2 } from "./conditions";
import { def1, def2 } from "./functions";
import { list1, list2 } from "./lists";
import { loop1, loop2, loop3 } from "./loops";
import { final, strings } from "./strings";

export const PY_COURSE: Topic[] = [
  output, inputOutput, digits, mathFunctions, if1, if2, def1, def2, loop1, loop2, loop3, list1, list2, strings, final,
];
