import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { loadConfig } from "./scorecard/config.mjs";
import { latestRun, loadRun, stateOf as stateFor } from "./scorecard/store.mjs";
import { UsageError } from "./scorecard/util.mjs";

const HARMLESS = ["row-cap"];
const NAMED = [[/^Discovered/, "discovered"], [/^Crawled/, "crawled"], [/unknown to Google/i, "unknown-to-google"], [/duplicate|canonical/i, "duplicate"], [/redirect|404|5xx|error/i, "broken"]];
const sourceOf = (run, name) => run.sources.find((source) => source.source === name && source.rows);

export function stateOf({ verdict, coverage, robots, indexing, fetch }) {
  if (verdict === "PASS") return "indexed";
  if (!verdict || verdict === "VERDICT_UNSPECIFIED") return "not-read";
  if (robots === "DISALLOWED" || /^BLOCKED/.test(indexing ?? "")) return "blocked";
  if (fetch && !["SUCCESSFUL", "PAGE_FETCH_STATE_UNSPECIFIED"].includes(fetch)) return "broken";
  return NAMED.find(([pattern]) => pattern.test(coverage ?? ""))?.[1] ?? "other";
}

const pagesOf = (run) => {
  const index = sourceOf(run, "index");
  return index ? { method: "URL Inspection", readings: index.rows.map((row) => ({ url: row.url, state: stateOf(row), published: null })) } : null;
};

export const trafficOf = (run, period) => {
  const search = sourceOf(run, "search");
  const totals = search?.rows.totals?.[period], window = search?.rows.windows?.[period];
  if (!window || totals?.clicks == null || totals.impressions == null) return null;
  const { property, type, country, device } = search.rows.request ?? {};
  const complete = search.reasons.every(({ code }) => HARMLESS.includes(code)) && !search.rows.days?.[period]?.missing?.length;
  return { scope: { source: property ?? search.method, type: type ?? "web", country: country || "all", device: device || "all" }, complete, start: window.start, end: window.end, clicks: totals.clicks, impressions: totals.impressions };
};

const main = () => {
  const { values } = parseArgs({ options: Object.fromEntries(["site", "config", "from", "to", "out"].map((name) => [name, { type: "string" }])) });
  if (!values.site || !values.from || !values.out) throw new UsageError("usage: index-snapshot.mjs --site <folder> --from <older run> [--to <newer run>] --out <new folder> [--config <file>]");
  const { config } = loadConfig(values.site, values.config), state = stateFor(config);
  const older = loadRun(state, values.from), newer = values.to ? loadRun(state, values.to) : latestRun(state);
  const site = new URL(config.origins[0]).hostname.replace(/^www\./, "");
  const reading = (run, period) => ({ site, date: (sourceOf(run, "index")?.observedAt ?? run.clock).slice(0, 10), index: null, pages: pagesOf(run), traffic: trafficOf(newer, period) });
  const files = { "baseline.json": reading(older, "previous"), "current.json": reading(newer, "current"), "changes.json": { removed: [], events: [], recovery: null } };
  const taken = Object.keys(files).filter((name) => existsSync(join(values.out, name)));
  if (taken.length) throw new UsageError(`${values.out} already holds ${taken.join(", ")}. A saved reading is never written again, so name a new folder`);
  mkdirSync(values.out, { recursive: true });
  for (const [name, value] of Object.entries(files)) writeFileSync(join(values.out, name), JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
  console.log(`${values.out}: readings of ${files["baseline.json"].date} and ${files["current.json"].date}. Still to type: index in both files, publication dates, removed pages and events.`);
};

if (process.argv[1]?.endsWith("index-snapshot.mjs")) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
