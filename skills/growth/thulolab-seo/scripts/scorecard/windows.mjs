import { addDays, pacificDate } from "./util.mjs";

export const WINDOW_DAYS = 28;
export const AI_SINCE = "2026-05-18";
export const BRAND_SINCE = "2026-02-21";

export function windowsEnding(end) {
  const start = addDays(end, 1 - WINDOW_DAYS);
  return { current: { start, end }, previous: { start: addDays(start, -WINDOW_DAYS), end: addDays(start, -1) } };
}

export function searchWindows(now, lagDays, firstIncomplete = null) {
  const latest = addDays(pacificDate(now), -lagDays);
  const settled = firstIncomplete ? addDays(firstIncomplete, -1) : latest;
  return windowsEnding(settled < latest ? settled : latest);
}

export const covers = (since, window) => window.start >= since;
