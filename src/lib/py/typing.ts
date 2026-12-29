// Печатание Python (/py/type): ученик перепечатывает готовый код, видит, что он вывел, и отвечает на один вопрос.
// Разделы идут по урокам курса «Python с нуля»: сначала только числа, потом текст. Готовых решений задач курса здесь быть не должно.
// Код — только латиница и символы: ученик не переключает раскладку. Всё сверяет npm run check:python.

import type { L } from "@/lib/js/define";

export type TypingText = {
  id: string; // постоянный: по нему хранится результат ученика
  title: L;
  code: string;
  input?: string[]; // что сайт введёт, когда код спросит через input()
  // Вопрос: что выведет программа, если поменять кусок кода (change) или ввод (input)
  ask: {
    change?: [from: string, to: string];
    input?: string[];
    was?: string; // спрашиваем про одну строку вывода: какой она была; без was — про весь вывод
    options: [correct: string, ...wrong: string[]]; // правильный — первый, на странице они перемешаны
    why: L;
  };
};
export type TypingTopic = { id: string; title: L; tasks: TypingText[] };

export const TYPING_PASS = 95; // точность в процентах, с которой текст засчитан
export const MAX_SPEED = 999; // знаков в минуту: быстрее человек не печатает

const both = (ru: string, tj: string): L => ({ ru, tj });

