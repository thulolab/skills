import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const load = (path) => import(pathToFileURL(join(process.argv[2], path)).href);
const { isOut, lastWaiting, listArticles } = await load("site/lib/release.ts");
const { fullDays, fullWeeks, liveDay, nextLine, pacedOf } = await load("scripts/lib/release-pace.ts");
const last = (root, now) => {
  try {
    return lastWaiting(root, now);
  } catch (error) {
    if (!/is not a real day/.test(error.message)) throw error;
    return "unreadable";
  }
};
const paced = ({ articles, kept, today, per_day: perDay, per_week: perWeek }) => {
  const listed = articles.map(({ published, draft, passed, group }, i) => ({ path: `/x${i}/`, published, reviewed: passed, meta: { alternates: "en=" + group, ...(draft ? { draft: "yes" } : {}) } }));
  const places = listed.map((a, i) => liveDay(a, articles[i].line ?? undefined, kept, today)), all = listed.map((a, i) => pacedOf(a, places[i]));
  return { places, lines: listed.map((a, i) => nextLine(a, articles[i].line ?? undefined, articles[i].built, today) ?? null), days: fullDays(all, perDay).map(({ on }) => on).sort(), weeks: fullWeeks(all, perWeek).map(({ on }) => on).sort() };
};
const cases = JSON.parse(readFileSync(0, "utf8"));
process.stdout.write(JSON.stringify(cases.map((one) => (one.today ? paced(one) : { out: listArticles(one.root).map((a) => isOut(a, one.now)), last: last(one.root, one.now) }))));
