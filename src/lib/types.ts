// Типы, общие для сервера и браузера.

import type { Grades } from "./grades";

// Адрес картинки вопроса
export const imageUrl = (id: string) => `/api/images/${id}`;

// guest — зашёл без логина: в базе его нет, ничего не сохраняется, в комнаты входить нельзя
export type Role = "admin" | "student" | "guest";

export type Me = {
  id: string;
  name: string;
  login: string;
  role: Role;
};

export const GUEST: Me = { id: "guest", name: "Гость", login: "", role: "guest" };

export type Topic = {
  id: number;
  title: string;
  titleTj: string | null; // название по-таджикски (может отсутствовать)
  month: number | null; // месяц курса: 1, 2, 3 (или без месяца)
  position: number;
  questionCount: number;
} & TopicMaterials;

// Презентация урока и краткое содержание темы. Пункты — строки, начинающиеся с «- ».
export type TopicMaterials = {
  slidesUrl: string | null;
  summary: string;
  summaryTj: string;
};

export type Question = {
  id: string;
  topicId: number;
  text: string;
  options: string[];
  correct: number; // номер правильного варианта (с нуля)
  explanation: string; // почему ответ правильный (может быть пустым)
  // Перевод на таджикский. Варианты идут парами: optionsTj[2] — перевод options[2].
  textTj: string | null;
  optionsTj: string[] | null;
  explanationTj: string;
  image: string | null; // id картинки (адрес — imageUrl(id)) или null
};

export type Student = {
  id: string;
  name: string;
  login: string;
  groupId: number | null;
  createdAt: number;
};

export type Group = { id: number; name: string; students: number };

// Общий журнал группы: тесты (столбцы) и лучший результат печатания
export type ClassJournalRoom = { id: string; title: string; code: string; date: number; running: boolean };
export type ClassJournalStudent = {
  id: string;
  name: string;
  login: string;
  typingBest: number | null; // лучший результат: тренировка и тесты учителя
  typingPassedAt: number | null; // когда впервые набрал текущую норму
  // roomId → результат; нет ключа — ученик не заходил в эту комнату
  results: Record<string, { score: number | null; total: number | null; submitted: boolean }>;
  js: Record<string, number>; // тема практики (JavaScript или Python) → сколько задач решено
};
export type ClassJournal = {
  groups: Group[];
  groupId: number | null; // null — ученики без группы
  ungrouped: number; // сколько учеников без группы
  typingGoal: number;
  rooms: ClassJournalRoom[]; // новые — первыми
  students: ClassJournalStudent[];
  jsTopics: JsTopicInfo[];
  pyTopics: JsTopicInfo[];
  courseTopics: JsTopicInfo[]; // курс «Python с нуля»
  typingTopics: JsTopicInfo[]; // печатание Python
};

// Практика кода: JavaScript и Python
export type JsSolved = { taskId: string; code: string; solvedAt: number };
export type JsTopicInfo = { id: string; title: string; total: number };
export type StudentJsTopic = JsTopicInfo & {
  solved: { taskId: string; number: number; title: string; code: string; solvedAt: number }[];
};

// Печатание в тренировке: рекорд ученика и норма
export type TypingMe = { best: number | null; goal: number };

// Журнал успеваемости: все тесты одного ученика (старые — первыми)
export type JournalTest = {
  roomId: string;
  kind: RoomKind;
  wpm: number | null;
  title: string;
  code: string;
  running: boolean; // тест ещё идёт
  date: number;
  submitted: boolean;
  score: number | null;
  total: number | null;
  leaves: number;
  onlineCount: number;
  onlineMode: boolean;
};

export type StudentJournal = {
  student: { id: string; name: string; login: string };
  tests: JournalTest[];
  js: StudentJsTopic[];
  py: StudentJsTopic[];
  course: StudentJsTopic[]; // курс «Python с нуля»
  pyTyping: StudentJsTopic[]; // печатание Python: вместо кода — результат (readMark)
};

// Журнал, который видит сам ученик: его тесты (без отметок о нарушениях), пороги оценок учителя,
// рекорд печатания и сколько задач JavaScript и Python решено в каждой теме
export type MyJournalTest = Omit<JournalTest, "code" | "leaves" | "onlineCount" | "onlineMode">;
export type MyJournal = {
  name: string;
  tests: MyJournalTest[]; // старые — первыми
  grades: Grades;
  typing: TypingMe;
  js: Record<string, number>; // тема → решено задач
};

// quiz — обычный тест с вопросами, typing — печатание на скорость, live — игра на доске (вопрос на экране учителя)
export type RoomKind = "quiz" | "typing" | "live";

export type RoomStatus = "waiting" | "running" | "finished";

