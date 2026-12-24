import "server-only";

import type { Db } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { SEED_FIXES_V2 } from "./seed-fixes";
import { SEED_TJ } from "./seed-tj";
import { COURSE, COURSE_EXAM, IDE_QUESTION, REACT_TOPIC, type CourseTopic } from "./course";
import { OPTIONS_V2 } from "./course/options-v2";
import { TOPIC_SLIDES, type TopicSlides } from "./course/slides";
import type { WebQuestion } from "./seed-web";
import { WEB_TOPICS } from "./seed-web";

// Первые вопросы по урокам 1–7 и основам HTML/CSS/JS.
// В каждом вопросе ПЕРВЫЙ вариант — правильный. При создании теста варианты
// перемешиваются, так что на экране правильный ответ стоит в случайном месте.
// Дальше вопросы удобнее добавлять через админку, а не здесь.
type SeedTopic = { title: string; questions: [string, string[]][] };

export const SEED_TOPICS: SeedTopic[] = [
  {
    title: "Урок 1. Компьютер и рабочая среда",
    questions: [
      ["Что из этого относится к Hardware?", ["Клавиатура", "Chrome", "Windows", "Telegram"]],
      ["Что из этого относится к Software?", ["Браузер Chrome", "Монитор компьютера", "Принтер для бумаги", "USB-флешка"]],
      ["Какая комбинация клавиш копирует выделенное?", ["Ctrl + C", "Ctrl + V", "Ctrl + X", "Ctrl + Z"]],
      [
        "Что делает Ctrl + Z?",
        ["Отменяет последнее действие", "Сохраняет открытый файл", "Вставляет скопированный текст", "Закрывает текущее окно"],
      ],
      [
        "Как сделать скриншот части экрана в Windows?",
        ["Win + Shift + S", "Ctrl + Shift + Esc", "Alt + F4", "Ctrl + P"],
      ],
      [
        "Какая часть компьютера — его «мозг», который выполняет все вычисления?",
        ["CPU (процессор)", "RAM (оперативная память)", "SSD (накопитель)", "PSU (блок питания)"],
      ],
      [
        "Какая память очищается, когда компьютер выключают?",
        ["RAM (оперативная память)", "SSD (твердотельный диск)", "HDD (жёсткий диск)", "USB-флешка"],
      ],
      [
        "Чем Copy отличается от Move?",
        [
          "Copy оставляет оригинал, Move переносит файл",
          "Copy удаляет оригинал, Move оставляет копию",
          "Ничем — это два названия одного действия",
          "Move создаёт в папке две копии файла",
        ],
      ],
      [
        "Что хранится в файле с расширением .zip?",
        ["Сжатые файлы (архив)", "Видео (фильм или клип)", "Текстовый документ Word", "Картинка или фотография"],
      ],
      [
        "Куда попадает файл после нажатия Delete в Windows?",
        [
          "В Корзину, откуда его можно вернуть",
          "Исчезает навсегда, вернуть нельзя",
          "Загружается в Google Drive",
          "Перемещается на рабочий стол",
        ],
      ],
      ["Какая клавиша переименовывает файл в Windows?", ["F2", "F5", "F12", "Esc"]],
    ],
  },
  {
    title: "Урок 2. Интернет и браузер",
    questions: [
      [
        "Что такое интернет?",
        [
          "Сеть из миллионов компьютеров по всему миру",
          "Одна огромная программа, которую сделала Google",
          "Браузер, в котором ищут сайты",
          "Главный компьютер в офисе Microsoft",
        ],
      ],
      ["Что из этого НЕ является браузером?", ["Google Search", "Chrome", "Microsoft Edge", "Safari"]],
      [
        "Что такое Cookies?",
        [
          "Записи сайта о тебе, например что ты вошёл",
          "Временная копия сайта для скорости",
          "Вирус, который живёт в браузере",
          "Пароль от Wi-Fi, сохранённый в браузере",
        ],
      ],
      [
        "Зачем браузеру нужен Cache?",
        [
          "Хранит копию сайта, чтобы он грузился быстрее",
          "Хранит все пароли, которые ты вводил на сайтах",
          "Защищает компьютер от вирусов",
          "Делает интернет бесплатным для всех",
        ],
      ],
      [
        "Что такое Google Drive?",
        ["Облако для хранения файлов", "Браузер от компании Google", "Антивирус для телефона", "Мессенджер для переписки"],
      ],
      [
        "Что такое фишинг?",
        [
          "Обман, чтобы украсть пароль или данные",
          "Программа-антивирус от Google",
          "Почтовая программа на компьютере",
          "Способ ускорить домашний интернет бесплатно",
        ],
      ],
      [
        "Какой адрес сайта настоящий?",
        ["instagram.com", "instagrarn.com", "instagram-login-free.com", "instagram.com.verify-acc.xyz"],
      ],
      ["Какой пароль самый надёжный?", ["Choynik-Abr-Kitob-77!", "aliaskarov2013aliaskarov", "qwertyuiop1234567890", "ali2013"]],
      [
        "Что такое 2FA?",
        [
          "Пароль плюс код с телефона",
          "Два одинаковых пароля подряд",
          "Новый вид браузера от Google",
          "Два аккаунта у одного человека",
        ],
      ],
      [
        "Что значит Upload?",
        [
          "Отправить файл с устройства в интернет",
          "Скачать файл из интернета на устройство",
          "Удалить файл с устройства навсегда",
          "Переименовать файл на компьютере",
        ],
      ],
    ],
  },
  {
    title: "Урок 3. Инструменты программиста",
    questions: [
      ["Что такое VS Code?", ["Редактор кода", "Браузер для сайтов", "Игра", "Антивирус"]],
      [
        "Какая комбинация открывает Terminal в VS Code?",
        ["Ctrl + `", "Ctrl + T", "Alt + F4", "Ctrl + Shift + Esc"],
      ],
      [
        "Что делает команда cd .. в терминале?",
        ["Переходит на одну папку назад", "Создаёт новую папку", "Очищает экран", "Показывает список всех файлов в папке"],
      ],
      ["Какая команда создаёт новую папку?", ["mkdir", "dir", "cls", "ping"]],
      [
        "Что такое Git?",
        [
          "Программа для истории изменений кода",
          "Сайт для просмотра видеоуроков",
          "Язык программирования для создания сайтов",
          "Браузер для программистов",
        ],
      ],
      [
        "Чем GitHub отличается от Git?",
        [
          "GitHub — сайт для хранения кода в интернете",
          "GitHub — программа-редактор кода, как VS Code",
          "Ничем, это одно и то же",
          "GitHub — это терминал Windows",
        ],
      ],
      [
        "Что такое commit в Git?",
        ["Точка сохранения с сообщением", "Удаление всего проекта", "Новая папка в проекте", "Ошибка, которую нашли в написанном коде"],
      ],
      ["Как в Markdown сделать текст жирным?", ["**текст**", "# текст", "- текст", "[текст]"]],
      [
        "Зачем нужен файл README?",
        [
          "Чтобы объяснить, что это за проект",
          "Чтобы хранить пароли от всех сайтов проекта",
          "Чтобы сайт работал быстрее",
          "Чтобы находить ошибки в коде",
        ],
      ],
      [
        "Что такое Extensions в VS Code?",
        [
          "Дополнения с новыми возможностями",
          "Вирусы, которые ломают редактор",
          "Файлы твоего проекта",
          "Настройки самой Windows",
        ],
      ],
    ],
  },
  {
    title: "Урок 4. Мир IT",
    questions: [
      [
        "Что такое Frontend?",
        [
          "Часть сайта, которую видит пользователь",
          "База данных с пользователями",
          "Сервер, где хранится сайт",
          "Программа, в которой рисуют логотипы и баннеры",
        ],
      ],
      [
        "Что такое Backend?",
        [
          "Скрытая часть: сервер, база и логика",
          "Кнопки, цвета и картинки на сайте",
          "Дизайн логотипа компании",
          "Реклама сайта в соцсетях",
        ],
      ],
      [
        "Кто такой Full Stack разработчик?",
        [
          "Тот, кто знает и Frontend, и Backend",
          "Тот, кто рисует только дизайн и логотипы",
          "Тот, кто управляет командой",
          "Тот, кто только ищет ошибки",
        ],
      ],
      [
        "Чем занимается QA Engineer?",
        [
          "Находит ошибки в программе до пользователей",
          "Рисует логотипы и иконки для сайта",
          "Продаёт готовые программы клиентам",
          "Чинит сломанные компьютеры и принтеры в офисе",
        ],
      ],
      [
        "Чем UI отличается от UX?",
        [
          "UI — внешний вид, UX — удобство",
          "Ничем, это одно и то же",
          "UI — сервер, UX — база данных",
          "UI — для телефона, UX — для компьютера",
        ],
      ],
      ["Кто создаёт приложения для телефона?", ["Mobile Developer", "DevOps", "QA Engineer", "UI Designer"]],
      [
        "Чем занимается DevOps?",
        [
          "Выкладывает программу и следит за серверами",
          "Рисует кнопки, иконки и картинки для приложения",
          "Пишет только HTML-страницы",
          "Продаёт рекламу в интернете",
        ],
      ],
      [
        "Кто такой Junior?",
        ["Начинающий специалист", "Самый опытный специалист", "Руководитель компании", "Дизайнер интерфейсов"],
      ],
      [
        "Что такое Startup?",
        [
          "Молодая компания с новой идеей",
          "Большая старая корпорация",
          "Государственная организация",
          "Вид компьютерного вируса",
        ],
      ],
    ],
  },
  {
    title: "Урок 5. Website, App и Telegram Bot",
    questions: [
      [
        "Что такое Landing Page?",
        [
          "Одна страница для продажи одного продукта",
          "Панель с графиками и цифрами",
          "Большой интернет-магазин с тысячами товаров",
          "Почтовый сервис, как Gmail",
        ],
      ],
      [
        "Что такое Web App?",
        [
          "Сайт, который работает как программа",
          "Приложение только для телефона",
          "Игровая приставка для дома",
          "Вирус, который прячется в браузере и ворует данные",
        ],
      ],
      [
        "Чем Mobile App отличается от Web App?",
        [
          "Mobile App ставят на телефон, Web App — в браузере",
          "Ничем, это одно и то же",
          "Web App скачивают только из магазина Google Play",
          "Mobile App работает только на компьютере с Windows",
        ],
      ],
      [
        "Что такое Telegram Bot?",
        [
          "Программа, которая отвечает на команды в чате",
          "Новая платная версия Telegram с большими лимитами",
          "Живой человек, который модерирует чат",
          "Антивирус для телефона",
        ],
      ],
      [
        "Чем AI Agent отличается от обычного бота?",
        [
          "Ты говоришь цель — агент сам выполняет шаги",
          "Ничем, это одно и то же",
          "Агент умеет отвечать только на команду /start",
          "Агент — это всегда живой человек",
        ],
      ],
      [
        "Что такое SaaS?",
        ["Программа по подписке", "Бесплатная программа навсегда", "Вид интернет-браузера", "Мощный игровой компьютер"],
      ],
      [
        "Зачем компании CRM?",
        [
          "Чтобы вести учёт клиентов и продаж",
          "Чтобы сотрудники смотрели фильмы",
          "Чтобы программисты писали код",
          "Чтобы проходить онлайн-курсы",
        ],
      ],
      [
        "Что такое LMS?",
        ["Система для онлайн-обучения", "Система учёта клиентов", "Интернет-магазин одежды", "Социальная сеть для фото"],
      ],
      [
        "Что делает Marketplace?",
        [
          "Собирает продавцов и покупателей вместе",
          "Хранит фото и файлы пользователей в облаке",
          "Учит детей программированию",
          "Защищает компьютеры от вирусов",
        ],
      ],
    ],
  },
  {
    title: "Урок 6. Как работает интернет",
    questions: [
      [
        "Что такое сервер?",
        [
          "Компьютер, который отвечает на запросы",
          "Браузер на твоём телефоне",
          "Название сайта, которое пишут в адресной строке",
          "Wi-Fi роутер у тебя дома",
        ],
      ],
      [
        "Что делает DNS?",
        [
          "Превращает имя сайта в IP-адрес",
          "Делает дизайн сайта красивым",
          "Придумывает надёжные пароли",
          "Ускоряет работу компьютера",
        ],
      ],
      [
        "Что такое Hosting?",
        [
          "Место на сервере для файлов сайта",
          "Название сайта, например google.com",
          "Программа для открытия сайтов",
          "Пароль администратора сайта",
        ],
      ],
      [
        "Чем HTTPS отличается от HTTP?",
        [
          "В HTTPS данные шифруются",
          "HTTPS всегда работает быстрее",
          "HTTP — это более новая версия",
          "Ничем, это одно и то же",
        ],
      ],
      [
        "Что такое API?",
        [
          "Способ общения программ между собой",
          "Язык для оформления сайтов: цвета и шрифты",
          "Антивирус для серверов",
          "Вид домашнего компьютера",
        ],
      ],
      [
        "Что такое JSON?",
        [
          "Формат данных «ключ: значение»",
          "Язык стилей для оформления страниц",
          "Браузер для разработчиков",
          "Формат для хранения видео",
        ],
      ],
      [
        "Что делает CDN?",
        [
          "Отдаёт файлы сайта с ближайшего сервера",
          "Хранит пароли и данные всех пользователей сайта",
          "Шифрует электронные письма",
          "Придумывает имена для сайтов",
        ],
      ],
      ["Что означает код ответа 404?", ["Страница не найдена", "Всё хорошо", "Ошибка сервера", "Сайт заблокирован"]],
      [
        "Какой метод используют, чтобы отправить данные, например заполненную анкету?",
        ["POST", "GET", "JSON", "DNS"],
      ],
      [
        "Что такое Client?",
        [
          "Браузер, который отправляет запрос",
          "Мощный компьютер, который хранит файлы сайта",
          "Адрес сайта в интернете",
          "База данных на сервере",
        ],
      ],
    ],
  },
  {
    title: "Урок 7. Искусственный интеллект (AI)",
    questions: [
      [
        "Что такое LLM?",
        ["Большая языковая модель", "Мощный вид компьютера", "Новый браузер от Google", "Антивирус для телефона"],
      ],
      [
        "Как LLM составляет ответ?",
        [
          "Угадывает следующее слово, слово за словом",
          "Ищет готовый ответ в учебнике",
          "Думает точно так же, как человек",
          "Каждый раз спрашивает ответ у живого программиста",
        ],
      ],
      [
        "Что такое «галлюцинация» AI?",
        [
          "Когда AI уверенно выдумывает факты",
          "Когда AI сам выключается от перегрузки",
          "Когда AI рисует картинки",
          "Когда пропадает интернет",
        ],
      ],
      [
        "Чем AI Agent отличается от чат-бота?",
        [
          "Агент сам выполняет действия за тебя",
          "Ничем, это одно и то же",
          "Агент умеет только отвечать текстом в чате",
          "Чат-бот всегда умнее агента",
        ],
      ],
      [
        "Что такое Automation?",
        [
          "Работа, которую программа делает сама",
          "Новый браузер для быстрой работы в интернете",
          "Компьютерный вирус, который ломает файлы",
          "Вид компьютерной игры",
        ],
      ],
      [
        "Что из этого — пример AI в обычной жизни?",
        [
          "Google Translate переводит текст",
          "Обычный выключатель света",
          "Бумажная карта города",
          "Механические часы с кукушкой на стене",
        ],
      ],
      [
        "Что такое Knowledge Cutoff?",
        [
          "Дата, после которой AI ничего не знает",
          "Скорость, с которой AI отвечает на вопросы",
          "Ограничение по возрасту для AI",
          "Пароль для входа в AI",
        ],
      ],
      [
        "Что такое Bias у AI?",
        [
          "Предвзятость, перенятая из текстов людей",
          "Сколько текстов AI прочитал во время обучения",
          "Вид компьютерного вируса",
          "Заряд батареи телефона",
        ],
      ],
      [
        "Что НЕЛЬЗЯ писать в чат с AI?",
        ["Пароль и номер карты", "Вопрос по уроку", "Просьбу объяснить тему", "Идею для проекта"],
      ],
      [
        "Как называли первые системы AI, работавшие по жёстким правилам «если… то…»?",
        ["Rule-based", "LLM", "Deep Learning", "Machine Learning"],
      ],
    ],
  },
  {
    title: "Основы HTML, CSS и JavaScript",
    questions: [
      [
        "За что отвечает HTML?",
        [
          "За структуру: заголовки, текст, кнопки",
          "За цвета, шрифты и красивое оформление страницы",
          "За действия при нажатии кнопок",
          "За скорость интернета",
        ],
      ],
      [
        "За что отвечает CSS?",
        [
          "За внешний вид: цвета, размеры, шрифты",
          "За структуру страницы и текст",
          "За действия, когда пользователь нажимает кнопку",
          "За хранение паролей на сайте",
        ],
      ],
      [
        "За что отвечает JavaScript?",
        [
          "За действия при нажатии кнопок",
          "За цвета и оформление",
          "За структуру страницы",
          "За адрес сайта и его место в интернете",
        ],
      ],
      [
        "Если сайт — это дом, то HTML — это…",
        ["Стены, крыша, двери и окна", "Краска и украшения", "Электричество, свет и дверной звонок", "Адрес дома"],
      ],
      ["Как правильно закрыть тег <h1>?", ["</h1>", "<h1>", "<\\h1>", "</1h>"]],
    ],
  },
];

