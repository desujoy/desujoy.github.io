export type Day = { date: string; count: number };

export function shapeContributions(json: unknown): Day[] {
  const weeks = (json as any)?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) return [];
  const days: Day[] = [];
  for (const w of weeks) {
    for (const d of w?.contributionDays ?? []) {
      if (typeof d?.date === "string") days.push({ date: d.date, count: Number(d.contributionCount) || 0 });
    }
  }
  return days;
}
