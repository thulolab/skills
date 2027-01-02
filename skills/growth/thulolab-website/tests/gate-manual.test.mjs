import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { gate, inside, makeSite, put } from "./gate-fixture.mjs";

const on = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const TASKS = "seo/attestations.json";
const { site, repo } = makeSite([{ url: "/" }]);
const groups = Object.keys(JSON.parse(readFileSync(join(site, TASKS), "utf8")));
const all = (entry, more = {}) => ({ ...Object.fromEntries(groups.map((group) => [group, entry])), ...more });
const done = { checked: on(-1), by: "Ana", note: "read every page of the report" };
const tasks = (record) => {
  put(site, TASKS, JSON.stringify(record));
  const { json, stdout } = gate(site);
  const own = (list) => list.filter((f) => f.rule.startsWith("manual."));
  return { errors: own(json.failing).map((f) => f.message), warns: own(json.warns).map((f) => f.message), stdout, units: json.evidence.units.filter((u) => u.exclusion === "manual") };
};
const adopt = (day) => {
  put(site, "seo/baseline.json", "{}");
  assert.equal(gate(site, "--write-baseline", "--by", "Ana").status, 0);
  const book = JSON.parse(readFileSync(join(site, "seo/baseline.json"), "utf8"));
  book._adopted[0].on = day;
  put(site, "seo/baseline.json", JSON.stringify(book));
};

test("a grace period without an adopted baseline lets no task wait", () => {
  const { errors, warns } = tasks({ _graceUntil: on(10) });
  assert.equal(warns.length, 0);
  assert.equal(errors.length, groups.length + 1);
  assert.match(errors.join("\n"), /nobody adopted one\. Run node scripts\/check-seo\.ts --write-baseline/);
});

test("a grace period ends 35 days after the baseline was adopted, whatever the file says", () => {
  adopt(on(-5));
  const inside = tasks({ _graceUntil: on(30) });
  assert.deepEqual([inside.errors.length, inside.warns.length], [0, groups.length]);
  for (const until of [on(31), "2099-12-31"]) {
    const { errors, warns } = tasks({ _graceUntil: until });
    assert.equal(warns.length, 0, until);
    assert.ok(errors.some((text) => text.includes("more than 35 days after the baseline was adopted on " + on(-5)) && text.includes("The last day it can name is " + on(30))), errors.join("\n"));
  }
  adopt(on(-40));
  assert.equal(tasks({ _graceUntil: on(-5) }).errors.length, groups.length);
  for (const until of ["2026-02-30", 7, "soon"]) assert.ok(tasks({ _graceUntil: until }).errors.some((text) => text.includes("is not a real YYYY-MM-DD day")), String(until));
});

test("a task done on a day that does not exist is refused", () => {
  const { errors } = tasks(all({ ...done, checked: new Date().getFullYear() - 1 + "-11-31" }));
  assert.equal(errors.length, groups.length);
  assert.match(errors[0], /-11-31" is not a real YYYY-MM-DD day/);
});

test("a task says who did it and what was done, and each missing part is named", () => {
  assert.deepEqual(tasks(all(done)).errors, []);
  const { errors } = tasks(all(done, { backlinks: { checked: on(-1) }, "live-crawl": { ...done, note: " " }, "search-console": null }));
  assert.equal(errors.length, 4);
  assert.match(errors.join("\n"), /backlinks: has a date but no "by"/);
  assert.match(errors.join("\n"), /backlinks: has a date but no "note"/);
  assert.match(errors.join("\n"), /live-crawl: has a date but no "note"/);
  assert.match(errors.join("\n"), /search-console was never recorded/);
});

test("a file that a note names has to be there, and an address is no file", () => {
  const noted = (note) => tasks(all(done, { "live-crawl": { ...done, note } })).errors;
  assert.match(noted("crawl in marketing/metrics/crawl.json, exit 0").join(), /live-crawl: its note names marketing\/metrics\/crawl\.json/);
  put(site, "marketing/metrics/crawl.json", "{}");
  put(repo, "marketing/report.md", "x");
  for (const note of ["crawl in marketing/metrics/crawl.json, exit 0", "see `marketing/report.md#crawl`.", "sent https://example.test/sitemap.xml and example.test/data.json, read robots.txt and /rss.xml"]) assert.deepEqual(noted(note), [], note);
  assert.deepEqual(noted("crawl in marketing/metrics/crawl.json"), []);
  rmSync(join(repo, "marketing/report.md"));
  assert.match(noted("see `marketing/report.md#crawl`.").join(), /marketing\/report\.md/);
});

test("the editorial check reads the same file the same way", () => {
  put(site, "content/a.md", "---\ntitle: T\npath: /a/\npublished: 2026-01-01\n---\n\nText.\n");
  const found = (record) => {
    const gateSays = tasks(record).errors;
    const told = inside(site, 'import { checkContent } from "./scripts/check-content.ts"; const out = []; console.log = (line) => out.push(line); checkContent(["--manual", "--no-baseline"]); process.stdout.write(JSON.stringify(out.filter((l) => l.startsWith("error: [manual] ")).map((l) => l.slice(16))));');
    assert.deepEqual(told.sort(), gateSays.sort());
    return told.length;
  };
  assert.equal(found(all(done)), 0);
  assert.equal(found(all({ ...done, checked: "2026-11-31", note: "" })), groups.length);
});