// Заполняем базу первыми темами и вопросами, если она пустая
export async function seedIfEmpty(db: Db) {
  const [{ count }] = await db.query<{ count: number }>("SELECT count(*)::int AS count FROM topics");
  if (count > 0) return;

  for (const [index, topic] of SEED_TOPICS.entries()) {
    const tj = SEED_TJ[index];
    const [row] = await db.query<{ id: number }>(
      "INSERT INTO topics (title, title_tj, position) VALUES ($1, $2, $3::int) RETURNING id",
      [topic.title, tj?.title ?? null, index + 1],
    );
    for (const [n, [text, options]] of topic.questions.entries()) {
      const [textTj, optionsTj] = tj?.questions[n] ?? [null, null];
      await db.query(
        `INSERT INTO questions (topic_id, text, options, correct, text_tj, options_tj)
         VALUES ($1::int, $2, $3::text::jsonb, 0, $4, $5::text::jsonb)`,
        [row.id, text, JSON.stringify(options), textTj, optionsTj ? JSON.stringify(optionsTj) : null],
      );
    }
  }
}

// Разовые правки данных. Каждая выполняется один раз (по порядку) и записывается в таблицу migrations.
const MIGRATIONS: [name: string, run: (db: Db) => Promise<void>][] = [
  [
    "2026-11-seed-options-v2",
    // Новые варианты только для вопросов, которые учитель не менял (варианты совпадают со старыми)
    async (db) => {
      await db.query(
        `UPDATE questions q SET options = f.new_options
           FROM jsonb_to_recordset($1::text::jsonb) AS f(text text, old_options jsonb, new_options jsonb)
          WHERE q.text = f.text AND q.options = f.old_options AND q.correct = 0`,
        [JSON.stringify(SEED_FIXES_V2.map(([text, oldOptions, newOptions]) => ({ text, old_options: oldOptions, new_options: newOptions })))],
      );
    },
  ],
  [
    "2026-11-tajik-seed",
    // Таджикский перевод первых тем и вопросов. Только там, где текст и варианты совпадают
    // с seed.ts слово в слово и перевода ещё нет: что учитель изменил сам, не трогаем.
    async (db) => {
      const topics = SEED_TOPICS.map((topic, index) => ({ title: topic.title, title_tj: SEED_TJ[index].title }));
      const questions = SEED_TOPICS.flatMap((topic, index) =>
        topic.questions.map(([text, options], n) => ({
          text,
          options,
          text_tj: SEED_TJ[index].questions[n][0],
          options_tj: SEED_TJ[index].questions[n][1],
        })),
      );
      await db.query(
        `UPDATE topics t SET title_tj = s.title_tj
           FROM jsonb_to_recordset($1::text::jsonb) AS s(title text, title_tj text)
          WHERE t.title = s.title AND t.title_tj IS NULL`,
        [JSON.stringify(topics)],
      );
      await db.query(
        `UPDATE questions q SET text_tj = s.text_tj, options_tj = s.options_tj
           FROM jsonb_to_recordset($1::text::jsonb) AS s(text text, options jsonb, text_tj text, options_tj jsonb)
          WHERE q.text = s.text AND q.options = s.options AND q.correct = 0 AND q.text_tj IS NULL`,
        [JSON.stringify(questions)],
      );
    },
  ],
  [
    "2026-11-html-css-js",
    // Новые темы «HTML и CSS» и «JavaScript» с пояснениями и переводом (seed-web.ts).
    // Если тема с таким названием уже есть — добавляем в неё только вопросы, которых там ещё нет.
    async (db) => {
      for (const topic of WEB_TOPICS) {
        let [row] = await db.query<{ id: number }>("SELECT id FROM topics WHERE title = $1 ORDER BY id LIMIT 1", [topic.title]);
        if (!row) {
          [row] = await db.query<{ id: number }>(
            `INSERT INTO topics (title, title_tj, position)
             VALUES ($1, $2, (SELECT coalesce(max(position), 0) + 1 FROM topics)) RETURNING id`,
            [topic.title, topic.titleTj],
          );
        } else {
          await db.query("UPDATE topics SET title_tj = $2 WHERE id = $1::int AND title_tj IS NULL", [row.id, topic.titleTj]);
        }
        for (const [text, options, explanation, textTj, optionsTj, explanationTj] of topic.questions) {
          await db.query(
            `INSERT INTO questions (topic_id, text, options, correct, explanation, text_tj, options_tj, explanation_tj)
             SELECT $1::int, $2, $3::text::jsonb, 0, $4, $5, $6::text::jsonb, $7
              WHERE NOT EXISTS (SELECT 1 FROM questions WHERE topic_id = $1::int AND text = $2)`,
            [row.id, text, JSON.stringify(options), explanation, textTj, JSON.stringify(optionsTj), explanationTj],
          );
        }
      }
    },
  ],
  [
    "2026-11-first-group",
    // Появились группы: все ученики, которые уже есть, — в первой группе
    async (db) => {
      const [group] = await db.query<{ id: number }>(
        "INSERT INTO student_groups (name) VALUES ('Группа 1') RETURNING id",
      );
      await db.query("UPDATE users SET group_id = $1::int WHERE role = 'student' AND group_id IS NULL", [group.id]);
    },
  ],
  [
    "2026-12-course-v1",
    // Учитель пересобрал темы по месяцам: все старые темы и вопросы убираем, кладём курс из course/.
    // Прошедшие тесты не страдают — у каждой комнаты своя копия вопросов (room_questions).
    async (db) => {
      await db.query("DELETE FROM questions");
      await db.query("DELETE FROM topics");
      for (const [index, topic] of COURSE.entries()) await addCourseTopic(db, topic, index + 1);
    },
  ],
  [
    "2026-12-course-exam",
    // Темы из экзаменов 1-го и 2-го месяца: добавляем к курсу, старые темы не трогаем.
    // Тему с таким же названием, если учитель уже создал её сам, не дублируем.
    async (db) => {
      const [{ max }] = await db.query<{ max: number }>("SELECT coalesce(max(position), 0)::int AS max FROM topics");
      for (const [index, topic] of COURSE_EXAM.entries()) {
        const exists = await db.query("SELECT 1 FROM topics WHERE title = $1", [topic.title]);
        if (exists.length === 0) await addCourseTopic(db, topic, max + index + 1);
      }
      const [tools] = await db.query<{ id: number }>("SELECT id FROM topics WHERE title = 'Инструменты разработчика'");
      if (tools) await addCourseQuestion(db, tools.id, IDE_QUESTION);
    },
  ],
  [
    "2026-12-topic-slides",
    // Презентации уроков 1 и 2 и краткое содержание. Тему, где учитель уже что-то вписал сам, не трогаем.
    async (db) => {
      for (const item of TOPIC_SLIDES) await addTopicSlides(db, item);
    },
  ],
  [
    "2026-12-no-block-tags",
    // Учитель попросил убрать вопросы про блочные и строчные теги
    async (db) => {
      await db.query("DELETE FROM questions WHERE text IN ($1, $2)", [
        "Какой тег — блочный (занимает всю ширину и начинается с новой строки)?",
        "Какой тег — строчный (встаёт в строку рядом с текстом)?",
      ]);
    },
  ],
  [
    "2026-12-react",
    // Тема React. Если учитель уже создал тему с таким названием сам, не дублируем.
    async (db) => {
      const exists = await db.query("SELECT 1 FROM topics WHERE title = $1", [REACT_TOPIC.title]);
      if (exists.length > 0) return;
      const [{ max }] = await db.query<{ max: number }>("SELECT coalesce(max(position), 0)::int AS max FROM topics");
      await addCourseTopic(db, REACT_TOPIC, max + 1);
    },
  ],
  [
    "2026-12-options-v2",
    // Новые варианты ответов, чтобы правильный не был виден сразу. Только там, где варианты
    // совпадают с курсом слово в слово: вопросы, которые учитель изменил сам, не трогаем.
    async (db) => {
      const course = [...COURSE, ...COURSE_EXAM, REACT_TOPIC].flatMap((topic) => topic.questions);
      const old = new Map([...course, IDE_QUESTION].map((question) => [question[0], question]));
      const rows = OPTIONS_V2.flatMap(([text, options, optionsTj]) => {
        const question = old.get(text);
        return question
          ? [{ text, old_options: question[1], old_tj: question[4], new_options: options, new_tj: optionsTj }]
          : [];
      });
      await db.query(
        `UPDATE questions q SET options = f.new_options, options_tj = f.new_tj
           FROM jsonb_to_recordset($1::text::jsonb)
             AS f(text text, old_options jsonb, old_tj jsonb, new_options jsonb, new_tj jsonb)
          WHERE q.text = f.text AND q.options = f.old_options AND q.options_tj = f.old_tj AND q.correct = 0`,
        [JSON.stringify(rows)],
      );
    },
  ],
  [
    "2026-12-slides-it-world",
    // Презентация урока 4 «Ҷаҳони IT» и краткое содержание — в тему «Мир IT»
    async (db) => {
      for (const item of TOPIC_SLIDES.filter((slides) => slides.title === "Мир IT")) await addTopicSlides(db, item);
    },
  ],
  [
    "2026-12-react-month2",
    // Учитель перенёс React из 3-го месяца во 2-й
    async (db) => {
      await db.query("UPDATE topics SET month = 2 WHERE title = $1 AND month = 3", [REACT_TOPIC.title]);
    },
  ],
];

