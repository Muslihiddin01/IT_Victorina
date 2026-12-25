"use client";

// Язык для ученика: русский или таджикский.
// Выбор хранится в браузере (localStorage), поэтому работает и без интернета
// и сохраняется до следующего раза. Админка остаётся на русском.

import { useEffect, useSyncExternalStore } from "react";

import { plural } from "./client";
import type { Translation } from "./types";

export type Lang = "ru" | "tj";

const KEY = "quiz:lang";
const EVENT = "quiz-lang";

function read(): Lang {
  try {
    return localStorage.getItem(KEY) === "tj" ? "tj" : "ru";
  } catch {
    return "ru";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange); // переключили в другой вкладке
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // приватный режим — язык просто не запомнится
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => "ru" as Lang);
  useEffect(() => {
    document.documentElement.lang = lang === "tj" ? "tg" : "ru";
  }, [lang]);
  return { lang, t: TEXT[lang], err: (message: string) => translateError(message, lang) };
}

type Localizable = Translation & { topic: string; text: string; options: string[]; explanation?: string; explanationTj?: string };

// Вопрос на выбранном языке. Если перевода нет — показываем русский.
// Варианты идут парами, поэтому номер выбранного ответа при смене языка не меняется.
export function localize(question: Localizable, lang: Lang) {
  const tj = Boolean(
    lang === "tj" && question.textTj && question.optionsTj?.length === question.options.length,
  );
  return {
    topic: (lang === "tj" && question.topicTj) || question.topic,
    text: tj ? question.textTj! : question.text,
    options: tj ? question.optionsTj! : question.options,
    explanation: (tj && question.explanationTj) || question.explanation || "",
    translated: tj,
    // для атрибута lang: так экранный диктор и переносы слов работают правильно
    htmlLang: tj ? "tg" : "ru",
  };
}

