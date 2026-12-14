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
