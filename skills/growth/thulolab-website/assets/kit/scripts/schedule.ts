import { addDays, dayNumber, isDay } from "../site/lib/calendar.ts";
import { today } from "../site/lib/release.ts";
import { MAX_PER_DAY, MAX_PER_WEEK } from "./lib/content-editorial.ts";
import { certified } from "./lib/release-certificate.ts";
import { calendarOf, planDates, writeDates, type Accept } from "./lib/release-dates.ts";
import { recover } from "./lib/release-write.ts";

type Options = { dry?: boolean; now?: string; perDay?: number; perWeek?: number; accept: Accept };

export function schedule(root: string, from: string, { dry = false, now = today(), perDay = MAX_PER_DAY, perWeek = MAX_PER_WEEK, accept }: Options): [path: string, day: string][] {
  const planned = planDates(root, { action: "schedule", from: dayNumber(from) }, { perDay, perWeek }, now);
  if (!dry) writeDates(root, planned, accept);
  return calendarOf(planned.entries);
}

function main(argv: string[]): number {
  if (argv.length === 1 && argv[0] === "--recover") {
    const back = recover(process.cwd());
    console.log(back.length ? "Put back " + back.length + " articles: " + back.join(", ") : "No run stopped halfway. Nothing to put back.");
    return 0;
  }
  const dry = argv.includes("--dry-run"), rest = argv.filter((arg) => arg !== "--dry-run");
  const from = rest.length ? rest[1] : addDays(today(), 1);
  if (rest.length && (rest.length !== 2 || rest[0] !== "--from" || !isDay(from))) {
    console.error("Usage: node scripts/schedule.ts [--from YYYY-MM-DD] [--dry-run]\n       node scripts/schedule.ts --recover\n--from must be a real day.");
    return 2;
  }
  const planned = schedule(process.cwd(), from, { dry, accept: certified(process.cwd()) });
  for (const [path, day] of planned) console.log(day + "  " + path);
  const last = planned.at(-1)?.[1];
  console.log((dry ? "Would date " : "Dated ") + planned.length + " queued articles, at most " + MAX_PER_DAY + " pages a day and " + MAX_PER_WEEK + " articles a week" + (last ? ", the last on " + last : "") + ".");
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