const RU = {
  langLabel: "Язык",
  // вход
  loginLead: "Войди под логином и паролем, которые дал учитель.",
  login: "Логин",
  password: "Пароль",
  signIn: "Войти",
  signInFailed: "Ошибка входа",
  or: "или",
  // что есть на сайте — на широком экране слева от входа
  // гость: без логина, ничего не сохраняется, в комнаты нельзя
  guestEnter: "Войти без регистрации",
  guestEnterHint: "Посмотреть сайт и потренироваться",
  guestEnterNote: "Прогресс не сохраняется, в тесты учителя входить нельзя.",
  guestBanner: "Гостевой режим: прогресс не сохраняется, в комнаты учителя входить нельзя.",
  guestSignIn: "Войти с логином",
  guestNoRooms: "В гостевом режиме нельзя входить в комнаты учителя. Чтобы писать тесты, нужны логин и пароль от учителя.",
  guestNoJournal: "Журнал есть только у учеников с логином: в нём оценки и результаты. У гостя ничего не сохраняется.",
  // код комнаты
  logout: "Выйти",
  hello: (name: string) => `Привет, ${name}!`,
  roomCode: "Код комнаты",
  roomCodeHint: "Учитель покажет его на экране: 4 цифры.",
  backToTest: (title: string) => `Вернуться к тесту «${title}»`,
  joinRoom: "Войти в комнату",
  // ожидание
  leaveRoom: "Выйти из комнаты",
  youAreIn: (name: string) => `${name}, ты в комнате`,
  waiting: "Ждём, когда учитель начнёт тест. Не закрывай эту страницу и пока не выключай интернет.",
  questionsWord: (n: number) => plural(n, ["вопрос", "вопроса", "вопросов"]),
  minutesWord: (n: number) => plural(n, ["минута", "минуты", "минут"]),
  studentsHere: (n: number) => `${plural(n, ["ученик", "ученика", "учеников"])} здесь`,
  // тест загружен
  loaded: "Тест загружен",
  loadedText: (n: number) => `${n} ${plural(n, ["вопрос", "вопроса", "вопросов"])} уже на твоём устройстве. Теперь `,
  turnOff: "выключи интернет",
  loadedText2: ": Wi-Fi и мобильные данные. Тест будет работать без него.",
  extended: "Учитель добавил время",
  extendedText: "Твои ответы сохранены, тест можно продолжить. Снова ",
  extendedText2: " и нажми «Продолжить».",
  watched: "Если во время теста интернет включится или ты уйдёшь со страницы, учитель это увидит. Время уже идёт.",
  start: "Начать тест",
  resume: "Продолжить тест",
  startHint: "Кнопка заработает, когда интернет выключится",
  cantTurnOff: "Не получается выключить интернет",
  withInternetText: "Можно начать и с интернетом, но учитель увидит отметку «решал с интернетом».",
  startWithInternet: "Начать с включённым интернетом",
  online: "Интернет включён",
  offline: "Интернет выключен",
  timeLeft: "Осталось",
  // вопросы
  questionOf: (i: number, n: number) => `Вопрос ${i} из ${n}`,
  noTranslation: "Перевода нет — вопрос на русском",
  back: "Назад",
  next: "Далее",
  finish: "Завершить",
  answered: (a: number, n: number) => `Отвечено ${a} из ${n}`,
  allQuestions: "Все вопросы",
  questionAria: (i: number, done: boolean) => `Вопрос ${i}${done ? ", есть ответ" : ""}`,
  finishTest: "Завершить тест",
  confirmPartial: (a: number, n: number) => `Ты ответил на ${a} из ${n}. Точно завершить?`,
  confirmAll: "Все ответы готовы. Завершить тест?",
  noChanges: "После этого ответы изменить нельзя.",
  return: "Вернуться",
  noticeOnline: "Интернет включился — учитель это видит. Выключи его, пока решаешь тест.",
  noticeLeave: "Ты уходил со страницы теста — учитель это увидит.",
  noticeFinished: "Учитель завершил тест.",
  noticeExtended: "Учитель добавил время.",
  // отправка
  finished: "Тест завершён",
  savedHere: (a: number, n: number) => `Ответы сохранены на этом устройстве (${a} из ${n}).`,
  sendingToTeacher: "Отправляем их учителю…",
  turnOn: "Включи интернет",
  turnOnRest: ", чтобы отправить их учителю.",
  sending: "Отправляем…",
  send: "Отправить ответы",
  signInAgain: "Войти заново",
  dontClose: "Не закрывай страницу. Если закроешь — ответы не пропадут, просто открой тест снова.",
  reLogin: "Нужно войти заново. Ответы сохранены на этом устройстве — после входа тест откроется сам.",
  sendFailed: "Не получилось отправить",
  // результат
  yourResult: "Твой результат",
  of: "из",
  verdicts: [
    "Идеально! Все ответы верные.",
    "Отлично! Почти всё верно.",
    "Хорошо! Есть что повторить.",
    "Неплохо, но темы стоит повторить.",
    "Не сдавайся: повтори уроки и попробуй снова.",
  ],
  resultSent: "Результат уже у учителя.",
  review: "Разбор ошибок",
  noAnswer: "Нет ответа",
  yourAnswer: (option: string) => `Твой ответ: ${option}`,
  rightAnswer: (option: string) => `Правильно: ${option}`,
  reviewLater:
    "Разбор появится здесь сам, когда учитель завершит тест для всех: так никто не сможет подсказать ответы остальным.",
  reviewOffline: "Включи интернет, чтобы его увидеть.",
  // тест закрыт
  closed: "Тест уже завершён",
  closedText: "Этот тест закончился раньше, чем ты успел его скачать.",
  otherCode: "Ввести другой код",
  error: "Ошибка",
  // меню и тренировка
  navTest: "Тест по коду",
  navPractice: "Тренировка",
  practiceTitle: "Тренировка",
  practiceLead: "Выбери тему и отвечай на вопросы. Здесь нет времени и оценки: после каждого ответа сразу видно, правильно ли.",
  allTopics: "Все темы вместе",
  month: (m: number | null) => (m ? `${m}-й месяц` : "Другие темы"),
  allTopicsHint: (n: number) => `${n} случайных ${plural(n, ["вопрос", "вопроса", "вопросов"])} из всех уроков`,
  topicCount: (n: number) => `${n} ${plural(n, ["вопрос", "вопроса", "вопросов"])}`,
  noTopics: "Вопросов для тренировки пока нет.",
  backToTopics: "Все темы",
  slidesOpen: "Презентация",
  summaryShow: "Кратко по теме",
  summaryHide: "Скрыть",
  summaryNoTj: "Перевода на таджикский пока нет — вот по-русски:",
  right: "Правильно!",
  wrong: "Неправильно.",
  correctIs: (option: string) => `Правильный ответ: ${option}`,
  scoreNow: (score: number, done: number) => `Верно ${score} из ${done}`,
  practiceDone: "Тренировка закончена",
  again: "Ещё раз",
  otherTopic: "Другая тема",
  // печатание
  typingTap: "Нажми сюда и начинай печатать",
  typingTitle: "Печатание на скорость",
  typingCardHint: "Английские слова · 30 или 60 секунд",
  typingLead: "Печатай слова как можно быстрее. Таймер запустится с первой буквы. После слова — пробел.",
  typingRestart: "Ещё раз",
  typingRecord: "Твой рекорд",
  typingNewRecord: "Новый рекорд! Учитель его увидит.",
  typingGoal: (goal: number) => `Норма — ${goal} слов в минуту`,
  typingSeconds: (n: number) => `${n} сек`,
  wpm: "слов в минуту",
  typingHideWpm: "скрыть",
  typingShowWpm: "показать скорость",
  typingRoomLead: (n: number) => `Тест на печатание: ${n} секунд. Таймер запустится с первой буквы.`,
  typingWaiting: "Ждём, когда учитель начнёт. Не закрывай эту страницу.",
  typingSent: "Результат уже у учителя.",
  typingClosed: "Учитель уже завершил этот тест.",
  typingOneTry: "Попытка одна: печатай внимательно.",
  typingGoalPassed: (goal: number) => `Норма ${goal} слов в минуту — пройдена!`,
  typingGoalMissed: (goal: number, left: number) => `Норма — ${goal} слов в минуту. Не хватило ${left}. Тренируйся и попробуй ещё раз.`,
  // практика JavaScript
  jsTitle: "JavaScript",
  jsCardHint: "Пиши код и решай задачи",
  pyCardHint: "Основы программирования: пиши код сам",
  pyCourseTitle: "Python с нуля",
  pyCourseHint: (lessons: number, tasks: number) => `Курс: ${lessons} уроков, ${tasks} задач`,
  pyLoading: "Загружаем Python… Первый раз это может занять до минуты, потом — быстро.",
  pyLoadFailed: "Python не загрузился. Проверь интернет.",
  pyLoadAgain: "Загрузить ещё раз",
  pyInput: "Когда код спросит через input(), сайт сам введёт:",
  pyOtherInput: "сайт ввёл другое:",
  symTitle: "Разминка: символы",
  symLead: "Скобки, кавычки, # и : — без них кода не бывает. Найди каждую клавишу.",
  symHow: "Поставь английскую раскладку и печатай символ с экрана. Подсказка внизу — какие клавиши нажать.",
  symLines: "А теперь — строки кода",
  symLayout: "Похоже, включена другая раскладка. Переключи на английскую: Win + Пробел или Alt + Shift.",
  symField: "Поле для печати",
  symTogether: "вместе",
  symDone: "Готово! Символы найдены.",
  symResult: (sec: number, wrong: number) => `Время: ${sec} с · ошибок: ${wrong}`,
  symAgain: "Ещё раз",
  symToTopics: "К темам Python",
  jsProgress: (topics: number, allTopics: number, tasks: number, allTasks: number) =>
    `Пройдено тем: ${topics} из ${allTopics} · решено задач: ${tasks} из ${allTasks}`,
  jsTasks: (n: number) => `${n} ${plural(n, ["задача", "задачи", "задач"])}`,
  jsTopicOf: (i: number, n: number) => `Тема ${i} из ${n}`,
  jsTopicPassed: "Тема пройдена",
  jsAllDone: "Все темы пройдены! Ты молодец.",
  jsTryIt: "Код примеров можно менять и запускать снова.",
  jsToTasks: "К задачам",
  jsContinue: "Продолжить",
  jsIntro: "Объяснение",
  jsRun: "Запустить",
  jsCheck: "Проверить",
  jsReset: "Начать заново",
  jsResetConfirm: "Стереть код? То, что ты написал в этой задаче, удалится.",
  jsResetExample: "Вернуть пример",
  jsOutput: "Вывод",
  jsNoOutput: "Код ничего не вывел.",
  jsRunning: "Выполняется…",
  jsExample: "Пример",
  jsShouldPrint: "Должно вывести:",
  jsShouldReturn: "должна вернуть",
  jsTaskOf: (i: number, n: number) => `Задача ${i} из ${n}`,
  jsTaskAria: (i: number, done: boolean) => `Задача ${i}${done ? ", решена" : ""}`,
  jsHint: "Подсказка",
  jsLearn: "Новое",
  jsLearnPrints: "Выведет:",
  jsCorrect: "Верно! Задача решена.",
  jsTopicDone: "Тема пройдена! Все задачи решены.",
  jsNextTask: "Следующая задача",
  jsPrevTask: "Предыдущая",
  jsNextTopic: "Следующая тема",
  jsWrong: "Пока неверно",
  jsCaseOf: (i: number, n: number) => `Проверка ${i} из ${n}`,
  jsOtherValues: "сайт поменял значения твоих переменных:",
  jsMissingVar: (name: string, code: string) =>
    `Нет переменной \`${name}\`. Создай её в начале кода, как сказано в задаче: \`${code}\``,
  jsExpected: "Нужно",
  jsGot: "У тебя",
  jsEmpty: "(пусто)",
  jsButReturned: "а вернула",
  jsNoReturn: "Функция ничего не вернула. Не забыл написать `return`?",
  jsFnMissing: (name: string) => `Не нашёл функцию \`${name}\`. Проверь, что она называется именно так.`,
  jsTimeout: "Код работал слишком долго (больше 3 секунд) и был остановлен. Возможно, цикл никогда не заканчивается.",
  jsBroken: "Не получилось проверить. Обнови страницу и попробуй ещё раз.",
  jsLine: (n: number) => `строка ${n}`,
  jsRuleTitle: "Ответ верный, но:",
  jsSaveFailed: "Решение верное, но сохранить не получилось — проверь интернет.",
  jsRetry: "Сохранить ещё раз",
  jsTeacherNote: "Вы вошли как учитель: решения здесь не сохраняются.",
  jsShortcut: "Ctrl + Enter — проверить",
  jsEditor: "Редактор кода",
  // журнал ученика
  navJournal: "Журнал",
  navHomework: "Домашка",
  hwTitle: "Домашние задания",
  hwLead: "Задания учителя для твоей группы. Сдавай до срока: дома урок закрепляется лучше всего.",
  hwEmpty: "Учитель пока ничего не задал.",
  hwNoGroup: "Ты ещё не в группе. Попроси учителя добавить тебя в группу — тогда здесь появятся задания.",
  hwToDo: "Нужно сдать",
  hwDone: "Сдано",
  hwStatusDone: "Сдано",
  hwStatusLate: "Сдано с опозданием",
  hwStatusOpen: "Не сдано",
  hwStatusOverdue: "Срок прошёл",
  hwDue: (date: string) => `до ${date}`,
  hwDueWas: (date: string) => `срок был ${date}`,
  hwSoon: "меньше суток",
  hwMonths: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  hwBack: "Все задания",
  hwWhat: "Что сдать",
  hwStepCode: (n: number, lang: string) => `Задача ${n} · ${lang}`,
  hwCodeHint: "Напиши код и проверь, что он работает. Можно с помощью AI — главное, разберись, как он работает.",
  hwCodeLabel: (n: number) => `Код для задачи ${n}`,
  hwStepZip: "ZIP-архив проекта",
  hwStepZipHint:
    "Сожми папку проекта в .zip: правый клик по папке → «Отправить» → «Сжатая ZIP-папка». Папку node_modules не клади. До 4 МБ.",
  hwPickZip: "Выбрать .zip файл",
  hwReplaceZip: "Выбрать другой архив",
  hwStepGithub: "Ссылка на GitHub",
  hwStepGithubHint: "Ссылка на открытый (Public) репозиторий с проектом: https://github.com/логин/проект",
  hwStepSite: "Ссылка на сайт",
  hwStepSiteHint: "Адрес, по которому открывается твой сайт в Vercel или Netlify: https://проект.vercel.app",
  hwSubmit: "Сдать задание",
  hwSave: "Сохранить изменения",
  hwSubmittedAt: (date: string) => `Сдано ${date}`,
  hwCanEdit: "До срока можно исправить и сдать заново.",
  hwLocked: "Срок прошёл — сданное уже не изменить.",
  hwLateWarn: "Срок уже прошёл. Сдай как можно скорее — задание будет отмечено «с опозданием».",
  hwSent: "Готово! Задание сдано.",
  hwNotFound: "Такого задания нет. Вернись к списку.",
  hwTeacherNote: "Домашние задания ученики видят здесь. Задать задание группе — в панели учителя.",
  hwTeacherLink: "Открыть «Домашку»",
  guestNoHomework: "Домашние задания — только для учеников с логином: учитель задаёт их своей группе.",
  // отработка
  penTitle: "Отработка",
  penBanner: "Ты не сдал домашку — у тебя отработка. Открой её прямо сейчас.",
  penOpen: "Открыть отработку",
  penLead: "Домашка не была сдана вовремя. Сначала сдай её целиком, потом короткий тест.",
  penStepHw: (min: number) => `Сдай домашку целиком за ${min} минут — 2 балла. Не успел — 0.`,
  penStepTest: (n: number, min: number) => `Тест: ${n} вопросов, ${min} минут. Все верно — 2 балла, 3–4 — 1 балл, меньше — 0.`,
  penHwLeft: "На домашку осталось",
  penHwDone: "Домашка сдана — 2 балла",
  penHwMissed: "Домашку не успел сдать — 0 баллов",
  penTestReady: (n: number, min: number) => `Теперь тест: ${n} вопросов на ${min} минут. Время пойдёт после нажатия кнопки.`,
  penStartBy: (time: string) => `Начни тест до ${time}, иначе за тест будет 0.`,
  penStart: "Начать тест",
  penTestLeft: "Осталось",
  penConfirm: "Закончить тест? Изменить ответы будет нельзя.",
  penResult: "Итог отработки",
  penHwPart: "Домашка",
  penTestPart: (c: number, n: number) => `Тест: ${c} из ${n} верно`,
  penTotal: "Итого",
  penPoints: (n: number) => `${n} ${n === 1 ? "балл" : n >= 2 && n <= 4 ? "балла" : "баллов"}`,
  penBack: "К домашке",
  journalTitle: "Мой журнал",
  journalLead: "Твои оценки, печатание и практика кода — всё в одном месте.",
  journalAverage: "Средняя оценка",
  journalDone: "Сдано тестов",
  journalTypingBest: "Рекорд печатания",
  journalCodeTopics: "Темы: Python и JS",
  journalTests: "Тесты",
  journalNoTests: "Ты ещё не сдал ни одного теста. Оценки появятся здесь после первого теста.",
  journalTestRunning: "Тест ещё идёт",
  journalNotSubmitted: "Не сдан",
  journalOutOf: (score: number, total: number) => `${score} из ${total}`,
  journalTypingTest: "Печатание",
  journalWpm: (n: number) => `${n} сл/мин`,
  journalGradeRule: (g: number[]) =>
    `Оценку ставит учитель по проценту правильных ответов: «5» — от ${g[0]}%, «4» — от ${g[1]}%, «3» — от ${g[2]}%, «2» — от ${g[3]}%, «1» — от ${g[4]}%.`,
  journalNoTyping: "Ты ещё не печатал на скорость.",
  journalToTyping: "Тренироваться",
  journalToJs: "К задачам",
  journalTeacherNote:
    "Это страница ученика: здесь он видит свои оценки, рекорд печатания и темы Python и JavaScript. Журнал группы — в панели учителя.",
  journalTeacherLink: "Открыть журнал группы",
  // игра на доске
  liveTitle: "Игра на доске",
  liveIn: (name: string) => `Ты в игре, ${name}!`,
  liveWatch: "Смотри на доску — игра скоро начнётся",
  livePlayers: (n: number) => `В игре: ${n}`,
  liveQuestionOf: (n: number, total: number) => `Вопрос ${n} из ${total}`,
  liveRead: "Читай вопрос на доске",
  liveChoose: "Выбери ответ",
  liveAccepted: "Ответ принят!",
  liveWaiting: (answered: number, joined: number) => `Ответили ${answered} из ${joined}`,
  liveCorrect: "Верно!",
  liveWrong: "Неверно",
  liveTimeUp: "Время вышло",
  liveRightAnswer: "Правильный ответ",
  livePlace: (place: number, of: number) => `Ты на ${place} месте из ${of}`,
  livePoints: (n: number) => {
    const last = n % 10;
    const word = n % 100 >= 11 && n % 100 <= 14 ? "очков" : last === 1 ? "очко" : last >= 2 && last <= 4 ? "очка" : "очков";
    return `${n.toLocaleString("ru-RU")} ${word}`;
  },
  liveSeeBoard: "Смотри рейтинг на доске",
  liveOver: "Игра окончена",
  liveCorrectOf: (c: number, total: number) => `Верно: ${c} из ${total}`,
  liveAnotherCode: "Ввести другой код",
  liveStreak: (n: number) => `${n} подряд`,
  liveBonus: (n: number) => `бонус за серию +${n}`,
  liveStreakHint: (n: number, bonus: number) => `Серия ${n} — верный ответ даст ещё +${bonus}`,
};

