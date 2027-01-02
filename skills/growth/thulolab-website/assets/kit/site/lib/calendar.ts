const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86400000;
const EPOCH = 719163;

export function isDay(text: string): boolean {
  const at = ISO.test(text) ? Date.parse(text + "T00:00:00Z") : NaN;
  return !Number.isNaN(at) && new Date(at).toISOString().slice(0, 10) === text;
}

export function dayNumber(text: string): number {
  if (!isDay(text)) throw new Error("not a date: " + text + " is not a real day written YYYY-MM-DD");
  return Date.parse(text + "T00:00:00Z") / DAY_MS + EPOCH;
}

export function dayText(day: number): string {
  const text = new Date((day - EPOCH) * DAY_MS).toISOString().slice(0, 10);
  if (!isDay(text)) throw new Error("day " + day + " is past the year 9999");
  return text;
}

export const addDays = (day: string, days: number): string => dayText(dayNumber(day) + days);
