import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = (csv, day = "2026-12-26") => {
  const dir = mkdtempSync(join(tmpdir(), "season-"));
  const file = join(dir, "trends.csv");
  try {
    writeFileSync(file, csv);
    return spawnSync("python3", [join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/next-month.py"), file, "--as-of", day], { encoding: "utf8" });
  } finally {
    unlinkSync(file);
    rmdirSync(dir);
  }
};

test("January uses prior Decembers, ignoring a one-off spike, current and future data", () => {
  const csv = 'Category: All categories\n\nMonth,Spike,"Routine, US",Sparse\n2023-12,20,20,0\n2024-01,20,30,80\n2024-12,20,20,<1\n2025-01,100,25,80\n2025-12,20,20,20\n2026-01,20,19,80\n';
  const result = run(csv);
  assert.equal(result.status, 0, result.stderr);
  const { target, results } = JSON.parse(result.stdout);
  assert.equal(target, "2027-01");
  assert.deepEqual(results.map(r => [r.series, r.status, r.hits]), [["Routine, US", "candidate", 2], ["Spike", "hold", 1], ["Sparse", "insufficient", 1]]);
  assert.equal(run(csv + "2026-12,100,1,20\n2027-01,1,99,20\n").stdout, result.stdout);
});

test("weekly results need at least four usable observations per month", () => {
  const sundays = Array.from({ length: 130 }, (_, week) => new Date(Date.UTC(2023, 4, 7 + 7 * week)).toISOString().slice(0, 10));
  const csv = ["Week,Example", ...sundays.map(day => day + (day.slice(5, 7) === "05" ? ",20" : ",35"))].join("\n");
  const check = input => JSON.parse(run(input, "2026-05-08").stdout).results[0].status;
  assert.equal(check(csv), "candidate");
  assert.equal(check(csv.replace("2024-05-12,20", "2024-05-12,0")), "insufficient");
});

test("zero is no reading, so a year built on it is named as missing and never counts as a rise", () => {
  const csv = "Month,Snow\n" + [2023, 2024, 2025, 2026].flatMap((year) => [year + "-01,0", year + "-02,90"]).join("\n");
  const [row] = JSON.parse(run(csv, "2027-01-10").stdout).results;
  assert.deepEqual([row.status, row.hits, row.history, row.missing_years], ["insufficient", 0, [], [2024, 2025, 2026]]);
  assert.equal(JSON.parse(run(csv.replaceAll(",0", ",30"), "2027-01-10").stdout).results[0].status, "candidate");
});

test("four days in a row are not four weeks", () => {
  const csv = ["Week,Example", ...[2023, 2024, 2025].flatMap((year) => ["05", "06"].flatMap((month) => ["01", "02", "03", "04"].map((day) => year + "-" + month + "-" + day + (month === "05" ? ",20" : ",35"))))].join("\n");
  const result = run(csv, "2026-05-08");
  assert.equal(result.status, 2, result.stdout);
  assert.match(result.stderr, /seven days apart/);
});

test("bad exports and invalid comparison scales fail visibly", () => {
  for (const csv of ["Day,a\n", "Month,a\n2024-01,120", "Month,a\n2024-01,20\n2024-01,30", "Month,a\n2024-01,1_0", "Month,a\n2099-01,many"]) assert.equal(run(csv).status, 2);
});