export type Room = {
  id: string;
  code: string;
  title: string;
  status: RoomStatus;
  durationMin: number;
  questionCount: number;
  topicIds: number[];
  kind: RoomKind;
  typingSec: number | null; // для печатания: 30 или 60 секунд
  liveSec: number | null; // для игры на доске: секунд на один вопрос
  createdAt: number;
  startedAt: number | null;
  endsAt: number | null;
  finishedAt: number | null;
  participants: number;
  submitted: number;
};

// Когда тест закончился на самом деле: вышло время или учитель завершил его раньше.
// Кто закончил решать позже (с запасом 30 секунд) — «позже времени»: разбор уже мог быть открыт.
export function deadlineOf(endsAt: number | null, finishedAt: number | null): number | null {
  if (endsAt === null) return null;
  return finishedAt !== null ? Math.min(endsAt, finishedAt) : endsAt;
}

// Что ученик делал во время теста (собирается в браузере)
export type Behaviour = {
  leaves: number; // сколько раз уходил со страницы
  awayMs: number; // сколько всего времени был не на странице
  onlineCount: number; // сколько раз включал интернет во время теста
  onlineMode: boolean; // решал, не выключив интернет
};

export type Participant = Behaviour & {
  id: string;
  name: string;
  login: string;
  joinedAt: number;
  lastSeenAt: number;
  loadedAt: number | null; // когда скачал тест
  submittedAt: number | null;
  finishedAt: number | null; // когда закончил решать (по часам сервера)
  answered: number | null;
  score: number | null;
  total: number | null;
  lastEventAt: number | null; // последнее «живое» нарушение
  answers: Record<string, number> | null; // номер вопроса → выбранный вариант (после сдачи)
  wpm: number | null; // печатание: слов в минуту
};

// Вопрос комнаты для учителя — вместе с правильным ответом
export type RoomQuestion = {
  n: number;
  image: string | null;
  topic: string;
  text: string;
  options: string[];
  correct: number;
  explanation: string;
};

export type RoomDetail = {
  room: Room;
  participants: Participant[];
  typingGoal: number | null; // печатание: норма слов в минуту для этого теста
  serverNow: number;
};

// Таджикский вариант вопроса (если учитель его заполнил). Пусто — показываем русский.
export type Translation = {
  image?: string | null; // картинка к вопросу (не перевод, но нужна везде, где показывается вопрос)
  topicTj?: string | null;
  textTj?: string | null;
  optionsTj?: string[] | null;
};

// Игра на доске: этапы одного вопроса и всей игры (см. src/lib/live.ts)
export type LivePhase = "lobby" | "ready" | "question" | "reveal" | "board" | "podium";

// Вопрос игры. correct и пояснение приходят только после конца времени.
export type LiveQuestion = Translation & {
  n: number;
  topic: string;
  text: string;
  options: string[];
  correct: number | null;
  explanation: string;
  explanationTj: string;
};

export type LiveCommon = {
  roomId: string;
  title: string;
  code: string;
  phase: LivePhase;
  n: number; // номер текущего вопроса (0 — игра не началась)
  total: number;
  sec: number; // секунд на ответ
  readAt: number | null; // с этого момента можно отвечать
  endsAt: number | null; // время на ответ заканчивается
  joined: number;
  answered: number; // сколько ответили на текущий вопрос
  nextAt: number | null; // когда игра сама перейдёт дальше (правильный ответ → рейтинг → вопрос)
  paused: boolean; // учитель поставил паузу
  serverNow: number;
};

export type LivePlayer = {
  id: string;
  name: string;
  score: number;
  correct: number;
  place: number;
  gained: number; // очки за текущий вопрос (с бонусом)
  bonus: number; // из них бонус за серию
  streak: number; // верных подряд
};

// Доска учителя
export type LiveBoard = LiveCommon & {
  question: LiveQuestion | null;
  counts: number[] | null; // сколько выбрали каждый вариант (после конца времени)
  players: LivePlayer[]; // лучшие сверху
  boardTop: number;
};

// Телефон ученика
export type LiveMe = LiveCommon & {
  question: LiveQuestion | null;
  myChoice: number | null;
  myPoints: number | null; // очки за этот вопрос (после конца времени)
  myCorrect: boolean | null;
  myBonus: number | null; // бонус за серию в этом вопросе
  streak: number; // верных подряд (после конца времени — с этим вопросом)
  score: number;
  correctCount: number;
  place: number | null;
};

// Вопрос в том виде, в каком его получает ученик (без правильного ответа!)
export type TestQuestion = Translation & {
  n: number;
  topic: string;
  text: string;
  options: string[];
};

export type RoomState = {
  room: {
    id: string;
    title: string;
    status: RoomStatus;
    durationMin: number;
    questionCount: number;
    endsAt: number | null;
    kind: RoomKind;
    typingSec: number | null;
    typingGoal: number | null; // печатание: норма слов в минуту для этого теста
  };
  joinedCount: number;
  me: { submitted: boolean; score: number | null; total: number | null; wpm: number | null };
  serverNow: number;
};

