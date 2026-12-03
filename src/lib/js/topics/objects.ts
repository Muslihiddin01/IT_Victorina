import { c, type Topic } from "../define";

export const objects: Topic = {
  id: "objects",
  title: { ru: "Объекты", tj: "Объектҳо" },
  short: { ru: "Поля, точка и массивы объектов", tj: "Майдонҳо, нуқта ва массиви объектҳо" },
  intro: [
    {
      text: {
        ru: "**Объект** хранит несколько значений об одной вещи. У каждого значения есть имя — **ключ** (его ещё называют полем). Объект пишут в фигурных скобках:",
        tj: "**Объект** якчанд қиматро дар бораи як чиз нигоҳ медорад. Ҳар қимат ном дорад — **калид** (онро майдон ҳам меноманд). Объектро дар қавсҳои фигурӣ менависанд:",
      },
    },
    {
      code: c`
        let student = {
          name: "Али",
          age: 12,
          city: "Душанбе",
        };

        console.log(student);
        console.log(student.name);
        console.log(student.age + 1);
      `,
    },
    {
      text: {
        ru: "Значение берут через точку: `student.name`. Так же его можно поменять или добавить новое поле:",
        tj: "Қиматро бо нуқта мегиранд: `student.name`. Ҳамин тавр онро иваз кардан ё майдони нав илова кардан мумкин:",
      },
    },
    {
      code: c`
        let student = { name: "Али", age: 12 };
        student.age = 13;
        student.grade = 5;
        console.log(student);
      `,
    },
    {
      text: {
        ru: "Часто объекты лежат в массиве — например, список учеников. Перебираем массив циклом и у каждого объекта берём нужное поле:",
        tj: "Аксар вақт объектҳо дар массив меистанд — масалан, рӯйхати хонандагон. Массивро бо давр аз назар мегузаронем ва аз ҳар объект майдони лозимиро мегирем:",
      },
    },
    {
      code: c`
        let students = [
          { name: "Али", score: 80 },
          { name: "Сино", score: 45 },
          { name: "Мадина", score: 95 },
        ];

        for (const s of students) {
          console.log(s.name, s.score);
        }
      `,
    },
  ],
  tasks: [
    {
      id: "obj-card",
      title: { ru: "Карточка ученика", tj: "Варақаи хонанда" },
      learn: {
        text: {
          ru: "Объект пишут в фигурных скобках: `ключ: значение` через запятую. Значение берут через точку.",
          tj: "Объектро дар қавсҳои фигурӣ менависанд: `калид: қимат` бо вергул. Қиматро бо нуқта мегиранд.",
        },
        code: c`
          let book = { title: "Шоҳнома", pages: 500 };
          console.log(book.title);
          console.log(book.pages);
        `,
      },
      text: {
        ru: "Создай объект `student` с двумя полями: `name` со значением `\"Зарина\"` и `age` со значением `13`.\n\nВыведи сначала имя, потом возраст — через точку: `student.name` и `student.age`.",
        tj: "Объекти `student`-ро бо ду майдон соз: `name` бо қимати `\"Зарина\"` ва `age` бо қимати `13`.\n\nАввал номро, баъд синнро барор — бо нуқта: `student.name` ва `student.age`.",
      },
      solution: c`
        let student = { name: "Зарина", age: 13 };
        console.log(student.name);
        console.log(student.age);
      `,
      require: [
        {
          pattern: /\bstudent\s*=\s*\{/,
          message: { ru: "Создай объект: `let student = { ... }`.", tj: "Объект соз: `let student = { ... }`." },
        },
        {
          pattern: /console\.log\(\s*student\.name\s*\)[\s\S]*console\.log\(\s*student\.age\s*\)/,
          message: {
            ru: "Выводи через точку: `console.log(student.name)`, потом `console.log(student.age)`.",
            tj: "Бо нуқта барор: `console.log(student.name)`, баъд `console.log(student.age)`.",
          },
        },
      ],
    },
    {
      id: "obj-user",
      title: { ru: "Анкета", tj: "Анкета" },
      text: {
        ru: "Создай объект `user` с полями `name: \"Али\"` и `age: 12`. Выведи строку вида `{{nameW}}: Али, {{ageW}}: 12` — значения бери из объекта через точку.",
        tj: "Объекти `user`-ро бо майдонҳои `name: \"Али\"` ва `age: 12` соз. Сатре мисли `{{nameW}}: Али, {{ageW}}: 12` барор — қиматҳоро аз объект бо нуқта гир.",
      },
      words: { nameW: { ru: "Имя", tj: "Ном" }, ageW: { ru: "возраст", tj: "синну сол" } },
      vars: ["user"],
      cases: [[{ name: "Али", age: 12 }], [{ name: "Мадина", age: 15 }], [{ name: "Сино", age: 9 }]],
      solution: `console.log("{{nameW}}: " + user.name + ", {{ageW}}: " + user.age);`,
    },
    {
      id: "obj-book",
      title: { ru: "Книга прочитана", tj: "Китоб хонда шуд" },
      learn: {
        text: {
          ru: "Поле меняют через точку, как обычную переменную. Если такого поля ещё нет — оно появится.",
          tj: "Майдонро бо нуқта, мисли тағйирёбандаи оддӣ, иваз мекунанд. Агар чунин майдон ҳоло набошад — пайдо мешавад.",
        },
        code: c`
          let car = { speed: 60 };
          car.speed += 20;
          car.color = "red";
          console.log(car);
        `,
      },
      text: {
        ru: "Создай объект `book` — книгу с полями `title: \"Маугли\"` и `pages: 120`. Потом:\n- увеличь `pages` на 10;\n- добавь новое поле `read` со значением `true`;\n- выведи весь объект: `console.log(book)`.",
        tj: "Объекти `book` — китоб бо майдонҳои `title: \"Маугли\"` ва `pages: 120`-ро соз. Баъд:\n- `pages`-ро 10 зиёд кун;\n- майдони нави `read`-ро бо қимати `true` илова кун;\n- тамоми объектро барор: `console.log(book)`.",
      },
      vars: ["book"],
      cases: [
        [{ title: "Маугли", pages: 120 }],
        [{ title: "Гарри Поттер", pages: 500 }],
        [{ title: "JavaScript", pages: 0 }],
      ],
      solution: c`
        book.pages += 10;
        book.read = true;
        console.log(book);
      `,
    },
    {
      id: "obj-passed",
      title: { ru: "Кто сдал", tj: "Кӣ супорид" },
      learn: {
        text: {
          ru: "В массиве могут лежать объекты. Перебери его циклом и у каждого бери нужное поле через точку.",
          tj: "Дар массив объектҳо буда метавонанд. Онро бо давр аз назар гузарон ва аз ҳар кадом майдони лозимиро бо нуқта гир.",
        },
        code: {
          ru: c`
            let goods = [
              { name: "хлеб", price: 4 },
              { name: "сыр", price: 30 },
            ];
            for (const g of goods) {
              if (g.price < 10) {
                console.log(g.name);
              }
            }
          `,
          tj: c`
            let goods = [
              { name: "нон", price: 4 },
              { name: "панир", price: 30 },
            ];
            for (const g of goods) {
              if (g.price < 10) {
                console.log(g.name);
              }
            }
          `,
        },
      },
      text: {
        ru: "Создай массив `students` из трёх учеников. Каждый ученик — объект с полями `name` и `score`:\n- Али — 80\n- Сино — 45\n- Мадина — 95\n\nВыведи имена тех, у кого `score` 50 или больше, — каждое имя на новой строке.",
        tj: "Массиви `students`-ро аз се хонанда соз. Ҳар хонанда — объект бо майдонҳои `name` ва `score`:\n- Али — 80\n- Сино — 45\n- Мадина — 95\n\nНоми онҳоеро барор, ки `score`-ашон 50 ё зиёд аст, — ҳар ном дар сатри нав.",
      },
      vars: ["students"],
      cases: [
        [
          [
            { name: "Али", score: 80 },
            { name: "Сино", score: 45 },
            { name: "Мадина", score: 95 },
          ],
        ],
        [
          [
            { name: "Рустам", score: 50 },
            { name: "Зарина", score: 49 },
          ],
        ],
        [[{ name: "Фируза", score: 10 }]],
      ],
      solution: c`
        for (const s of students) {
          if (s.score >= 50) {
            console.log(s.name);
          }
        }
      `,
    },
    {
      id: "obj-oldest",
      title: { ru: "Самый старший", tj: "Калонсолтарин" },
      text: {
        ru: "Создай массив `people` из трёх человек — объектов с полями `name` и `age`:\n- Али — 12\n- Сино — 14\n- Мадина — 13\n\nВыведи имя самого старшего.",
        tj: "Массиви `people`-ро аз се одам соз — объектҳо бо майдонҳои `name` ва `age`:\n- Али — 12\n- Сино — 14\n- Мадина — 13\n\nНоми аз ҳама калонсолро барор.",
      },
      vars: ["people"],
      cases: [
        [
          [
            { name: "Али", age: 12 },
            { name: "Сино", age: 14 },
            { name: "Мадина", age: 13 },
          ],
        ],
        [
          [
            { name: "Рустам", age: 40 },
            { name: "Зарина", age: 8 },
          ],
        ],
        [[{ name: "Фируза", age: 7 }]],
        [
          [
            { name: "Бобо", age: 3 },
            { name: "Нигина", age: 5 },
            { name: "Умед", age: 70 },
          ],
        ],
      ],
      solution: c`
        let oldest = people[0];
        for (const p of people) {
          if (p.age > oldest.age) {
            oldest = p;
          }
        }
        console.log(oldest.name);
      `,
      hint: {
        ru: "Запомни первого человека как самого старшего: `let oldest = people[0]`, потом сравни с ним остальных по `age`.",
        tj: "Одами аввалро ҳамчун калонсолтарин дар хотир гир: `let oldest = people[0]`, баъд дигаронро аз рӯи `age` бо ӯ муқоиса кун.",
      },
    },
  ],
};
