// Настройки игры на доске — общие для сервера и браузера

// Сколько секунд вопрос висит на доске до того, как можно отвечать (ученики читают)
export const READ_SEC = 4;
// Сколько секунд даётся на ответ — учитель выбирает при создании игры
export const LIVE_SECONDS = [10, 20, 30] as const;
export const LIVE_MAX_QUESTIONS = 50;
// После конца времени игра идёт сама: правильный ответ висит REVEAL_SEC секунд, потом рейтинг — BOARD_SEC,
// потом следующий вопрос. Учитель может нажать «Пауза» или «Дальше».
export const REVEAL_SEC = 5;
export const BOARD_SEC = 7;

// Серия верных ответов подряд: второй подряд +100, третий +200 … не больше +500.
// Угадывать наугад невыгодно: неверный ответ обнуляет серию.
export function streakBonus(streak: number) {
  return streak >= 2 ? Math.min(streak - 1, 5) * 100 : 0;
}

// Цвета вариантов ответа — одинаковые на доске и в телефоне, чтобы ученик быстро находил «свой»
export const OPTION_COLORS = [
  { bg: "#ff7a45", edge: "#d9531f", text: "#ffffff" },
  { bg: "#ffc53d", edge: "#d9980a", text: "#5c3b00" },
  { bg: "#22b573", edge: "#178a56", text: "#ffffff" },
  { bg: "#9b6bff", edge: "#7445e0", text: "#ffffff" },
  { bg: "#2bb4d9", edge: "#1a8cad", text: "#ffffff" },
  { bg: "#ff6fa8", edge: "#d94683", text: "#ffffff" },
];
export const LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];