export type TestPayload = {
  roomId: string;
  title: string;
  endsAt: number;
  serverNow: number;
  questions: TestQuestion[];
};

export type SubmitResult = {
  score: number;
  total: number;
};

export type ReviewItem = Translation & {
  n: number;
  topic: string;
  text: string;
  options: string[];
  correct: number;
  chosen: number | null;
  explanation: string;
  explanationTj?: string;
};

export type ResultPayload = {
  score: number | null;
  total: number | null;
  roomStatus: RoomStatus;
  review: ReviewItem[] | null; // разбор доступен после завершения теста учителем
};

// Тренировка: ученик сам выбирает тему и решает, когда хочет (без оценки и времени)
export type PracticeTopic = {
  id: number;
  title: string;
  titleTj: string | null;
  month: number | null;
  count: number;
} & TopicMaterials;

export type PracticeQuestion = Translation & {
  n: number;
  topic: string;
  text: string;
  options: string[];
  correct: number; // в тренировке правильный ответ показывается сразу после выбора
  explanation: string;
  explanationTj: string;
};

export type PracticeSet = { title: string; titleTj: string | null; questions: PracticeQuestion[] };

// Домашние задания
export type HomeworkNeeds = { zip: boolean; github: boolean; site: boolean };
// Задача с кодом: условие и язык. Код не проверяется автоматически — его смотрит учитель.
export type CodeTask = { text: string; lang: "js" | "python" };
// Задача из «Тренировки», заданная на дом: название, тема и адрес, где её решают
export type PracticeRef = { id: string; title: Bilingual; topic: Bilingual; href: string };
type Bilingual = { ru: string; tj: string };
// Что ученик уже сделал: решённые задачи и лучшая скорость с того дня, как задание задали
export type PracticeProgress = { solved: string[]; typingBest: number | null };
// Выбор задач у учителя: раздел тренировки → темы → задачи
export type PracticeSection = {
  id: string;
  title: string;
  topics: { id: string; title: string; tasks: { id: string; title: string }[] }[];
};
export type Homework = {
  id: number;
  groupId: number;
  title: string;
  description: string;
  needs: HomeworkNeeds;
  codeTasks: CodeTask[];
  practice: PracticeRef[];
  typingWpm: number | null; // сколько слов в минуту набрать; null — печатание не задано
  dueAt: number;
  createdAt: number;
};
export type HomeworkSubmission = {
  zipName: string | null;
  zipSize: number | null;
  githubUrl: string | null;
  siteUrl: string | null;
  code: string[] | null; // код по задачам, в порядке codeTasks
  submittedAt: number;
  updatedAt: number;
  late: boolean; // первый раз сдал уже после срока
};
// Ученик: задание его группы и его сдача (null — ещё не сдавал)
export type MyHomework = Homework & { submission: HomeworkSubmission | null; progress: PracticeProgress };
// Учитель: задание в списке и сколько учеников сдали
export type HomeworkListItem = Homework & { submitted: number; late: number; total: number };
export type HomeworkStudent = {
  userId: string;
  name: string;
  login: string;
  submission: HomeworkSubmission | null;
  progress: PracticeProgress;
};
export type HomeworkDetail = {
  homework: Homework;
  groupName: string;
  students: HomeworkStudent[];
  penalties: PenaltyAdmin[];
};

// ———— Отработка ————
// homework — 20 минут сдать домашку; ready — можно начинать тест; test — идёт тест; done — всё
export type PenaltyStage = "homework" | "ready" | "test" | "done";

// Вопрос отработки для ученика — без правильного ответа
export type PenaltyQuestion = {
  n: number;
  topic: string;
  text: string;
  options: string[];
  topicTj: string | null;
  textTj: string | null;
  optionsTj: string[] | null;
  image: string | null;
};

export type MyPenalty = {
  id: number;
  homework: MyHomework;
  stage: PenaltyStage;
  hwEndsAt: number;
  endsAt: number;
  hwMinutes: number;
  testMinutes: number;
  testEndsAt: number | null;
  hwDoneAt: number | null;
  questions: PenaltyQuestion[] | null;
  answers: Record<number, number>;
  correct: number | null;
  total: number;
  hwPoints: number;
  testPoints: number | null;
  serverNow: number;
};

export type PenaltyStudent = {
  userId: string;
  name: string;
  login: string;
  stage: PenaltyStage;
  hwDoneAt: number | null;
  answered: number;
  correct: number | null;
  total: number;
  hwPoints: number;
  testPoints: number | null;
};

export type PenaltyAdmin = {
  id: number;
  startsAt: number;
  hwEndsAt: number;
  endsAt: number;
  closedAt: number | null;
  active: boolean;
  topics: string[];
  students: PenaltyStudent[];
};
