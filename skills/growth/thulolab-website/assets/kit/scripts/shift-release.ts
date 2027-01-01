import { dayNumber, isDay } from "../site/lib/calendar.ts";
import { today } from "../site/lib/release.ts";
import { MAX_PER_DAY, MAX_PER_WEEK } from "./lib/content-editorial.ts";
import { certified } from "./lib/release-certificate.ts";
import { calendarOf, planDates, writeDates, type Accept } from "./lib/release-dates.ts";

type Options = { dry?: boolean; now?: string; perDay?: number; perWeek?: number; accept: Accept };

export function shiftSchedule(root: string, from: string, days: number, { dry = false, now = today(), perDay = MAX_PER_DAY, perWeek = MAX_PER_WEEK, accept }: Options): [path: string, day: string][] {
  const planned = planDates(root, { action: "shift", from: dayNumber(from), days }, { perDay, perWeek }, now);
  if (!dry) writeDates(root, planned, accept);
  return calendarOf(planned.entries);
}

function main(argv: string[]): number {
  const dry = argv.includes("--dry-run"), rest = argv.filter((arg) => arg !== "--dry-run");
  const given = Object.fromEntries([[rest[0], rest[1]], [rest[2], rest[3]]]);
  const from = given["--from"] ?? "", days = /^-?[0-9]+$/.test(given["--days"] ?? "") ? Number(given["--days"]) : 0;
  if (rest.length !== 4 || !isDay(from) || days === 0) {
    console.error("Usage: node scripts/shift-release.ts --from YYYY-MM-DD --days N [--dry-run]\n--from must be a real day, and N a whole number that is not 0.");
    return 2;
  }
  const moved = shiftSchedule(process.cwd(), from, days, { dry, accept: certified(process.cwd()) });
  for (const [path, day] of moved) console.log(day + "  " + path);
  console.log((dry ? "Would move " : "Moved ") + moved.length + " articles by " + days + " days.");
  return 0;
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