// Тему, где учитель уже что-то вписал сам, не трогаем
async function addTopicSlides(db: Db, item: TopicSlides) {
  await db.query(
    `UPDATE topics SET slides_url = $2, summary = $3, summary_tj = $4
      WHERE title = $1 AND slides_url IS NULL AND summary = ''`,
    [item.title, item.url, item.summary, item.summaryTj],
  );
}

async function addCourseTopic(db: Db, topic: CourseTopic, position: number) {
  const [row] = await db.query<{ id: number }>(
    "INSERT INTO topics (title, title_tj, position, month) VALUES ($1, $2, $3::int, $4::int) RETURNING id",
    [topic.title, topic.titleTj, position, topic.month],
  );
  for (const question of topic.questions) await addCourseQuestion(db, row.id, question);
}

async function addCourseQuestion(db: Db, topicId: number, question: WebQuestion) {
  const [text, options, explanation, textTj, optionsTj, explanationTj] = question;
  await db.query(
    `INSERT INTO questions (topic_id, text, options, correct, explanation, text_tj, options_tj, explanation_tj)
     VALUES ($1::int, $2, $3::text::jsonb, 0, $4, $5, $6::text::jsonb, $7)`,
    [topicId, text, JSON.stringify(options), explanation, textTj, JSON.stringify(optionsTj), explanationTj],
  );
}

