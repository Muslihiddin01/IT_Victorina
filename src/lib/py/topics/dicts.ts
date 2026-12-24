import { c, type Topic } from "@/lib/js/define";

import { PY_LOOP } from "../rules";

export const dicts: Topic = {
  id: "py-dicts",
  title: { ru: "Словари", tj: "Луғатҳо" },
  short: { ru: "{ключ: значение}", tj: "{калид: қимат}" },
  intro: [
    {
      text: {
        ru: "**Словарь** описывает одну вещь: у каждого значения есть имя — **ключ**. В JavaScript похожее называется объектом.",
        tj: "**Луғат** як чизро тасвир мекунад: ҳар қимат ном дорад — **калид**. Дар JavaScript чизи монанд объект ном дорад.",
      },
    },
    {
      code: c`
        car = {"number": "0101AA01", "speed": 75}
        print(car["number"])
        print(car["speed"])
      `,
    },
    {
      text: {
        ru: "Ключ пишут в кавычках, после него двоеточие и значение. Менять и добавлять — через квадратные скобки:",
        tj: "Калидро дар нохунак менависанд, баъд аз он ду нуқта ва қимат. Иваз ва илова кардан — бо қавси чоркунҷа:",
      },
    },
    {
      code: c`
        student = {"name": "Сино", "points": 10}
        student["points"] = student["points"] + 5
        student["group"] = 2
        print(student)
      `,
    },
    {
      text: {
        ru: "`.items()` в цикле даёт сразу ключ и значение. А список словарей — это уже почти настоящая база данных:",
        tj: "`.items()` дар давр якбора калид ва қиматро медиҳад. Рӯйхати луғатҳо бошад — қариб базаи маълумоти ҳақиқӣ аст:",
      },
    },
    {
      code: {
        ru: c`
          prices = {"чай": 10, "хлеб": 4}
          for name, price in prices.items():
              print(name, price)

          cars = [{"number": "A1", "speed": 50}, {"number": "B2", "speed": 90}]
          for car in cars:
              print(car["number"])
        `,
        tj: c`
          prices = {"чой": 10, "нон": 4}
          for name, price in prices.items():
              print(name, price)

          cars = [{"number": "A1", "speed": 50}, {"number": "B2", "speed": 90}]
          for car in cars:
              print(car["number"])
        `,
      },
    },
  ],
  tasks: [
    {
      id: "py-dict-read",
      title: { ru: "Карточка ученика", tj: "Варақаи хонанда" },
      text: {
        ru: "Создай словарь `student = {\"name\": \"Али\", \"age\": 13}`. Выведи две строки: имя и возраст — взяв их из словаря.",
        tj: "Луғати `student = {\"name\": \"Али\", \"age\": 13}`-ро соз. Ду сатр барор: ном ва синну сол — онҳоро аз луғат гир.",
      },
      vars: ["student"],
      cases: [[{ name: "Али", age: 13 }], [{ name: "Мадина", age: 15 }]],
      solution: c`
        print(student["name"])
        print(student["age"])
      `,
      hint: {
        ru: "Ключ — в квадратных скобках и в кавычках: `student[\"name\"]`.",
        tj: "Калид — дар қавси чоркунҷа ва нохунак: `student[\"name\"]`.",
      },
    },
    {
      id: "py-dict-update",
      title: { ru: "Плюс пять баллов", tj: "Плюс панҷ хол" },
      learn: {
        text: {
          ru: "Чтобы поменять значение, пиши ключ слева от `=`.",
          tj: "Барои иваз кардани қимат калидро аз чапи `=` навис.",
        },
        code: c`
          phone = {"model": "A5", "price": 900}
          phone["price"] = phone["price"] - 100
          print(phone["price"])
        `,
      },
      text: {
        ru: "Создай словарь `player = {\"name\": \"Сино\", \"points\": 10}`. Прибавь к `points` ещё 5 и выведи словарь целиком: `print(player)`.",
        tj: "Луғати `player = {\"name\": \"Сино\", \"points\": 10}`-ро соз. Ба `points` боз 5 илова кун ва луғатро пурра барор: `print(player)`.",
      },
      vars: ["player"],
      cases: [[{ name: "Сино", points: 10 }], [{ name: "Зарина", points: 0 }]],
      solution: c`
        player["points"] = player["points"] + 5
        print(player)
      `,
    },
    {
      id: "py-dict-total",
      title: { ru: "Сумма корзины", tj: "Ҷамъи сабад" },
      text: {
        ru: "Создай словарь `cart = {\"tea\": 10, \"bread\": 4, \"rice\": 16}` — товары и цены. Выведи каждую пару на своей строке в виде `tea: 10`, а в конце — сумму всех цен.",
        tj: "Луғати `cart = {\"tea\": 10, \"bread\": 4, \"rice\": 16}`-ро соз — молҳо ва нархҳо. Ҳар ҷуфтро дар сатри худ дар шакли `tea: 10` барор, дар охир — ҷамъи ҳамаи нархҳоро.",
      },
      vars: ["cart"],
      cases: [[{ tea: 10, bread: 4, rice: 16 }], [{ milk: 7 }], [{}]],
      solution: c`
        total = 0
        for name, price in cart.items():
            print(f"{name}: {price}")
            total = total + price
        print(total)
      `,
      require: [PY_LOOP],
      hint: {
        ru: "`for name, price in cart.items():` — и внутри `print` и прибавление к `total`.",
        tj: "`for name, price in cart.items():` — ва дар дохилаш `print` ва илова ба `total`.",
      },
    },
    {
      id: "py-dict-letters",
      title: { ru: "Сколько каких букв", tj: "Аз ҳар ҳарф чанд то" },
      learn: {
        text: {
          ru: "`in` проверяет, есть ли такой ключ в словаре.",
          tj: "`in` месанҷад, ки чунин калид дар луғат ҳаст ё не.",
        },
        code: c`
          votes = {"red": 2}
          print("red" in votes)
          print("blue" in votes)
        `,
      },
      text: {
        ru: "Создай переменную `word = \"банан\"`. Посчитай, сколько раз встречается каждая буква, — в словаре `count`, буквы в том порядке, как они встретились. Выведи `count`.",
        tj: "Тағйирёбандаи `word = \"банан\"`-ро соз. Ҳисоб кун, ки ҳар ҳарф чанд маротиба вомехӯрад, — дар луғати `count`, ҳарфҳо бо ҳамон тартибе, ки вохӯрданд. `count`-ро барор.",
      },
      vars: ["word"],
      cases: [["банан"], ["aab"], ["x"]],
      solution: c`
        count = {}
        for letter in word:
            if letter in count:
                count[letter] = count[letter] + 1
            else:
                count[letter] = 1
        print(count)
      `,
      require: [PY_LOOP],
      hint: {
        ru: "Начни с пустого `count = {}`. Если буква уже есть — прибавь 1, если нет — запиши 1.",
        tj: "Аз холии `count = {}` сар кун. Агар ҳарф аллакай бошад — 1 илова кун, агар не — 1 навис.",
      },
    },
    {
      id: "py-dict-cars",
      title: { ru: "Проект: база нарушителей", tj: "Лоиҳа: базаи вайронкунандагон" },
      text: {
        ru: "Большой радар хранит машины в списке словарей. Создай его:\n\n`cars = [{\"number\": \"A1\", \"speed\": 50}, {\"number\": \"B2\", \"speed\": 95}, {\"number\": \"C3\", \"speed\": 120}]`\n\nВыведи номера машин, которые ехали быстрее 60, — каждый на своей строке. А в конце — сколько их.",
        tj: "Радари калон мошинҳоро дар рӯйхати луғатҳо нигоҳ медорад. Онро соз:\n\n`cars = [{\"number\": \"A1\", \"speed\": 50}, {\"number\": \"B2\", \"speed\": 95}, {\"number\": \"C3\", \"speed\": 120}]`\n\nРақами мошинҳоеро, ки аз 60 тезтар мерафтанд, барор — ҳар кадомашро дар сатри худ. Дар охир — шумораи онҳоро.",
      },
      vars: ["cars"],
      cases: [
        [
          [
            { number: "A1", speed: 50 },
            { number: "B2", speed: 95 },
            { number: "C3", speed: 120 },
          ],
        ],
        [[{ number: "D4", speed: 60 }]],
        [
          [
            { number: "E5", speed: 61 },
            { number: "F6", speed: 200 },
          ],
        ],
      ],
      solution: c`
        count = 0
        for car in cars:
            if car["speed"] > 60:
                print(car["number"])
                count = count + 1
        print(count)
      `,
      require: [PY_LOOP],
    },
  ],
};
