/** The time and its zone as separate pieces, e.g. { time: "10:46 PM", zone: "GMT+5:30" }, so a small screen can show just the time. */
export function formatTimeParts(date: Date, timeZone: string): { time: string; zone: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
    timeZoneName: "short",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { time: `${get("hour")}:${get("minute")} ${get("dayPeriod")}`, zone: get("timeZoneName") };
}

export function formatTime(date: Date, timeZone: string): string {
  const { time, zone } = formatTimeParts(date, timeZone);
  return `${time} ${zone}`;
}

/** Milliseconds until the next whole minute (every UTC offset is a whole number of minutes), so a clock flips exactly on the minute instead of lagging up to a poll interval. */
export function msToNextMinute(now: Date): number {
  return 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds());
}