export async function applyMigrations(db: Db) {
  const done = new Set(
    (await db.query<{ name: string }>("SELECT name FROM migrations")).map((row) => row.name),
  );
  for (const [name, run] of MIGRATIONS) {
    if (done.has(name)) continue;
    await run(db);
    await db.query("INSERT INTO migrations (name) VALUES ($1) ON CONFLICT DO NOTHING", [name]);
  }
}

// Админ берётся из переменных окружения ADMIN_LOGIN и ADMIN_PASSWORD.
// Поменяешь пароль в настройках Vercel — после перезапуска он обновится здесь.
export async function syncAdmin(db: Db) {
  const login = process.env.ADMIN_LOGIN?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!login || !password) {
    console.warn("ADMIN_LOGIN / ADMIN_PASSWORD не заданы — войти как админ не получится");
    return;
  }
  const name = process.env.ADMIN_NAME?.trim() || process.env.ADMIN_LOGIN!.trim();

  const [existing] = await db.query<{ id: string; name: string; role: string; password_hash: string }>(
    "SELECT id, name, role, password_hash FROM users WHERE login = $1",
    [login],
  );
  if (!existing) {
    await db.query(
      "INSERT INTO users (login, name, password_hash, role) VALUES ($1, $2, $3, 'admin') ON CONFLICT (login) DO NOTHING",
      [login, name, await hashPassword(password)],
    );
    return;
  }

  const samePassword = await verifyPassword(password, existing.password_hash);
  if (samePassword && existing.role === "admin" && existing.name === name) return;

  // Обновляем имя (ADMIN_NAME), роль и пароль — всё берётся из переменных окружения
  await db.query("UPDATE users SET name = $1, role = 'admin', password_hash = $2 WHERE id = $3::uuid", [
    name,
    samePassword ? existing.password_hash : await hashPassword(password),
    existing.id,
  ]);
  // Пароль поменяли (например, старый кто-то узнал) — старые входы больше не действуют
  if (!samePassword) await db.query("DELETE FROM sessions WHERE user_id = $1::uuid", [existing.id]);
}
