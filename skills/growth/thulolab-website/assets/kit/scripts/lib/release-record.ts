import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { groupOf, isOut, lastWaiting, listArticles, today } from "../../site/lib/release.ts";
import { CONFIG, HOST } from "../../site/lib/site-config.ts";
import { fullDays, fullWeeks, pacedOf } from "./release-pace.ts";
import { dayIn, recordedDays } from "./seo/article-days.ts";
import { pageKey } from "./seo/page-groups-record.ts";
import { seoScript } from "./seo-skill.mjs";

export const RELEASE = "seo/release";

const json = (value: unknown): string => JSON.stringify(value, null, 1) + "\n";
const asOf = (): string => [today(), new Date().toLocaleDateString("sv-SE")].sort()[0];

export function releaseFiles(root: string, day = asOf()): Record<string, string> {
  const days = recordedDays(root), listed = listArticles(root), real = listed.filter((a) => a.meta.draft !== "yes");
  const { perDay, perWeek } = CONFIG.editorial, reviewedFrom = CONFIG.release.reviews ? CONFIG.release.reviewedFrom : null;
  const paced = listed.map((a) => pacedOf(a, dayIn(days, a, day)));
  return {
    "articles.json": json({
      reviewed_from: reviewedFrom, recorded: days !== null, per_day: perDay, per_week: perWeek,
      articles: listed.map((a) => ({
        file: relative(root, a.file), path: a.path, group: groupOf(a), published: a.published, draft: a.meta.draft === "yes",
        text: a.text, review: a.readText, recorded: days?.get(pageKey(a.path)) ?? null,
      })),
    }),
    "release-days.json": json({
      day, reviewed_from: reviewedFrom,
      out: real.filter((a) => isOut(a, day)).map((a) => a.path), held: real.filter((a) => !isOut(a, day)).map((a) => a.path),
      last: lastWaiting(root, day),
      over: { days: fullDays(paced, perDay).map(({ on }) => on).sort(), weeks: fullWeeks(paced, perWeek).map(({ on }) => on).sort() },
    }),
  };
}

export function certifyRelease(root: string): number {
  const day = asOf(), texts = releaseFiles(root, day), certify = seoScript("certify.mjs"), dir = join(root, RELEASE);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(texts)) writeFileSync(join(dir, name), text);
  const answer = spawnSync(process.execPath, [certify, "issue", "--kind", "release", "--bundle", dir, "--site", HOST, "--run", day, "--as-of", day], { encoding: "utf8" });
  process.stderr.write(answer.error?.message ?? answer.stdout + answer.stderr);
  return answer.status ?? 1;
}
