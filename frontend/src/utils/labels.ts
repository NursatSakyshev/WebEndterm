import type { AttemptMode, Difficulty } from "../types";

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Лёгкий",
  medium: "Средний",
  hard: "Сложный",
};

export const MODE_LABEL: Record<AttemptMode, string> = {
  random: "Случайные вопросы",
  mistakes: "Работа над ошибками",
  collection: "Подборка",
};

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const LETTERS = ["A", "B", "C", "D", "E", "F"];
