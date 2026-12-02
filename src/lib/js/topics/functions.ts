import { c, type Topic } from "../define";
import { NO_MATH_MAX, USE_LOOP } from "../rules";

export const functions: Topic = {
  id: "functions",
  title: { ru: "Функции", tj: "Функсияҳо" },
  short: { ru: "function, параметры и return", tj: "function, параметрҳо ва return" },
  intro: [
    {
      text: {
        ru: "**Функция** — это кусок кода с именем. Один раз написал — и вызываешь сколько угодно раз: имя и скобки.",
        tj: "**Функсия** — ин як қисми код бо ном аст. Як бор менависӣ — ва чанд бор, ки хоҳӣ, даъват мекунӣ: ном ва қавсҳо.",
      },
    },
    {
      code: {
        ru: c`
          function sayHello() {
            console.log("Привет!");
          }

          sayHello();
          sayHello();
        `,
        tj: c`
          function sayHello() {
            console.log("Салом!");
          }

          sayHello();
          sayHello();
        `,
      },
    },
    {
      text: {
        ru: "Функции можно передать данные — **параметры**. Они пишутся в скобках и внутри работают как переменные:",
        tj: "Ба функсия маълумот додан мумкин — **параметрҳо**. Онҳо дар қавс навишта мешаванд ва дар дохил мисли тағйирёбандаҳо кор мекунанд:",
      },
    },
    {
      code: {
        ru: c`
          function greet(name) {
            console.log("Привет, " + name + "!");
          }

          greet("Али");
          greet("Мадина");
        `,
        tj: c`
          function greet(name) {
            console.log("Салом, " + name + "!");
          }

          greet("Али");
          greet("Мадина");
        `,
      },
    },
    {
      text: {
        ru: "Самое важное — `return`. Он **возвращает** результат тому, кто вызвал функцию. Результат можно положить в переменную, вывести или посчитать с ним что-то ещё:",
        tj: "Аз ҳама муҳим — `return`. Он натиҷаро ба касе, ки функсияро даъват кард, **бармегардонад**. Натиҷаро дар тағйирёбанда гузоштан, баровардан ё бо он боз чизе ҳисоб кардан мумкин:",
      },
    },
    {
      code: c`
        function double(n) {
          return n * 2;
        }

        let x = double(5);
        console.log(x);
        console.log(double(10) + 1);
      `,
    },
    {
      text: {
        ru: "`console.log` внутри функции только печатает на экран, а `return` отдаёт значение. В задачах этой темы функция должна именно **возвращать** ответ через `return`. После `return` функция сразу заканчивается.\n\nЕсть и короткая запись — стрелочная функция:",
        tj: "`console.log` дар дохили функсия танҳо ба экран чоп мекунад, аммо `return` қиматро бармегардонад. Дар масъалаҳои ин мавзӯъ функсия бояд ҷавобро маҳз бо `return` **баргардонад**. Баъд аз `return` функсия фавран тамом мешавад.\n\nНавишти кӯтоҳ ҳам ҳаст — функсияи тирчадор:",
      },
    },
    {
      code: c`
        const square = (n) => n * n;
        console.log(square(4));
      `,
    },
  ],
  tasks: [
    {
      id: "fn-square",
      title: { ru: "Квадрат", tj: "Квадрат" },
      text: {
        ru: "Напиши функцию `square(n)`, которая **возвращает** квадрат числа `n` — число, умноженное само на себя.\n\nНапример, `square(5)` возвращает `25`.",
        tj: "Функсияи `square(n)`-ро навис, ки квадрати адади `n`-ро **бармегардонад** — адад, ки ба худаш зарб шудааст.\n\nМасалан, `square(5)` `25`-ро бармегардонад.",
      },
      fn: "square",
      calls: [[5], [0], [-3], [12]],
      starter: c`
        function square(n) {
          {{yourCode}}
        }

        console.log(square(5));
      `,
      solution: c`
        function square(n) {
          return n * n;
        }
      `,
    },
    {
      id: "fn-greet",
      title: { ru: "Приветствие", tj: "Саломдиҳӣ" },
      text: {
        ru: "Напиши функцию `greet(name)`, которая возвращает строку приветствия.\n\nНапример, `greet(\"Али\")` возвращает `\"{{hello}}, Али!\"`.",
        tj: "Функсияи `greet(name)`-ро навис, ки сатри саломро бармегардонад.\n\nМасалан, `greet(\"Али\")` `\"{{hello}}, Али!\"`-ро бармегардонад.",
      },
      words: { hello: { ru: "Привет", tj: "Салом" } },
      fn: "greet",
      calls: [["Али"], ["Мадина"], ["Сино"]],
      starter: c`
        function greet(name) {
          {{yourCode}}
        }

        console.log(greet("Али"));
      `,
      solution: c`
        function greet(name) {
          return "{{hello}}, " + name + "!";
        }
      `,
    },
    {
      id: "fn-even",
      title: { ru: "Чётное?", tj: "Ҷуфт?" },
      text: {
        ru: "Напиши функцию `isEven(n)`: она возвращает `true`, если `n` чётное, и `false`, если нечётное.\n\n`true` и `false` пишутся без кавычек.",
        tj: "Функсияи `isEven(n)`-ро навис: агар `n` ҷуфт бошад, `true`, агар тоқ бошад, `false` бармегардонад.\n\n`true` ва `false` бе нохунак навишта мешаванд.",
      },
      fn: "isEven",
      calls: [[4], [7], [0], [13], [100]],
      starter: c`
        function isEven(n) {
          {{yourCode}}
        }

        console.log(isEven(4));
        console.log(isEven(7));
      `,
      solution: c`
        function isEven(n) {
          return n % 2 === 0;
        }
      `,
      hint: {
        ru: "Сравнение `n % 2 === 0` само по себе уже даёт `true` или `false`.",
        tj: "Муқоисаи `n % 2 === 0` худ аз худ `true` ё `false` медиҳад.",
      },
    },
    {
      id: "fn-max3",
      title: { ru: "Наибольшее из трёх", tj: "Калонтарин аз се" },
      text: {
        ru: "Напиши функцию `max3(a, b, c)`, которая возвращает наибольшее из трёх чисел. Без `Math.max`!",
        tj: "Функсияи `max3(a, b, c)`-ро навис, ки калонтарини се ададро бармегардонад. Бе `Math.max`!",
      },
      fn: "max3",
      calls: [
        [1, 2, 3],
        [9, 4, 1],
        [5, 8, 2],
        [-1, -7, -3],
        [4, 4, 4],
      ],
      starter: c`
        function max3(a, b, c) {
          {{yourCode}}
        }

        console.log(max3(1, 2, 3));
      `,
      solution: c`
        function max3(a, b, c) {
          let max = a;
          if (b > max) max = b;
          if (c > max) max = c;
          return max;
        }
      `,
      forbid: [NO_MATH_MAX],
      hint: {
        ru: "Запомни первое число как самое большое, а потом сравни с ним остальные.",
        tj: "Адади аввалро ҳамчун калонтарин дар хотир гир, баъд дигаронро бо он муқоиса кун.",
      },
    },
    {
      id: "fn-sum-to",
      title: { ru: "Сумма до n", tj: "Ҷамъ то n" },
      text: {
        ru: "Напиши функцию `sumTo(n)`, которая возвращает сумму всех чисел от 1 до `n`. Внутри функции понадобится цикл.",
        tj: "Функсияи `sumTo(n)`-ро навис, ки ҷамъи ҳамаи ададҳоро аз 1 то `n` бармегардонад. Дар дохили функсия давр лозим мешавад.",
      },
      fn: "sumTo",
      calls: [[1], [4], [10], [100]],
      starter: c`
        function sumTo(n) {
          {{yourCode}}
        }

        console.log(sumTo(4));
      `,
      solution: c`
        function sumTo(n) {
          let sum = 0;
          for (let i = 1; i <= n; i++) {
            sum += i;
          }
          return sum;
        }
      `,
      require: [USE_LOOP],
    },
  ],
};
