import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { dayText } from "../../site/lib/calendar.ts";
import { HOST } from "../../site/lib/site-config.ts";
import type { Accept, Planned } from "./release-dates.ts";
import { seoScript } from "./seo-skill.mjs";

export const PLANS = "seo/schedules";

const json = (value: unknown): string => JSON.stringify(value, null, 1) + "\n";

function localToday(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

function newFolder(root: string, day: string): string {
  mkdirSync(join(root, PLANS), { recursive: true });
  for (let n = 1; ; n++) {
    try {
      mkdirSync(join(root, PLANS, day + "-" + n));
      return day + "-" + n;
    } catch (error) {
      if ((error as { code?: string }).code !== "EEXIST") throw error;
    }
  }
}

export function planFiles({ request, move, entries }: Planned): Record<string, string> {
  return {
    "articles.json": json({
      articles: request.articles.map(({ file, path, others, slot }) => ({ file, path, alternates: others, published: slot === null ? "" : slot === "queue" ? slot : dayText(slot) })),
      routes: request.routes, per_day: request.perDay, per_week: request.perWeek,
    }),
    "release-plan.json": json({
      action: move.action, from: dayText(move.from), days: move.action === "shift" ? move.days : null,
      dates: entries.map(({ file, path, day }) => ({ file, path, published: dayText(day) })),
    }),
  };
}

export const certified = (root: string): Accept => (planned) => {
  const certify = seoScript("certify.mjs");
  const asOf = [dayText(planned.request.today), localToday()].sort()[0];
  const run = newFolder(root, asOf), dir = join(root, PLANS, run);
  const discard = () => rmSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(planFiles(planned))) writeFileSync(join(dir, name), text);
  const answer = spawnSync(process.execPath, [certify, "issue", "--kind", "schedule", "--bundle", dir, "--site", HOST, "--run", run, "--as-of", asOf], { encoding: "utf8" });
  if (answer.status !== 0) {
    discard();
    throw new Error("The plan has no certificate, so no date was written.\n" + (answer.error?.message ?? answer.stderr).trim());
  }
  console.log("The plan is certified: " + join(PLANS, run));
  return discard;
};
