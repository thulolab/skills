import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const source = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts");
export const TITLE_MEASURE = "clicks and CTR on the same queries";

const run = (command, args) => spawnSync(command, args, { encoding: "utf8" });
const made = (answer) => {
  if (answer.status !== 0) throw new Error(answer.stderr);
  return answer.stdout;
};

export const addDays = (date, days) => new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);

export const certifier = (scripts = source) => (...args) => run(process.execPath, [join(scripts, "certify.mjs"), ...args]);

const CLOCK = (day) => `const Real = Date, at = Real.parse("${day}T12:00:00"); globalThis.Date = class extends Real { constructor(...given) { super(...(given.length ? given : [at])); } static now() { return at; } };`;
export const certifierOn = (day, scripts = source) => (...args) => run(process.execPath, ["--import", "data:text/javascript," + encodeURIComponent(CLOCK(day)), join(scripts, "certify.mjs"), ...args]);

export const writeOutlook = (dir, csv, asOf, scripts = source) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "multiTimeline.csv"), csv);
  writeFileSync(join(dir, "outlook.json"), made(run("python3", ["-I", join(scripts, "next-month.py"), join(dir, "multiTimeline.csv"), "--as-of", asOf])));
};

export const writeTitleTest = (dir, { url, clicks = 0, first = "2024-02-10", gap = 4, scripts = source, site = "site.example" }) => {
  const base = join(dir, "baseline"), certify = certifier(scripts);
  mkdirSync(base, { recursive: true });
  writeFileSync(join(base, "Pages.csv"), `Top pages,Clicks,Impressions,Position\n${url},${clicks},77,12\nhttps://${site}/other,9,800,6.5\n`);
  writeFileSync(join(base, "Dates.csv"), "Date\n" + Array.from({ length: 28 }, (_, index) => addDays(first, index)).join("\n") + "\n");
  writeFileSync(join(base, "opportunities.json"), made(run("python3", ["-I", join(scripts, "opportunities.py"), join(base, "Pages.csv"), join(base, "Dates.csv")])));
  const end = addDays(first, 27), start = addDays(end, gap);
  writeFileSync(join(dir, "experiment.json"), JSON.stringify({ action: "title", url, metric: TITLE_MEASURE, baseline: { start: first, end }, start, review: addDays(start, 28) }));
  return { start, review: addDays(start, 28), certifyList: () => certify("issue", "--kind", "opportunities", "--bundle", base, "--site", site, "--run", "baseline") };
};

export const change = (path, edit) => {
  const value = JSON.parse(readFileSync(path, "utf8"));
  writeFileSync(path, JSON.stringify(edit(value) ?? value));
};

export const inFolder = (work) => {
  const dir = mkdtempSync(join(tmpdir(), "seo-bundle-"));
  try {
    return work(dir);
  } finally {
    rmSync(dir, { recursive: true });
  }
};