// В таджикском после числа слово не меняется: 1 савол, 5 савол.
const TJ: typeof RU = {
  langLabel: "Забон",
  loginLead: "Бо логин ва пароле, ки муаллим додааст, ворид шав.",
  login: "Логин",
  password: "Парол",
  signIn: "Ворид шудан",
  signInFailed: "Хатои воридшавӣ",
  or: "ё",
  guestEnter: "Бе бақайдгирӣ ворид шудан",
  guestEnterHint: "Сайтро дидан ва машқ кардан",
  guestEnterNote: "Пешрафт нигоҳ дошта намешавад, ба тестҳои муаллим ворид шудан мумкин нест.",
  guestBanner: "Реҷаи меҳмон: пешрафт нигоҳ дошта намешавад, ба ҳуҷраҳои муаллим ворид шудан мумкин нест.",
  guestSignIn: "Бо логин ворид шудан",
  guestNoRooms: "Дар реҷаи меҳмон ба ҳуҷраҳои муаллим ворид шудан мумкин нест. Барои супоридани тестҳо логин ва пароли муаллим лозим аст.",
  guestNoJournal: "Журнал танҳо барои хонандагони дорои логин аст: дар он баҳоҳо ва натиҷаҳо ҳастанд. Аз меҳмон ҳеҷ чиз нигоҳ дошта намешавад.",
  logout: "Баромадан",
  hello: (name) => `Салом, ${name}!`,
  roomCode: "Рамзи ҳуҷра",
  roomCodeHint: "Муаллим онро дар экран нишон медиҳад: 4 рақам.",
  backToTest: (title) => `Ба тести «${title}» баргаштан`,
  joinRoom: "Ба ҳуҷра ворид шудан",
  leaveRoom: "Аз ҳуҷра баромадан",
  youAreIn: (name) => `${name}, ту дар ҳуҷра ҳастӣ`,
  waiting: "Интизор мешавем, ки муаллим тестро оғоз кунад. Ин саҳифаро напӯш ва ҳоло интернетро хомӯш накун.",
  questionsWord: () => "савол",
  minutesWord: () => "дақиқа",
  studentsHere: () => "хонанда дар ин ҷо",
  loaded: "Тест боргирӣ шуд",
  loadedText: (n) => `${n} савол аллакай дар дастгоҳи ту ҳаст. Акнун `,
  turnOff: "интернетро хомӯш кун",
  loadedText2: ": Wi-Fi ва интернети мобилӣ. Тест бе он кор мекунад.",
  extended: "Муаллим вақт илова кард",
  extendedText: "Ҷавобҳои ту нигоҳ дошта шудаанд, тестро идома додан мумкин. Боз ",
  extendedText2: " ва «Идома»-ро пахш кун.",
  watched: "Агар ҳангоми тест интернет фаъол шавад ё ту аз саҳифа равӣ, муаллим инро мебинад. Вақт аллакай мегузарад.",
  start: "Оғози тест",
  resume: "Идомаи тест",
  startHint: "Тугма вақте кор мекунад, ки интернет хомӯш шавад",
  cantTurnOff: "Интернетро хомӯш карда наметавонам",
  withInternetText: "Бо интернет ҳам оғоз кардан мумкин, аммо муаллим қайди «бо интернет ҳал кард»-ро мебинад.",
  startWithInternet: "Бо интернети фаъол оғоз кардан",
  online: "Интернет фаъол аст",
  offline: "Интернет хомӯш аст",
  timeLeft: "Боқӣ монд",
  questionOf: (i, n) => `Саволи ${i} аз ${n}`,
  noTranslation: "Тарҷума нест — савол бо забони русӣ",
  back: "Ба қафо",
  next: "Навбатӣ",
  finish: "Анҷом",
  answered: (a, n) => `Ҷавоб дода шуд: ${a} аз ${n}`,
  allQuestions: "Ҳамаи саволҳо",
  questionAria: (i, done) => `Саволи ${i}${done ? ", ҷавоб дорад" : ""}`,
  finishTest: "Анҷоми тест",
  confirmPartial: (a, n) => `Ту ба ${a} аз ${n} савол ҷавоб додӣ. Тестро анҷом медиҳӣ?`,
  confirmAll: "Ҳамаи ҷавобҳо тайёранд. Тестро анҷом медиҳӣ?",
  noChanges: "Баъд аз ин ҷавобҳоро иваз кардан мумкин нест.",
  return: "Бозгашт",
  noticeOnline: "Интернет фаъол шуд — муаллим инро мебинад. То охири тест онро хомӯш нигоҳ дор.",
  noticeLeave: "Ту аз саҳифаи тест баромадӣ — муаллим инро мебинад.",
  noticeFinished: "Муаллим тестро анҷом дод.",
  noticeExtended: "Муаллим вақт илова кард.",
  finished: "Тест анҷом ёфт",
  savedHere: (a, n) => `Ҷавобҳо дар ҳамин дастгоҳ нигоҳ дошта шуданд (${a} аз ${n}).`,
  sendingToTeacher: "Онҳоро ба муаллим мефиристем…",
  turnOn: "Интернетро фаъол кун",
  turnOnRest: ", то ҷавобҳо ба муаллим фиристода шаванд.",
  sending: "Мефиристем…",
  send: "Фиристодани ҷавобҳо",
  signInAgain: "Аз нав ворид шудан",
  dontClose: "Саҳифаро напӯш. Агар пӯшӣ ҳам, ҷавобҳо гум намешаванд — танҳо тестро аз нав кушо.",
  reLogin: "Бояд аз нав ворид шавӣ. Ҷавобҳо дар ҳамин дастгоҳ нигоҳ дошта шудаанд — баъди воридшавӣ тест худаш кушода мешавад.",
  sendFailed: "Фиристодан нашуд",
  yourResult: "Натиҷаи ту",
  of: "аз",
  verdicts: [
    "Аъло! Ҳамаи ҷавобҳо дурустанд.",
    "Хеле хуб! Қариб ҳамааш дуруст аст.",
    "Хуб! Баъзе мавзӯъҳоро такрор кардан лозим.",
    "Бад нест, аммо мавзӯъҳоро такрор кардан даркор.",
    "Рӯҳафтода нашав: дарсҳоро такрор кун ва боз кӯшиш намо.",
  ],
  resultSent: "Натиҷа аллакай назди муаллим аст.",
  review: "Таҳлили хатоҳо",
  noAnswer: "Ҷавоб нест",
  yourAnswer: (option) => `Ҷавоби ту: ${option}`,
  rightAnswer: (option) => `Ҷавоби дуруст: ${option}`,
  reviewLater:
    "Таҳлил худаш дар ин ҷо пайдо мешавад, вақте ки муаллим тестро барои ҳама анҷом диҳад: ҳамин тавр касе ба дигарон ҷавоб гуфта наметавонад.",
  reviewOffline: "Барои дидани он интернетро фаъол кун.",
  closed: "Тест аллакай анҷом ёфтааст",
  closedText: "Ин тест пеш аз он ки ту онро боргирӣ кунӣ, анҷом ёфт.",
  otherCode: "Рамзи дигар ворид кардан",
  error: "Хато",
  navTest: "Тест бо рамз",
  navPractice: "Машқ",
  practiceTitle: "Машқ",
  practiceLead: "Мавзӯъро интихоб кун ва ба саволҳо ҷавоб деҳ. Дар ин ҷо вақт ва баҳо нест: баъди ҳар ҷавоб фавран маълум мешавад, ки дуруст аст ё не.",
  allTopics: "Ҳамаи мавзӯъҳо якҷоя",
  month: (m) => (m ? `Моҳи ${m}` : "Мавзӯъҳои дигар"),
  allTopicsHint: (n) => `${n} саволи тасодуфӣ аз ҳамаи дарсҳо`,
  topicCount: (n) => `${n} савол`,
  noTopics: "Ҳоло барои машқ савол нест.",
  backToTopics: "Ҳамаи мавзӯъҳо",
  slidesOpen: "Презентатсия",
  summaryShow: "Мухтасар дар бораи мавзӯъ",
  summaryHide: "Пинҳон кардан",
  summaryNoTj: "Тарҷума ба тоҷикӣ ҳоло нест — ана бо русӣ:",
  right: "Дуруст!",
  wrong: "Нодуруст.",
  correctIs: (option) => `Ҷавоби дуруст: ${option}`,
  scoreNow: (score, done) => `Дуруст ${score} аз ${done}`,
  practiceDone: "Машқ тамом шуд",
  again: "Боз як бор",
  otherTopic: "Мавзӯи дигар",
  // печатание
  typingTap: "Ин ҷо пахш кун ва чопро оғоз кун",
  typingTitle: "Тез чоп кардан",
  typingCardHint: "Калимаҳои англисӣ · 30 ё 60 сония",
  typingLead: "Калимаҳоро ҳарчи тезтар чоп кун. Вақтсанҷ аз ҳарфи аввал оғоз мешавад. Баъди калима — фосила.",
  typingRestart: "Боз як бор",
  typingRecord: "Рекорди ту",
  typingNewRecord: "Рекорди нав! Муаллим онро мебинад.",
  typingGoal: (goal: number) => `Меъёр — ${goal} калима дар як дақиқа`,
  typingSeconds: (n: number) => `${n} сон.`,
  wpm: "калима дар як дақиқа",
  typingHideWpm: "пинҳон",
  typingShowWpm: "суръатро нишон деҳ",
  typingRoomLead: (n: number) => `Санҷиши чоп: ${n} сония. Вақтсанҷ аз ҳарфи аввал оғоз мешавад.`,
  typingWaiting: "Интизорем, ки муаллим оғоз кунад. Ин саҳифаро напӯш.",
  typingSent: "Натиҷа аллакай дар назди муаллим аст.",
  typingClosed: "Муаллим ин санҷишро аллакай анҷом дод.",
  typingOneTry: "Танҳо як кӯшиш: бодиққат чоп кун.",
  typingGoalPassed: (goal: number) => `Меъёри ${goal} калима дар як дақиқа — гузашт!`,
  typingGoalMissed: (goal: number, left: number) => `Меъёр — ${goal} калима дар як дақиқа. ${left} калима нарасид. Машқ кун ва боз кӯшиш кун.`,
  // практика JavaScript
  jsTitle: "JavaScript",
  jsCardHint: "Код навис ва масъалаҳо ҳал кун",
  pyCardHint: "Асосҳои барномасозӣ: кодро худат навис",
  pyCourseTitle: "Python аз сифр",
  pyCourseHint: (lessons, tasks) => `Курс: ${lessons} дарс, ${tasks} масъала`,
  pyLoading: "Python бор мешавад… Бори аввал то як дақиқа мекашад, баъд — зуд.",
  pyLoadFailed: "Python бор нашуд. Интернетро санҷ.",
  pyLoadAgain: "Боз бор кардан",
  pyInput: "Вақте ки код бо input() мепурсад, сайт худаш ворид мекунад:",
  pyOtherInput: "сайт чизи дигар ворид кард:",
  symTitle: "Машқ: аломатҳо",
  symLead: "Қавсҳо, нохунакҳо, # ва : — бе онҳо код намешавад. Ҳар тугмаро ёб.",
  symHow: "Клавиатураро ба англисӣ гузарон ва аломати экранро чоп кун. Дар поён навишта шудааст, ки кадом тугмаҳоро пахш кунӣ.",
  symLines: "Акнун — сатрҳои код",
  symLayout: "Ба назар мерасад, ки забони дигар фаъол аст. Ба англисӣ гузарон: Win + Фосила ё Alt + Shift.",
  symField: "Майдон барои чоп",
  symTogether: "якҷоя",
  symDone: "Тайёр! Аломатҳо ёфт шуданд.",
  symResult: (sec, wrong) => `Вақт: ${sec} с · хатоҳо: ${wrong}`,
  symAgain: "Боз як бор",
  symToTopics: "Ба мавзӯъҳои Python",
  jsProgress: (topics, allTopics, tasks, allTasks) =>
    `Мавзӯъҳои гузашта: ${topics} аз ${allTopics} · масъалаҳои ҳалшуда: ${tasks} аз ${allTasks}`,
  jsTasks: (n) => `${n} масъала`,
  jsTopicOf: (i, n) => `Мавзӯи ${i} аз ${n}`,
  jsTopicPassed: "Мавзӯъ гузашт",
  jsAllDone: "Ҳамаи мавзӯъҳо гузаштанд! Офарин.",
  jsTryIt: "Коди мисолҳоро иваз карда, боз иҷро кардан мумкин.",
  jsToTasks: "Ба масъалаҳо",
  jsContinue: "Идома додан",
  jsIntro: "Шарҳ",
  jsRun: "Иҷро кардан",
  jsCheck: "Санҷидан",
  jsReset: "Аз нав сар кардан",
  jsResetConfirm: "Кодро пок кунам? Он чи дар ин масъала навиштӣ, нест мешавад.",
  jsResetExample: "Мисолро баргардонидан",
  jsOutput: "Натиҷа",
  jsNoOutput: "Код чизе набаровард.",
  jsRunning: "Иҷро мешавад…",
  jsExample: "Мисол",
  jsShouldPrint: "Бояд барорад:",
  jsShouldReturn: "бояд баргардонад",
  jsTaskOf: (i, n) => `Масъалаи ${i} аз ${n}`,
  jsTaskAria: (i, done) => `Масъалаи ${i}${done ? ", ҳал шуд" : ""}`,
  jsHint: "Маслиҳат",
  jsLearn: "Нав",
  jsLearnPrints: "Мебарорад:",
  jsCorrect: "Дуруст! Масъала ҳал шуд.",
  jsTopicDone: "Мавзӯъ гузашт! Ҳамаи масъалаҳо ҳал шуданд.",
  jsNextTask: "Масъалаи навбатӣ",
  jsPrevTask: "Қаблӣ",
  jsNextTopic: "Мавзӯи навбатӣ",
  jsWrong: "Ҳоло нодуруст",
  jsCaseOf: (i, n) => `Санҷиши ${i} аз ${n}`,
  jsOtherValues: "сайт қиматҳои тағйирёбандаҳои туро иваз кард:",
  jsMissingVar: (name, code) =>
    `Тағйирёбандаи \`${name}\` нест. Онро дар аввали код соз, чунон ки дар масъала гуфта шудааст: \`${code}\``,
  jsExpected: "Бояд",
  jsGot: "Дар ту",
  jsEmpty: "(холӣ)",
  jsButReturned: "аммо баргардонд",
  jsNoReturn: "Функсия ҳеҷ чиз барнагардонд. `return` навиштанро фаромӯш накардӣ?",
  jsFnMissing: (name) => `Функсияи \`${name}\` ёфт нашуд. Санҷ, ки номаш маҳз ҳамин аст.`,
  jsTimeout: "Код хеле дароз кор кард (зиёда аз 3 сония) ва қатъ карда шуд. Шояд давр ҳеҷ гоҳ тамом намешавад.",
  jsBroken: "Санҷидан нашуд. Саҳифаро нав кун ва боз кӯшиш кун.",
  jsLine: (n) => `сатри ${n}`,
  jsRuleTitle: "Ҷавоб дуруст аст, аммо:",
  jsSaveFailed: "Ҳал дуруст аст, аммо нигоҳ доштан нашуд — интернетро санҷ.",
  jsRetry: "Боз нигоҳ доштан",
  jsTeacherNote: "Шумо ҳамчун муаллим ворид шудед: ҳалҳо дар ин ҷо нигоҳ дошта намешаванд.",
  jsShortcut: "Ctrl + Enter — санҷидан",
  jsEditor: "Муҳаррири код",
  // журнали хонанда
  navJournal: "Журнал",
  navHomework: "Вазифа",
  hwTitle: "Вазифаҳои хонагӣ",
  hwLead: "Вазифаҳои муаллим барои гурӯҳи ту. То мӯҳлат супор: дар хона дарс беҳтар мустаҳкам мешавад.",
  hwEmpty: "Муаллим ҳоло чизе насупурдааст.",
  hwNoGroup:
    "Ту ҳоло дар гурӯҳ нестӣ. Аз муаллим хоҳиш кун, ки туро ба гурӯҳ илова кунад — он гоҳ вазифаҳо дар ин ҷо пайдо мешаванд.",
  hwToDo: "Бояд супорӣ",
  hwDone: "Супорида шуд",
  hwStatusDone: "Супорида шуд",
  hwStatusLate: "Бо дер супорида шуд",
  hwStatusOpen: "Насупорида",
  hwStatusOverdue: "Мӯҳлат гузашт",
  hwDue: (date: string) => `то ${date}`,
  hwDueWas: (date: string) => `мӯҳлат ${date} буд`,
  hwSoon: "камтар аз як шабонарӯз",
  hwMonths: ["январ", "феврал", "март", "апрел", "май", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"],
  hwBack: "Ҳамаи вазифаҳо",
  hwWhat: "Чӣ супоридан лозим",
  hwStepCode: (n, lang) => `Масъалаи ${n} · ${lang}`,
  hwCodeHint: "Кодро навис ва санҷ, ки кор мекунад. Бо ёрии AI ҳам мумкин — асосан, фаҳм, ки он чӣ тавр кор мекунад.",
  hwCodeLabel: (n) => `Код барои масъалаи ${n}`,
  hwStepZip: "Архиви ZIP-и лоиҳа",
  hwStepZipHint:
    "Ҷузвдони лоиҳаро ба .zip фишор: тугмаи рости муш дар ҷузвдон → «Отправить» → «Сжатая ZIP-папка». Ҷузвдони node_modules-ро нагузор. То 4 МБ.",
  hwPickZip: "Файли .zip-ро интихоб кун",
  hwReplaceZip: "Архиви дигарро интихоб кун",
  hwStepGithub: "Пайванд ба GitHub",
  hwStepGithubHint: "Пайванд ба репозиторийи кушода (Public) бо лоиҳа: https://github.com/логин/лоиҳа",
  hwStepSite: "Пайванд ба сайт",
  hwStepSiteHint: "Суроғае, ки сайти ту дар Vercel ё Netlify бо он кушода мешавад: https://loiha.vercel.app",
  hwSubmit: "Вазифаро супоридан",
  hwSave: "Тағйиротро нигоҳ доштан",
  hwSubmittedAt: (date: string) => `Супорида шуд: ${date}`,
  hwCanEdit: "То мӯҳлат метавонӣ ислоҳ карда, аз нав супорӣ.",
  hwLocked: "Мӯҳлат гузашт — супоридаро дигар тағйир додан мумкин нест.",
  hwLateWarn: "Мӯҳлат аллакай гузашт. Ҳарчи зудтар супор — вазифа бо қайди «бо дер» сабт мешавад.",
  hwSent: "Тайёр! Вазифа супорида шуд.",
  hwNotFound: "Чунин вазифа нест. Ба рӯйхат баргард.",
  hwTeacherNote: "Хонандагон вазифаҳои хонагиро дар ин ҷо мебинанд. Вазифа додан ба гурӯҳ — дар панели муаллим.",
  hwTeacherLink: "«Вазифа»-ро кушодан",
  guestNoHomework: "Вазифаҳои хонагӣ танҳо барои хонандагони дорои логин: муаллим онҳоро ба гурӯҳи худ медиҳад.",
  penTitle: "Ҷуброн",
  penBanner: "Ту вазифаи хонагиро насупоридӣ — барои ту ҷуброн. Онро ҳозир кушо.",
  penOpen: "Ҷубронро кушодан",
  penLead: "Вазифаи хонагӣ сари вақт супорида нашуд. Аввал онро пурра супор, баъд тести кӯтоҳ.",
  penStepHw: (min) => `Вазифаро дар ${min} дақиқа пурра супор — 2 хол. Нарасидӣ — 0.`,
  penStepTest: (n, min) => `Тест: ${n} савол, ${min} дақиқа. Ҳама дуруст — 2 хол, 3–4 — 1 хол, камтар — 0.`,
  penHwLeft: "Барои вазифа монд",
  penHwDone: "Вазифа супорида шуд — 2 хол",
  penHwMissed: "Вазифаро супорида натавонистӣ — 0 хол",
  penTestReady: (n, min) => `Акнун тест: ${n} савол дар ${min} дақиқа. Вақт баъди пахши тугма оғоз мешавад.`,
  penStartBy: (time) => `Тестро то ${time} оғоз кун, вагарна барои тест 0 мешавад.`,
  penStart: "Тестро оғоз кардан",
  penTestLeft: "Монд",
  penConfirm: "Тестро анҷом диҳӣ? Ҷавобҳоро дигар тағйир додан мумкин нест.",
  penResult: "Натиҷаи ҷуброн",
  penHwPart: "Вазифаи хонагӣ",
  penTestPart: (c, n) => `Тест: ${c} аз ${n} дуруст`,
  penTotal: "Ҳамагӣ",
  penPoints: (n) => `${n} хол`,
  penBack: "Ба вазифаҳо",
  journalTitle: "Журнали ман",
  journalLead: "Баҳоҳо, чоп ва машқи код — ҳама дар як ҷо.",
  journalAverage: "Баҳои миёна",
  journalDone: "Тестҳои супурдашуда",
  journalTypingBest: "Рекорди чоп",
  journalCodeTopics: "Мавзӯъҳо: Python ва JS",
  journalTests: "Тестҳо",
  journalNoTests: "Ту ҳоло ягон тест насупурдаӣ. Баҳоҳо баъди тести аввал дар ин ҷо пайдо мешаванд.",
  journalTestRunning: "Тест ҳоло идома дорад",
  journalNotSubmitted: "Супурда нашуд",
  journalOutOf: (score, total) => `${score} аз ${total}`,
  journalTypingTest: "Чоп",
  journalWpm: (n) => `${n} кал/дақ`,
  journalGradeRule: (g) =>
    `Баҳоро муаллим аз рӯи фоизи ҷавобҳои дуруст мегузорад: «5» — аз ${g[0]}%, «4» — аз ${g[1]}%, «3» — аз ${g[2]}%, «2» — аз ${g[3]}%, «1» — аз ${g[4]}%.`,
  journalNoTyping: "Ту ҳоло бо суръат чоп накардаӣ.",
  journalToTyping: "Машқ кардан",
  journalToJs: "Ба масъалаҳо",
  journalTeacherNote:
    "Ин саҳифаи хонанда аст: дар ин ҷо ӯ баҳоҳо, рекорди чоп ва мавзӯъҳои Python ва JavaScript-ро мебинад. Журнали гурӯҳ — дар панели муаллим.",
  journalTeacherLink: "Журнали гурӯҳро кушодан",
  liveTitle: "Бозӣ дар тахта",
  liveIn: (name) => `Ту дар бозӣ, ${name}!`,
  liveWatch: "Ба тахта нигоҳ кун — бозӣ ба зудӣ оғоз мешавад",
  livePlayers: (n) => `Дар бозӣ: ${n}`,
  liveQuestionOf: (n, total) => `Саволи ${n} аз ${total}`,
  liveRead: "Саволро дар тахта хон",
  liveChoose: "Ҷавобро интихоб кун",
  liveAccepted: "Ҷавоб қабул шуд!",
  liveWaiting: (answered, joined) => `${answered} аз ${joined} ҷавоб доданд`,
  liveCorrect: "Дуруст!",
  liveWrong: "Нодуруст",
  liveTimeUp: "Вақт тамом шуд",
  liveRightAnswer: "Ҷавоби дуруст",
  livePlace: (place, of) => `Ту дар ҷои ${place} аз ${of}`,
  livePoints: (n) => `${n.toLocaleString("ru-RU")} хол`,
  liveSeeBoard: "Рейтингро дар тахта бин",
  liveOver: "Бозӣ тамом шуд",
  liveCorrectOf: (c, total) => `Дуруст: ${c} аз ${total}`,
  liveAnotherCode: "Рамзи дигар ворид кардан",
  liveStreak: (n) => `${n} пай дар пай`,
  liveBonus: (n) => `бонус барои силсила +${n}`,
  liveStreakHint: (n, bonus) => `Силсила ${n} — ҷавоби дуруст боз +${bonus} медиҳад`,
};

const TEXT = { ru: RU, tj: TJ };

// Русские тексты — для ошибок, которые сохраняются по-русски и переводятся при показе
export const RU_TEXT = RU;

// Сервер присылает ошибки по-русски — переводим те, что может увидеть ученик
const ERRORS_TJ: Record<string, string> = {
  "Нет связи с сервером. Проверьте интернет.": "Бо сервер алоқа нест. Интернетро санҷед.",
  "Что-то пошло не так": "Чизе нодуруст шуд",
  "Слишком часто. Попробуй ещё раз": "Хеле зуд-зуд. Боз кӯшиш кун",
  "Введите логин и пароль": "Логин ва паролро ворид кунед",
  "Неверный логин или пароль": "Логин ё парол нодуруст аст",
  "Код комнаты — 4 цифры": "Рамзи ҳуҷра — 4 рақам",
  "Комнаты с таким кодом нет или тест уже завершён": "Ҳуҷра бо чунин рамз нест ё тест аллакай анҷом ёфтааст",
  "Комната не найдена": "Ҳуҷра ёфт нашуд",
  "Нет доступа": "Дастрасӣ нест",
  "В гостевом режиме это недоступно": "Дар реҷаи меҳмон ин дастрас нест",
  "Нужно войти в систему": "Бояд ба система ворид шавед",
  "Сначала войдите в комнату по коду": "Аввал бо рамз ба ҳуҷра ворид шавед",
  "Тест ещё не начался": "Тест ҳанӯз оғоз нашудааст",
  "Тест уже завершён": "Тест аллакай анҷом ёфтааст",
  "Время теста уже вышло": "Вақти тест аллакай тамом шуд",
  "Время этого теста уже вышло": "Вақти ин тест аллакай тамом шуд",
  "Ты уже отправил ответы": "Ту ҷавобҳоро аллакай фиристодӣ",
  "Неверный формат запроса": "Дархост нодуруст аст",
  "Тема не найдена": "Мавзӯъ ёфт нашуд",
  "Задача не найдена": "Масъала ёфт нашуд",
  "Слишком длинный код": "Код хеле дароз аст",
  "Задание не найдено": "Вазифа ёфт нашуд",
  "Это задание другой группы": "Ин вазифаи гурӯҳи дигар аст",
  "Срок прошёл — сданное задание уже не изменить": "Мӯҳлат гузашт — вазифаи супоридаро дигар тағйир додан мумкин нест",
  "Архив больше 4 МБ. Уберите из папки node_modules и большие картинки и сожмите снова":
    "Архив аз 4 МБ калон аст. node_modules ва расмҳои калонро аз ҷузвдон бароред ва аз нав фишор диҳед",
  "Прикрепите ZIP-архив проекта": "Архиви ZIP-и лоиҳаро замима кунед",
  "Нужен файл .zip — сожмите папку проекта в ZIP-архив":
    "Файли .zip лозим аст — ҷузвдони лоиҳаро ба архиви ZIP фишор диҳед",
  "Архив пустой": "Архив холӣ аст",
  "Это не ZIP-архив. Сожмите папку проекта именно в .zip (не .rar и не .7z)":
    "Ин архиви ZIP нест. Ҷузвдони лоиҳаро маҳз ба .zip фишор диҳед (на .rar ва на .7z)",
  "Ссылка на GitHub должна вести на проект: https://github.com/логин/проект":
    "Пайванди GitHub бояд ба лоиҳа барад: https://github.com/логин/лоиҳа",
  "Вставьте ссылку на сайт, например https://мой-проект.vercel.app":
    "Пайванди сайтро гузоред, масалан https://loiha.vercel.app",
  "Это ссылка на код. Нужна ссылка, по которой открывается сам сайт (Vercel, Netlify)":
    "Ин пайванд ба код аст. Пайванде лозим аст, ки худи сайт бо он кушода мешавад (Vercel, Netlify)",
  "Нужна ссылка на сайт в Vercel или Netlify: https://проект.vercel.app или https://проект.netlify.app":
    "Пайванд ба сайт дар Vercel ё Netlify лозим аст: https://loiha.vercel.app ё https://loiha.netlify.app",
  "Такого проекта в GitHub нет или он закрытый. Проверьте ссылку и сделайте репозиторий публичным (Public)":
    "Чунин лоиҳа дар GitHub нест ё он пӯшида аст. Пайвандро санҷед ва репозиторийро кушода (Public) кунед",
  "Сайт по этой ссылке не открывается. Откройте её сами и скопируйте адрес, где виден ваш сайт":
    "Сайт бо ин пайванд кушода намешавад. Онро худатон кушоед ва суроғаеро нусхабардорӣ кунед, ки сайтатон намоён аст",
  "Сайт закрыт паролем. Пришлите основной адрес проекта (Domains в Vercel) или откройте доступ для всех":
    "Сайт бо парол пӯшида аст. Суроғаи асосии лоиҳаро (Domains дар Vercel) фиристед ё дастрасиро барои ҳама кушоед",
  "Отработка не найдена": "Ҷуброн ёфт нашуд",
  "Сначала сдайте домашнее задание": "Аввал вазифаи хонагиро супоред",
  "Отработка уже закончилась": "Ҷуброн аллакай анҷом ёфт",
  "В выбранных темах нет вопросов. Скажите учителю": "Дар мавзӯъҳои интихобшуда савол нест. Ба муаллим гӯед",
  "Время теста вышло": "Вақти тест тамом шуд",
  "Тест ещё не начат": "Тест ҳанӯз оғоз нашудааст",
  "Этот вопрос уже закрыт": "Ин савол аллакай пӯшида шуд",
  "Ещё рано — читай вопрос на доске": "Ҳоло барвақт аст — саволро дар тахта хон",
  "Ты уже ответил на этот вопрос": "Ту ба ин савол аллакай ҷавоб додӣ",
  "Это игра на доске": "Ин бозӣ дар тахта аст",
  "Это не игра на доске": "Ин бозӣ дар тахта нест",
  [RU.signInFailed]: TJ.signInFailed,
  [RU.sendFailed]: TJ.sendFailed,
  [RU.reLogin]: TJ.reLogin,
  [RU.error]: TJ.error,
};

function translateError(message: string, lang: Lang) {
  if (lang === "ru" || !message) return message;
  return ERRORS_TJ[message] ?? message;
}

// Переключатель «Рус | Тоҷ»
export function LangSwitch({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { lang, t } = useLang();
  const options: [Lang, string, string][] = [
    ["ru", "Рус", "Русский"],
    ["tj", "Тоҷ", "Тоҷикӣ"],
  ];
  return (
    <div
      role="group"
      aria-label={t.langLabel}
      className={`inline-flex flex-none rounded-full p-1 ${tone === "dark" ? "bg-white/15" : "bg-line/70"}`}
    >
      {options.map(([value, short, full]) => {
        const active = lang === value;
        return (
          <button
            key={value}
            type="button"
            lang={value === "tj" ? "tg" : "ru"}
            title={full}
            aria-pressed={active}
            onClick={() => setLang(value)}
            className={`rounded-full px-3 py-1 text-sm font-bold transition ${
              active
                ? tone === "dark"
                  ? "bg-white text-cobalt"
                  : "bg-white text-ink shadow-[0_2px_0_var(--color-line)]"
                : tone === "dark"
                  ? "text-white/80 hover:text-white"
                  : "text-muted hover:text-ink"
            }`}
          >
            {short}
          </button>
        );
      })}
    </div>
  );
}
