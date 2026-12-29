// Таблицы базы данных. «IF NOT EXISTS» — создаём, только если их ещё нет.
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    login text NOT NULL UNIQUE,
    name text NOT NULL,
    password_hash text NOT NULL,
    role text NOT NULL CHECK (role IN ('admin', 'student')),
    created_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS topics (
    id serial PRIMARY KEY,
    title text NOT NULL,
    position int NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS questions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id int NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
    text text NOT NULL,
    options jsonb NOT NULL,
    correct int NOT NULL,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp()
  )`,

  `CREATE TABLE IF NOT EXISTS rooms (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code text NOT NULL,
    title text NOT NULL,
    status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'running', 'finished')),
    duration_min int NOT NULL,
    question_count int NOT NULL,
    topic_ids jsonb NOT NULL DEFAULT '[]',
    created_at timestamptz NOT NULL DEFAULT now(),
    started_at timestamptz,
    ends_at timestamptz,
    finished_at timestamptz
  )`,

  // Код комнаты уникален среди незавершённых комнат
  `CREATE UNIQUE INDEX IF NOT EXISTS rooms_active_code ON rooms (code) WHERE status <> 'finished'`,
  // Незавершённых комнат единицы — проверка сроков (finishExpiredRooms) смотрит только на них
  `CREATE INDEX IF NOT EXISTS rooms_open ON rooms (created_at) WHERE status <> 'finished'`,
  // Список комнат у учителя — от новых к старым
  `CREATE INDEX IF NOT EXISTS rooms_created ON rooms (created_at DESC)`,

  // Вопросы конкретной игры — копия, чтобы правка вопроса не ломала старые результаты
  `CREATE TABLE IF NOT EXISTS room_questions (
    room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    n int NOT NULL,
    topic_title text NOT NULL,
    text text NOT NULL,
    options jsonb NOT NULL,
    correct int NOT NULL,
    PRIMARY KEY (room_id, n)
  )`,

  `CREATE TABLE IF NOT EXISTS participants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    name text NOT NULL,
    login text NOT NULL,
    joined_at timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now(),
    loaded_at timestamptz,
    submitted_at timestamptz,
    finished_at timestamptz,
    answers jsonb,
    answered int,
    score int,
    total int,
    leaves int NOT NULL DEFAULT 0,
    away_ms int NOT NULL DEFAULT 0,
    online_count int NOT NULL DEFAULT 0,
    online_mode boolean NOT NULL DEFAULT false,
    last_event_at timestamptz,
    UNIQUE (room_id, user_id)
  )`,

  // Пояснение «почему этот ответ правильный» — ученик видит его в разборе ошибок
  `ALTER TABLE questions ADD COLUMN IF NOT EXISTS explanation text NOT NULL DEFAULT ''`,
  `ALTER TABLE room_questions ADD COLUMN IF NOT EXISTS explanation text NOT NULL DEFAULT ''`,

  // Таджикский язык: переводы тем и вопросов. Пусто — ученик видит русский вариант.
  // Варианты идут парами: options_tj[2] — перевод options[2].
  `ALTER TABLE topics ADD COLUMN IF NOT EXISTS title_tj text`,
  // Месяц курса (1, 2, 3), к которому относится тема. NULL — без месяца.
  `ALTER TABLE topics ADD COLUMN IF NOT EXISTS month int`,
  // Материалы темы: ссылка на презентацию урока и краткое содержание (по-русски и по-таджикски).
  // Ученик видит их в «Тренировке», учитель меняет в «Вопросах».
  `ALTER TABLE topics ADD COLUMN IF NOT EXISTS slides_url text`,
  `ALTER TABLE topics ADD COLUMN IF NOT EXISTS summary text NOT NULL DEFAULT ''`,
  `ALTER TABLE topics ADD COLUMN IF NOT EXISTS summary_tj text NOT NULL DEFAULT ''`,
  `ALTER TABLE questions ADD COLUMN IF NOT EXISTS text_tj text`,
  `ALTER TABLE questions ADD COLUMN IF NOT EXISTS options_tj jsonb`,
  `ALTER TABLE questions ADD COLUMN IF NOT EXISTS explanation_tj text NOT NULL DEFAULT ''`,
  `ALTER TABLE room_questions ADD COLUMN IF NOT EXISTS topic_title_tj text`,
  `ALTER TABLE room_questions ADD COLUMN IF NOT EXISTS text_tj text`,
  `ALTER TABLE room_questions ADD COLUMN IF NOT EXISTS options_tj jsonb`,
  `ALTER TABLE room_questions ADD COLUMN IF NOT EXISTS explanation_tj text NOT NULL DEFAULT ''`,

  // Картинки к вопросам. id — отпечаток (sha256) самого файла, поэтому одна картинка хранится один раз.
  // В вопросе и в копии вопроса для комнаты лежит только этот id.
  `CREATE TABLE IF NOT EXISTS images (
    id text PRIMARY KEY,
    mime text NOT NULL,
    data text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE questions ADD COLUMN IF NOT EXISTS image text`,
  `ALTER TABLE room_questions ADD COLUMN IF NOT EXISTS image text`,

  // Игра на доске: вопрос на экране учителя, ученики отвечают с телефонов. Учитель ведёт игру кнопкой «Дальше».
  // live_n — текущий вопрос, live_phase — 'question' или 'board' (таблица лидеров),
  // q_started_at — с этого момента можно отвечать, q_ends_at — время на ответ вышло.
  `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS live_sec int`,
  `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS live_n int NOT NULL DEFAULT 0`,
  `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS live_phase text NOT NULL DEFAULT 'question'`,
  `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS q_started_at timestamptz`,
  `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS q_ends_at timestamptz`,
  // Ответы в игре: один на вопрос, очки за скорость (1000 → 500), неверный — 0
  `CREATE TABLE IF NOT EXISTS live_answers (
    participant_id uuid NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    n int NOT NULL,
    choice int NOT NULL,
    ms int NOT NULL,
    points int NOT NULL,
    correct boolean NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (participant_id, n)
  )`,
  `CREATE INDEX IF NOT EXISTS live_answers_room ON live_answers (room_id, n)`,
  // Серия верных ответов подряд (с этим ответом) и бонус за неё — он уже входит в points.
  // live_phase теперь: 'question' — игра идёт сама, 'reveal' / 'board' — учитель поставил паузу на этом экране.
  `ALTER TABLE live_answers ADD COLUMN IF NOT EXISTS streak int NOT NULL DEFAULT 0`,
  `ALTER TABLE live_answers ADD COLUMN IF NOT EXISTS bonus int NOT NULL DEFAULT 0`,

  // Комната «Печатание на скорость»: вместо вопросов — английские слова на 30 или 60 секунд.
  // Результат ученика — слов в минуту (wpm).
  `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'quiz'`,
  `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS typing_sec int`,
  `ALTER TABLE participants ADD COLUMN IF NOT EXISTS wpm int`,

  // Норма печатания по этапам: первый месяц — 30 слов в минуту, потом учитель поднимает (40, …).
  // Этап длится от started_at до начала следующего. Первый этап начинается с самого первого теста печатания.
  `CREATE TABLE IF NOT EXISTS typing_goals (
    id serial PRIMARY KEY,
    wpm int NOT NULL,
    started_at timestamptz NOT NULL DEFAULT now()
  )`,
  `INSERT INTO typing_goals (wpm, started_at)
   SELECT 30, coalesce((SELECT min(started_at) FROM rooms WHERE kind = 'typing'), now())
    WHERE NOT EXISTS (SELECT 1 FROM typing_goals)`,

  // Печатание в тренировке: каждая попытка ученика (лучшая попадает в общий журнал)
  `CREATE TABLE IF NOT EXISTS typing_results (
    id bigserial PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wpm int NOT NULL,
    seconds int NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS typing_results_user ON typing_results (user_id, created_at)`,

  // Группы учеников. Удалить можно только пустую группу.
  `CREATE TABLE IF NOT EXISTS student_groups (
    id serial PRIMARY KEY,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS group_id int REFERENCES student_groups(id) ON DELETE SET NULL`,

  // Практика JavaScript: какие задачи ученик решил и его последний верный код (учитель видит его в журнале)
  `CREATE TABLE IF NOT EXISTS js_solutions (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_id text NOT NULL,
    code text NOT NULL,
    solved_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, task_id)
  )`,

  // Настройки сайта (ключ → значение). Например, пороги оценок: одни и те же у учителя на любом устройстве
  // и у учеников в их журнале
  `CREATE TABLE IF NOT EXISTS settings (
    key text PRIMARY KEY,
    value jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,

  // Домашние задания: учитель задаёт их группе, ученик сдаёт ZIP-архив проекта, ссылку на GitHub и/или ссылку на
  // готовый сайт — что именно нужно, учитель выбирает в каждом задании (need_*).
  `CREATE TABLE IF NOT EXISTS homeworks (
    id serial PRIMARY KEY,
    group_id int NOT NULL REFERENCES student_groups(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    need_zip boolean NOT NULL DEFAULT false,
    need_github boolean NOT NULL DEFAULT false,
    need_site boolean NOT NULL DEFAULT false,
    due_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS homeworks_group ON homeworks (group_id, due_at)`,
  // Задачи с кодом в домашке: [{ text, lang: "js" | "python" }]. Ученик пишет код, учитель смотрит его сам.
  `ALTER TABLE homeworks ADD COLUMN IF NOT EXISTS code_tasks jsonb NOT NULL DEFAULT '[]'::jsonb`,
  // Задачи из «Тренировки» (id) и скорость печатания, которую нужно набрать (слов в минуту; NULL — не задано).
  // Их проверяет сайт: домашка только из них сдаётся сама.
  `ALTER TABLE homeworks ADD COLUMN IF NOT EXISTS practice jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE homeworks ADD COLUMN IF NOT EXISTS typing_wpm int`,
  // Что сдал ученик. submitted_at — первая сдача (по ней видно, успел ли к сроку), updated_at — последняя правка.
  `CREATE TABLE IF NOT EXISTS homework_submissions (
    homework_id int NOT NULL REFERENCES homeworks(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    zip_name text,
    zip_size int,
    github_url text,
    site_url text,
    submitted_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (homework_id, user_id)
  )`,
  // Код ученика — по одному тексту на каждую задачу с кодом, в том же порядке
  `ALTER TABLE homework_submissions ADD COLUMN IF NOT EXISTS code jsonb`,
  // Сам архив — отдельно, чтобы список сдач не тащил мегабайты
  `CREATE TABLE IF NOT EXISTS homework_zips (
    homework_id int NOT NULL,
    user_id uuid NOT NULL,
    data text NOT NULL,
    PRIMARY KEY (homework_id, user_id),
    FOREIGN KEY (homework_id, user_id) REFERENCES homework_submissions (homework_id, user_id) ON DELETE CASCADE
  )`,

  // Отработка: кто не сдал домашку — за 20 минут сдаёт её прямо на уроке, потом тест из 5 вопросов
  `CREATE TABLE IF NOT EXISTS homework_penalties (
    id serial PRIMARY KEY,
    homework_id int NOT NULL REFERENCES homeworks(id) ON DELETE CASCADE,
    topic_ids jsonb NOT NULL DEFAULT '[]',
    starts_at timestamptz NOT NULL DEFAULT now(),
    hw_ends_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    closed_at timestamptz
  )`,
  // Ученик в отработке: когда сдал домашку, его 5 вопросов (с ответами — только на сервере), ответы и итог
  `CREATE TABLE IF NOT EXISTS penalty_students (
    penalty_id int NOT NULL REFERENCES homework_penalties(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    hw_done_at timestamptz,
    questions jsonb,
    answers jsonb NOT NULL DEFAULT '{}',
    test_started_at timestamptz,
    finished_at timestamptz,
    correct int,
    PRIMARY KEY (penalty_id, user_id)
  )`,
  `CREATE INDEX IF NOT EXISTS penalty_students_user ON penalty_students (user_id)`,

  // Разовые правки данных (например, обновление первых вопросов). Каждая выполняется один раз.
  `CREATE TABLE IF NOT EXISTS migrations (
    name text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`,

  // Починка: ранняя версия сохраняла JSON как строку внутри jsonb. Превращаем обратно в массивы.
  `UPDATE questions SET options = (options #>> '{}')::jsonb WHERE jsonb_typeof(options) = 'string'`,
  `UPDATE rooms SET topic_ids = (topic_ids #>> '{}')::jsonb WHERE jsonb_typeof(topic_ids) = 'string'`,
  `UPDATE room_questions SET options = (options #>> '{}')::jsonb WHERE jsonb_typeof(options) = 'string'`,
  `UPDATE participants SET answers = (answers #>> '{}')::jsonb WHERE jsonb_typeof(answers) = 'string'`,
];
