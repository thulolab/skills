import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const check = (url, count = 28, position = "20") => {
  const dir = mkdtempSync(join(tmpdir(), "gsc-"));
  const pages = join(dir, "Pages.csv"), dates = join(dir, "Dates.csv");
  try {
    writeFileSync(dates, "Date\n" + Array.from({length: count}, (_, i) => "2024-01-" + String(i + 1).padStart(2, "0")).join("\n"));
    writeFileSync(pages, 'Top pages,Clicks,Impressions,Position\nhttps://site.example/a,1,"1,000",6\nhttps://site.example/b,0,50,' + position + '\nhttps://site.example/c,0,49,8\n');
    return spawnSync("python3", [join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/opportunities.py"), pages, dates, ...(url ? ["--check-title", "https://site.example/" + url] : [])], { encoding: "utf8" });
  } finally {
    unlinkSync(pages);
    unlinkSync(dates);
    rmdirSync(dir);
  }
};

test("prioritize existing opportunities and protect titles with clicks", () => {
  const report = check();
  assert.equal(report.status, 0, report.stderr);
  assert.deepEqual(JSON.parse(report.stdout).pages.map(p => p.action), ["review-title", "improve-existing", "low-data"]);
  assert.equal(check("b").status, 0);
  for (const slug of ["a", "c", "missing"]) assert.equal(check(slug).status, 1);
  assert.equal(check("b", 28, "20.1").status, 1);
});

test("incomplete Search Console windows and invalid metrics cannot authorize a test", () => {
  assert.equal(check("b", 27).status, 2);
  assert.equal(check("b", 28, "NaN").status, 2);
});