export const PY_TYPING: TypingTopic[] = [
  {
    id: "pt-num",
    title: both("Числа и переменные", "Ададҳо ва тағйирёбандаҳо"),
    tasks: [
      {
        id: "pt-num-1",
        title: both("Калькулятор", "Калкулятор"),
        code: `print(7 + 3)
print(20 - 8)
print(6 * 4)
print(5, 10, 15)`,
        ask: {
          change: ["6 * 4", "6 + 4"],
          was: "24",
          options: ["10", "24", "64"],
          why: both(
            "`*` — это умножение, `+` — сложение. Теперь 6 + 4 = 10.",
            "`*` — зарб, `+` — ҷамъ аст. Акнун 6 + 4 = 10.",
          ),
        },
      },
      {
        id: "pt-num-2",
        title: both("Две переменные", "Ду тағйирёбанда"),
        code: `a = 12
b = 5
print(a + b)
print(a - b)
print(a * b)`,
        ask: {
          change: ["b = 5", "b = 2"],
          was: "17",
          options: ["14", "17", "122"],
          why: both(
            "Теперь в `b` лежит 2, поэтому a + b — это 12 + 2 = 14.",
            "Акнун дар `b` 2 аст, барои ҳамин a + b — ин 12 + 2 = 14.",
          ),
        },
      },
      {
        id: "pt-num-3",
        title: both("Очки в игре", "Холҳо дар бозӣ"),
        code: `points = 10
print(points)
points = points + 5
print(points)
points = points * 2
print(points)`,
        ask: {
          change: ["points + 5", "points + 10"],
          was: "30",
          options: ["40", "30", "35"],
          why: both(
            "Было 10, прибавили 10 — стало 20. Потом умножили на 2 — 40.",
            "10 буд, 10 илова кардем — 20 шуд. Баъд ба 2 зарб кардем — 40.",
          ),
        },
      },
    ],
  },
  {
    id: "pt-io",
    title: both("Ввод чисел", "Воридкунии ададҳо"),
    tasks: [
      {
        id: "pt-io-4",
        title: both("Площадь комнаты", "Масоҳати ҳуҷра"),
        code: `width = int(input())
length = int(input())
area = width * length
print(width, length)
print(area)`,
        input: ["4", "6"],
        ask: {
          input: ["5", "6"],
          was: "24",
          options: ["30", "24", "11"],
          why: both(
            "Теперь `width` — это 5, поэтому площадь 5 * 6 = 30.",
            "Акнун `width` — 5 аст, барои ҳамин масоҳат 5 * 6 = 30.",
          ),
        },
      },
      {
        id: "pt-io-2",
        title: both("Сколько до ста", "То сад чанд сол"),
        code: `age = int(input())
left = 100 - age
print(age)
print(left)`,
        input: ["12"],
        ask: {
          input: ["30"],
          was: "88",
          options: ["70", "88", "130"],
          why: both(
            "В `age` попало 30, поэтому `left` — это 100 - 30 = 70.",
            "Ба `age` 30 афтод, пас `left` — ин 100 - 30 = 70.",
          ),
        },
      },
      {
        id: "pt-io-3",
        title: both("Пицца на всех", "Питса барои ҳама"),
        code: `price = int(input())
count = int(input())
total = price * count
friends = 4
part = total / friends
print(total)
print(friends)
print(part)`,
        input: ["60", "2"],
        ask: {
          change: ["friends = 4", "friends = 5"],
          was: "30.0",
          options: ["24.0", "30.0", "600.0"],
          why: both(
            "Вся пицца стоит 60 * 2 = 120. Делим на пятерых: 120 / 5 = 24.0.",
            "Ҳамаи питса 60 * 2 = 120 меистад. Ба панҷ нафар тақсим мекунем: 120 / 5 = 24.0.",
          ),
        },
      },
    ],
  },
  {
    id: "pt-div",
    title: both("Ввод: деление и остаток", "Воридкунӣ: тақсим ва бақия"),
    tasks: [
      {
        id: "pt-div-1",
        title: both("Конфеты", "Конфетҳо"),
        code: `candy = 17
kids = 5
print(candy // kids)
print(candy % kids)`,
        ask: {
          change: ["kids = 5", "kids = 3"],
          options: ["5\n2", "3\n2", "2\n5"],
          why: both(
            "17 // 3 = 5: каждому по 5 конфет, это 15. Осталось 17 - 15 = 2.",
            "17 // 3 = 5: ба ҳар кас 5 конфет, ин 15 аст. 17 - 15 = 2 монд.",
          ),
        },
      },
      {
        id: "pt-div-2",
        title: both("Цифры года", "Рақамҳои сол"),
        code: `year = 2026
first = year // 1000
last = year % 10
print(year)
print(first)
print(last)`,
        ask: {
          change: ["2026", "1998"],
          was: "6",
          options: ["8", "1", "6"],
          why: both(
            "Остаток от деления на 10 — это последняя цифра числа, у 1998 она 8.",
            "Бақияи тақсим ба 10 — рақами охирини адад аст, дар 1998 он 8 аст.",
          ),
        },
      },
      {
        id: "pt-div-3",
        title: both("До праздника", "То ид"),
        code: `# Days before the holiday
days = int(input())
weeks = days // 7
rest = days % 7
hours = days * 24
print(days)
print(weeks)
print(rest)
print(hours)`,
        input: ["45"],
        ask: {
          input: ["21"],
          was: "3",
          options: ["0", "3", "7"],
          why: both(
            "21 день — это ровно 3 недели, лишних дней нет. Остаток — 0.",
            "21 рӯз — айнан 3 ҳафта аст, рӯзи зиёдатӣ нест. Бақия — 0.",
          ),
        },
      },
    ],
  },
  {
    id: "pt-str",
    title: both("Только текст", "Танҳо матн"),
    tasks: [
      {
        id: "pt-str-1",
        title: both("Мой класс", "Синфи ман"),
        code: `print("My class")
print("We learn Python")
print("It is fun!")`,
        ask: {
          change: ["It is fun!", "Python"],
          was: "It is fun!",
          options: ["Python", '"Python"', "It is fun!"],
          why: both(
            "Выводится то, что стоит внутри кавычек. Сами кавычки на экран не попадают.",
            "Он чизе мебарояд, ки дар дохили нохунак аст. Худи нохунак дар экран намебарояд.",
          ),
        },
      },
      {
        id: "pt-io-1",
        title: both("Привет по имени", "Салом бо ном"),
        code: `name = input()
print("Hello,", name)
print("Nice to meet you!")`,
        input: ["Madina"],
        ask: {
          change: [", name)", ', "name")'],
          was: "Hello, Madina",
          options: ["Hello, name", "Hello, Madina", "Hello, input"],
          why: both(
            "`name` без кавычек — переменная, в ней лежит Madina. `\"name\"` в кавычках — просто слово name.",
            "`name` бе нохунак — тағйирёбанда, дар он Madina аст. `\"name\"` дар нохунак — танҳо калимаи name.",
          ),
        },
      },
      {
        id: "pt-str-2",
        title: both("Любимый город", "Шаҳри дӯстдошта"),
        code: `city = "Dushanbe"
text = "I love " + city
print(city)
print(text + "!")`,
        ask: {
          change: ['"I love "', '"I love"'],
          was: "I love Dushanbe!",
          options: ["I loveDushanbe!", "I love Dushanbe!", "I love city!"],
          why: both(
            "`+` склеивает тексты вплотную. Пробел нужно поставить самому, внутри кавычек.",
            "`+` матнҳоро бе фосила мечаспонад. Фосиларо худат бояд дар дохили нохунак гузорӣ.",
          ),
        },
      },
    ],
  },
  {
    id: "pt-out",
    title: both("Текст и числа вместе", "Матн ва ададҳо якҷоя"),
    tasks: [
      {
        id: "pt-out-1",
        title: both("Знакомство", "Шиносоӣ"),
        code: `print("Hello!")
print("My name is Amir")
print("I am", 12)`,
        ask: {
          change: ["12", "10 + 5"],
          was: "I am 12",
          options: ["I am 15", "I am 10 + 5", "I am 105"],
          why: both(
            "Числа без кавычек Python сначала складывает, потом выводит: 10 + 5 = 15.",
            "Ададҳои бе нохунакро Python аввал ҷамъ мекунад, баъд мебарорад: 10 + 5 = 15.",
          ),
        },
      },
      {
        id: "pt-out-2",
        title: both("Чек из магазина", "Чеки мағоза"),
        code: `print("SHOP")
print("Bread", 4)
print("Milk", 9)
print("Total:", 4 + 9)`,
        ask: {
          change: ["4 + 9", '"4 + 9"'],
          was: "Total: 13",
          options: ["Total: 4 + 9", "Total: 13", "Total: 49"],
          why: both(
            "В кавычках — это уже текст. Python его не считает, а выводит как есть.",
            "Дар дохили нохунак ин аллакай матн аст. Python онро ҳисоб намекунад, айнан мебарорад.",
          ),
        },
      },
      {
        id: "pt-out-4",
        title: both("Текст или число", "Матн ё адад"),
        code: `a = input()
b = int(input())
print("Text:", a + a)
print("Number:", b + b)`,
        input: ["5", "5"],
        ask: {
          input: ["7", "5"],
          was: "Text: 55",
          options: ["Text: 77", "Text: 14", "Text: 55"],
          why: both(
            "`a` прочитали без `int`, поэтому это текст. Плюс склеивает два текста: 77.",
            "`a`-ро бе `int` хондем, барои ҳамин он матн аст. Плюс ду матнро мечаспонад: 77.",
          ),
        },
      },
    ],
  },
  {
    id: "pt-math",
    title: both("Дополнительно", "Иловагӣ"),
    tasks: [
      {
        id: "pt-out-3",
        title: both("Старт ракеты", "Парвози мушак"),
        code: `print("Rocket start")
print(3, end=" ")
print(2, end=" ")
print(1, end=" ")
print("GO!")
print("  ^")
print(" |#|")
print(" |#|")
print("  *")`,
        ask: {
          change: ['1, end=" "', '1, end=""'],
          was: "3 2 1 GO!",
          options: ["3 2 1GO!", "3 2 1 GO!", "321GO!"],
          why: both(
            "`end` ставится в конце своего `print`. После 1 теперь пусто, поэтому GO! приклеилось к ней.",
            "`end` дар охири `print`-и худаш меистад. Акнун баъди 1 чизе нест, барои ҳамин GO! ба он часпид.",
          ),
        },
      },
      {
        id: "pt-math-1",
        title: both("Четыре функции", "Чор функсия"),
        code: `print(abs(-15))
print(max(4, 11, 7))
print(min(4, 11, 7))
print(round(3.8))`,
        ask: {
          change: ["3.8", "3.2"],
          was: "4",
          options: ["3", "4", "3.2"],
          why: both(
            "`round` округляет до ближайшего целого: 3.2 ближе к 3, а 3.8 — к 4.",
            "`round` то адади бутуни наздиктарин яклухт мекунад: 3.2 ба 3 наздиктар аст, 3.8 — ба 4.",
          ),
        },
      },
      {
        id: "pt-math-2",
        title: both("Цены", "Нархҳо"),
        code: `milk = 9
bread = 4
cheese = 35
print(max(milk, bread, cheese))
print(min(milk, bread, cheese))
print(milk + bread + cheese)`,
        ask: {
          change: ["bread = 4", "bread = 12"],
          was: "4",
          options: ["9", "4", "12"],
          why: both(
            "Теперь цены 9, 12 и 35. Самая маленькая — 9.",
            "Акнун нархҳо 9, 12 ва 35 ҳастанд. Хурдтаринаш — 9.",
          ),
        },
      },
      {
        id: "pt-math-3",
        title: both("Библиотека math", "Китобхонаи math"),
        code: `import math

score = 7.3
print(score)
print(math.floor(score))
print(math.ceil(score))
print(round(score))

side = math.sqrt(64)
print(side)`,
        ask: {
          change: ["7.3", "5.9"],
          was: "8",
          options: ["6", "5", "8"],
          why: both(
            "`math.ceil` всегда округляет вверх: после 5.9 идёт 6.",
            "`math.ceil` ҳамеша ба боло яклухт мекунад: баъди 5.9 адади 6 меояд.",
          ),
        },
      },
    ],
  },
  {
    id: "pt-if",
    title: both("Условия: if и else", "Шартҳо: if ва else"),
    tasks: [
      {
        id: "pt-if-1",
        title: both("Нужна ли куртка", "Куртка лозим аст?"),
        code: `temp = int(input())
if temp < 10:
    print("Take a jacket")
else:
    print("No jacket")
print("Bye!")`,
        input: ["5"],
        ask: {
          input: ["10"],
          options: ["No jacket\nBye!", "Take a jacket\nBye!", "Bye!"],
          why: both(
            "10 не меньше 10, поэтому работает `else`. А `Bye!` стоит без отступа и выводится всегда.",
            "10 аз 10 хурд нест, барои ҳамин `else` кор мекунад. `Bye!` бе фосила навишта шудааст ва ҳамеша мебарояд.",
          ),
        },
      },
      {
        id: "pt-if-2",
        title: both("Жизни в игре", "Ҷонҳо дар бозӣ"),
        code: `lives = 1
lives = lives - 1
if lives == 0:
    print("Game over")
else:
    print("Play!")
    print("Lives:", lives)`,
        ask: {
          change: ["lives = 1", "lives = 3"],
          options: ["Play!\nLives: 2", "Play!\nLives: 3", "Game over"],
          why: both(
            "Было 3, вторая строка отняла 1 — осталось 2. Это не 0, значит работает `else`.",
            "3 буд, сатри дуюм 1-ро кам кард — 2 монд. Ин 0 нест, пас `else` кор мекунад.",
          ),
        },
      },
      {
        id: "pt-if-3",
        title: both("Радар", "Радар"),
        code: `# Speed radar
limit = 60
speed = int(input())
print("Speed:", speed)
if speed > limit:
    over = speed - limit
    print("Too fast by", over)
    print("Fine:", over * 5)
else:
    print("OK")
print("Drive safely!")`,
        input: ["75"],
        ask: {
          change: ["limit = 60", "limit = 80"],
          was: "Too fast by 15",
          options: ["OK", "Too fast by 15", "Too fast by 5"],
          why: both(
            "75 не больше 80, условие неверно — работает `else`.",
            "75 аз 80 зиёд нест, шарт нодуруст аст — `else` кор мекунад.",
          ),
        },
      },
    ],
  },
];

const TEXTS = new Map(PY_TYPING.flatMap((topic) => topic.tasks.map((task) => [task.id, { topic, task }] as const)));

export function findTypingText(id: string) {
  return TEXTS.get(id) ?? null;
}

// Результат ученика. Хранится в js_solutions.code: сам код и так известен.
export type TypingMark = {
  accuracy: number; // проценты
  speed: number; // знаков в минуту
  right: boolean; // верно ли ответил на вопрос в первый раз
};

export function readMark(text: string | undefined): TypingMark | null {
  if (!text) return null;
  try {
    const mark = JSON.parse(text) as TypingMark;
    return typeof mark.accuracy === "number" && typeof mark.speed === "number" ? mark : null;
  } catch {
    return null;
  }
}

// Лучшая попытка остаётся: сначала смотрим на точность, потом на скорость. Ответ — всегда самый первый.
export function bestMark(old: TypingMark | null, next: TypingMark): TypingMark {
  if (!old) return next;
  const better = next.accuracy > old.accuracy || (next.accuracy === old.accuracy && next.speed > old.speed);
  return { ...(better ? next : old), right: old.right };
}
