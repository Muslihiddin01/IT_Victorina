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
        ru: "В объекте `user` есть поля `name` и `age`. Выведи строку вида `{{nameW}}: Али, {{ageW}}: 12`.",
        tj: "Дар объекти `user` майдонҳои `name` ва `age` ҳастанд. Сатре мисли `{{nameW}}: Али, {{ageW}}: 12` барор.",
      },
      words: { nameW: { ru: "Имя", tj: "Ном" }, ageW: { ru: "возраст", tj: "синну сол" } },
      inputs: ["user"],
      cases: [[{ name: "Али", age: 12 }], [{ name: "Мадина", age: 15 }], [{ name: "Сино", age: 9 }]],
      solution: `console.log("{{nameW}}: " + user.name + ", {{ageW}}: " + user.age);`,
    },
    {
      id: "obj-book",
      title: { ru: "Книга прочитана", tj: "Китоб хонда шуд" },
      text: {
        ru: "Объект `book` — это книга с полями `title` и `pages`.\n- Увеличь `pages` на 10.\n- Добавь новое поле `read` со значением `true`.\n- Выведи весь объект: `console.log(book)`.",
        tj: "Объекти `book` — ин китоб бо майдонҳои `title` ва `pages` аст.\n- `pages`-ро 10 зиёд кун.\n- Майдони нави `read`-ро бо қимати `true` илова кун.\n- Тамоми объектро барор: `console.log(book)`.",
      },
      inputs: ["book"],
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
      text: {
        ru: "`students` — массив объектов с полями `name` и `score`. Выведи имена тех, у кого `score` 50 или больше, — каждое имя на новой строке.",
        tj: "`students` — массиви объектҳо бо майдонҳои `name` ва `score`. Номи онҳоеро барор, ки `score`-ашон 50 ё зиёд аст, — ҳар ном дар сатри нав.",
      },
      inputs: ["students"],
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
        ru: "`people` — массив объектов с полями `name` и `age`. Выведи имя самого старшего человека.",
        tj: "`people` — массиви объектҳо бо майдонҳои `name` ва `age`. Номи одами аз ҳама калонсолро барор.",
      },
      inputs: ["people"],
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
