// Темы курса по месяцам: 1-й, 2-й, 3-й месяц и в конце — темы без месяца

export const MONTHS = [1, 2, 3] as const;

export function byMonth<T extends { month: number | null }>(topics: T[]): { month: number | null; topics: T[] }[] {
  const groups: { month: number | null; topics: T[] }[] = [];
  for (const month of [...MONTHS, null]) {
    const list = topics.filter((topic) => (topic.month ?? null) === month);
    if (list.length > 0) groups.push({ month, topics: list });
  }
  return groups;
}

// Для панели учителя (по-русски)
export const monthTitle = (month: number | null) => (month ? `${month}-й месяц` : "Без месяца");
