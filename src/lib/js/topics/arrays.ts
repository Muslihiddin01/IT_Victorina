import { c, type Rule, type Topic } from "../define";
import { NO_MATH_MAX } from "../rules";

// Массив можно перебрать циклом или методом — подходит любой способ
const WALK: Rule = {
  pattern: /\b(for|while)\s*\(|\.(reduce|forEach|filter)\s*\(/,
  message: {
    ru: "Пройди по массиву циклом: `for (const n of nums) { ... }`.",
    tj: "Массивро бо давр аз назар гузарон: `for (const n of nums) { ... }`.",
  },
};

export const arrays: Topic = {
  id: "arrays",
  title: { ru: "Массивы", tj: "Массивҳо" },
  short: { ru: "Списки значений и их перебор", tj: "Рӯйхати қиматҳо ва аз назар гузаронидани онҳо" },
  intro: [
    {
      text: {
        ru: "**Массив** — это список значений в одной переменной. Его пишут в квадратных скобках через запятую:",
        tj: "**Массив** — ин рӯйхати қиматҳо дар як тағйирёбанда аст. Онро дар қавсҳои квадратӣ бо вергул менависанд:",
      },
    },
    {
      code: {
        ru: c`
          let fruits = ["яблоко", "банан", "груша"];
          console.log(fruits);
          console.log(fruits.length);
          console.log(fruits[0]);
          console.log(fruits[2]);
        `,
        tj: c`
          let fruits = ["себ", "банан", "нок"];
          console.log(fruits);
          console.log(fruits.length);
          console.log(fruits[0]);
          console.log(fruits[2]);
        `,
      },
    },
    {
      text: {
        ru: "У каждого элемента есть номер — **индекс**. Нумерация начинается с **нуля**: первый элемент — `fruits[0]`, последний — `fruits[fruits.length - 1]`.\n\n`.length` — сколько элементов в массиве. `push` добавляет новый элемент в конец, а по индексу элемент можно заменить:",
        tj: "Ҳар элемент рақам дорад — **индекс**. Шумориш аз **сифр** сар мешавад: элементи аввал — `fruits[0]`, охирин — `fruits[fruits.length - 1]`.\n\n`.length` — шумораи элементҳои массив. `push` элементи навро ба охир илова мекунад, ва бо индекс элементро иваз кардан мумкин:",
      },
    },
    {
      code: c`
        let nums = [5, 8];
        nums.push(13);
        console.log(nums);
        nums[0] = 100;
        console.log(nums);
      `,
    },
    {
      text: {
        ru: "Чтобы пройти по всем элементам, используют цикл. Счётчик `i` идёт от 0 до последнего индекса:",
        tj: "Барои аз назар гузаронидани ҳамаи элементҳо давр истифода мебаранд. Ҳисобгари `i` аз 0 то индекси охирин меравад:",
      },
    },
    {
      code: c`
        let nums = [3, 1, 4, 1, 5];
        let sum = 0;
        for (let i = 0; i < nums.length; i++) {
          console.log(i, nums[i]);
          sum += nums[i];
        }
        console.log(sum);
      `,
    },
    {
      text: {
        ru: "Если индекс не нужен, есть короткий цикл `for...of` — он сразу даёт каждый элемент по очереди:",
        tj: "Агар индекс лозим набошад, даври кӯтоҳи `for...of` ҳаст — он ҳар элементро бо навбат медиҳад:",
      },
    },
    {
      code: c`
        let names = ["Али", "Сино", "Мадина"];
        for (const name of names) {
          console.log(name);
        }
      `,
    },
  ],
  tasks: [
    {
      id: "arr-first-last",
      title: { ru: "Первый и последний", tj: "Аввал ва охир" },
      learn: {
        text: {
          ru: "Индексы начинаются с 0, а `.length` — сколько всего элементов. Поэтому последний индекс на 1 меньше длины.",
          tj: "Индексҳо аз 0 сар мешаванд, `.length` бошад — шумораи ҳамаи элементҳо. Бинобар ин индекси охирин аз дарозӣ 1 кам аст.",
        },
        code: c`
          let colors = ["red", "green", "blue", "white"];
          console.log(colors[1]);
          console.log(colors.length);
          console.log(colors[colors.length - 2]);
        `,
      },
      text: {
        ru: "Выведи первый элемент массива `arr`, а на следующей строке — последний.\n\nПри проверке массивы будут разной длины, поэтому последний элемент ищи через `arr.length`.",
        tj: "Элементи аввали массиви `arr`-ро барор, дар сатри навбатӣ — охиринро.\n\nҲангоми санҷиш массивҳо дарозии гуногун доранд, бинобар ин элементи охиринро бо `arr.length` ёб.",
      },
      inputs: ["arr"],
      cases: [[[3, 8, 1, 5]], [["a", "b"]], [[42]], [[10, 20, 30]]],
      solution: c`
        console.log(arr[0]);
        console.log(arr[arr.length - 1]);
      `,
    },
    {
      id: "arr-sum",
      title: { ru: "Сумма массива", tj: "Ҷамъи массив" },
      learn: {
        text: {
          ru: "`for (const p of prices)` по очереди кладёт в `p` каждый элемент массива — индексы не нужны.",
          tj: "`for (const p of prices)` ҳар элементи массивро навбат ба навбат ба `p` мегузорад — индексҳо лозим нестанд.",
        },
        code: c`
          let prices = [10, 25, 5];
          for (const p of prices) {
            console.log(p * 2);
          }
        `,
      },
      text: {
        ru: "Выведи сумму всех чисел массива `nums`. Если массив пустой, сумма — `0`.",
        tj: "Ҷамъи ҳамаи ададҳои массиви `nums`-ро барор. Агар массив холӣ бошад, ҷамъ — `0`.",
      },
      inputs: ["nums"],
      cases: [[[1, 2, 3, 4]], [[10, -5, 7]], [[100]], [[]]],
      solution: c`
        let sum = 0;
        for (const n of nums) {
          sum += n;
        }
        console.log(sum);
      `,
      require: [WALK],
    },
    {
      id: "arr-max",
      title: { ru: "Самое большое", tj: "Калонтарин" },
      text: {
        ru: "Найди самое большое число в массиве `nums` и выведи его. Без `Math.max`!\n\nВнимание: числа могут быть отрицательными.",
        tj: "Адади калонтаринро дар массиви `nums` ёб ва барор. Бе `Math.max`!\n\nДиққат: ададҳо метавонанд манфӣ бошанд.",
      },
      inputs: ["nums"],
      cases: [[[3, 9, 2]], [[-5, -1, -8]], [[7]], [[1, 5, 5, 2]]],
      solution: c`
        let max = nums[0];
        for (const n of nums) {
          if (n > max) {
            max = n;
          }
        }
        console.log(max);
      `,
      forbid: [NO_MATH_MAX],
      hint: {
        ru: "Начни с `let max = nums[0]` (а не с нуля!) и сравни с ним каждый элемент.",
        tj: "Аз `let max = nums[0]` сар кун (на аз сифр!) ва ҳар элементро бо он муқоиса кун.",
      },
    },
    {
      id: "arr-evens",
      title: { ru: "Только чётные", tj: "Танҳо ҷуфтҳо" },
      learn: {
        text: {
          ru: "Начни с пустого массива `[]` и добавляй в него нужные элементы через `.push(...)`.",
          tj: "Аз массиви холӣ `[]` сар кун ва элементҳои лозимиро бо `.push(...)` илова кун.",
        },
        code: c`
          let nums = [1, 2, 3];
          let doubled = [];
          for (const n of nums) {
            doubled.push(n * 2);
          }
          console.log(doubled);
        `,
      },
      text: {
        ru: "Создай новый массив только из чётных чисел массива `nums` (в том же порядке) и выведи его целиком: `console.log(evens)`.\n\nМассив выводится так: `[2, 4, 6]`. Пустой массив — `[]`.",
        tj: "Аз ададҳои ҷуфти массиви `nums` массиви нав соз (бо ҳамон тартиб) ва онро пурра барор: `console.log(evens)`.\n\nМассив чунин бароварда мешавад: `[2, 4, 6]`. Массиви холӣ — `[]`.",
      },
      inputs: ["nums"],
      cases: [[[1, 2, 3, 4, 5, 6]], [[7, 9]], [[10, 0, 3]]],
      solution: c`
        let evens = [];
        for (const n of nums) {
          if (n % 2 === 0) {
            evens.push(n);
          }
        }
        console.log(evens);
      `,
      require: [WALK],
      hint: {
        ru: "Начни с пустого массива `let evens = []` и добавляй в него через `evens.push(n)`.",
        tj: "Аз массиви холии `let evens = []` сар кун ва ба он бо `evens.push(n)` илова кун.",
      },
    },
    {
      id: "arr-count",
      title: { ru: "Сколько раз?", tj: "Чанд маротиба?" },
      text: {
        ru: "Посчитай, сколько раз значение `item` встречается в массиве `items`, и выведи это число.",
        tj: "Ҳисоб кун, ки қимати `item` дар массиви `items` чанд маротиба вомехӯрад, ва ин ададро барор.",
      },
      inputs: ["items", "item"],
      cases: [
        [["red", "blue", "red", "green", "red"], "red"],
        [[1, 2, 3, 2], 2],
        [["Али", "Сино"], "Мадина"],
      ],
      solution: c`
        let count = 0;
        for (const x of items) {
          if (x === item) {
            count++;
          }
        }
        console.log(count);
      `,
      require: [WALK],
    },
  ],
};
