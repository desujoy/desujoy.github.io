export type Day = { date: string; count: number };

/** The calendar's days in date order. With `lastWeeks`, only that many of the most recent (Sunday-first) weeks, so the first day is always a Sunday. */
export function shapeContributions(json: unknown, lastWeeks?: number): Day[] {
  const weeks = (json as any)?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) return [];
  const days: Day[] = [];
  for (const w of lastWeeks ? weeks.slice(-lastWeeks) : weeks) {
    for (const d of w?.contributionDays ?? []) {
      if (typeof d?.date === "string") days.push({ date: d.date, count: Number(d.contributionCount) || 0 });
    }
  }
  return days;
}
