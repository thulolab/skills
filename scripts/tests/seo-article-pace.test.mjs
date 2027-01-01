import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { textDigest } from "../../skills/growth/thulolab-website/assets/kit/site/lib/text-digest.ts";
import { add, against, commit, groups, ok, put, read, refused, run, site, write } from "./page-groups-site.mjs";

const LEDGER = "seo/released-pages.txt", today = new Date().toISOString().slice(0, 10);
const ahead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const article = (made, slug, published, more = "") => { put(made, "content/" + slug + ".md", "---\ntitle: " + slug + "\npath: /" + slug + "/\npublished: " + published + "\n" + more + "---\nText about " + slug + ".\n"); add(made, ["/" + slug + "/"]); };
const several = (made, from, to, published) => { for (let i = from; i < to; i++) article(made, "a" + i, published(i)); };
const pace = (made) => run(made, "scripts/check-content.ts", "--source-only", "--rule", "md.pace", "--rule", "md.pace-week");
const started = (more = {}) => { const made = site({ published: "/\n" }); put(made, "site.config.json", JSON.stringify({ ...JSON.parse(read(made, "site.config.json")), ...more })); ok(groups(made, "migrate")); return made; };
const typed = (i) => "2026-" + String(1 + Math.floor(i / 2)).padStart(2, "0") + "-" + (i % 2 ? "20" : "05");

test("a batch with typed past dates counts on the day it really goes live", () => {
  const made = started();
  several(made, 0, 20, typed);
  refused(pace(made), new RegExp("20 pages are published on " + today + ", the limit is 8"));
  assert.match(pace(made).text, /20 articles are published in the week of .*really goes live/);
  const before = read(made, LEDGER);
  refused(write(made), new RegExp("20 pages would go live on " + today + ", the limit is 8[\\s\\S]*schedule\\.ts"));
  assert.equal(read(made, LEDGER), before);
});

test("two new articles are recorded with today, and the third in that week waits", () => {
  const made = started();
  several(made, 0, 2, typed);
  ok(pace(made), /0 errors/);
  ok(write(made));
  assert.match(read(made, LEDGER), new RegExp("^articles\t/a0/\t" + today + "$", "m"));
  article(made, "a2", "2026-03-05");
  refused(pace(made), /3 articles are published in the week/);
  refused(write(made), /\/a2\/: 3 articles would go live in the week/);
});

test("a batch that was reviewed in one afternoon is held to the same limits", () => {
  const made = started();
  put(made, "site.config.json", JSON.stringify({ ...JSON.parse(read(made, "site.config.json")), release: { reviews: "editorial/reviews.json", reviewedFrom: "2026-01-01" } }));
  put(made, "editorial/reviews.json", "{}");
  several(made, 0, 9, typed);
  ok(pace(made), /0 errors/);
  put(made, "editorial/reviews.json", JSON.stringify(Object.fromEntries(Array.from({ length: 9 }, (_, i) => ["content/a" + i + ".md", { text: textDigest(read(made, "content/a" + i + ".md")) }]))));
  refused(pace(made), /9 pages are published on/);
});

test("a plan recorded ahead counts on its own days, and only a day that has not come may move", () => {
  const made = started(), days = [ahead(10), ahead(20)];
  several(made, 0, 2, (i) => days[i]);
  ok(write(made));
  assert.match(read(made, LEDGER), new RegExp("/a1/\t" + days[1]));
  commit(made);
  article(made, "a1", ahead(30));
  ok(write(made));
  assert.match(read(made, LEDGER), new RegExp("/a1/\t" + ahead(30)));
  ok(groups(made, "check"));
  ok(against(made));
  article(made, "a1", "queue");
  ok(write(made));
  assert.doesNotMatch(read(made, LEDGER), /\/a1\//);
});

test("a day that has come stays, in the file and against the last commit", () => {
  const made = started();
  article(made, "a0", "2026-02-02");
  ok(write(made));
  commit(made);
  const line = new RegExp("^articles\t/a0/\t" + today + "$", "m");
  article(made, "a0", "2026-01-01");
  ok(write(made));
  assert.match(read(made, LEDGER), line);
  put(made, LEDGER, read(made, LEDGER).replace(line, "articles\t/a0/\t2026-01-01"));
  refused(groups(made, "check"), new RegExp("lost articles /a0/ " + today));
  refused(against(made), /lost articles/);
});

test("the start of the record cannot be changed later", () => {
  const made = started();
  commit(made);
  const file = JSON.parse(read(made, "seo/page-groups.json"));
  put(made, "seo/page-groups.json", JSON.stringify({ ...file, started: { ...file.started, date: "2020-01-01" } }));
  refused(groups(made, "check"), /changed what it says about the start/);
});

test("moving in an older site keeps its typed days and names its pages", () => {
  const made = site({ published: "/\n" + Array.from({ length: 12 }, (_, i) => "/a" + i + "/\n").join("") });
  several(made, 0, 12, () => "2026-02-03");
  article(made, "unlisted", "2026-02-04");
  const out = groups(made, "migrate");
  ok(out, /12 taken as live on the day typed in each[\s\S]*2026-02-03 {2}\/a11\//);
  assert.match(out.text, /1 are out and in no list[\s\S]*\/unlisted\//);
  assert.match(read(made, LEDGER), /^articles\t\/a11\/\t2026-02-03$/m);
  ok(write(made));
  refused(pace(made), /12 articles are published in the week of 2026-02-02/);
});

test("the planner counts a page that went live today and refuses a day that has passed", () => {
  const made = started({ knownRoutes: ["/"] }), plan = (env = {}) => run(made, ...(env.SITE_TODAY ? ["--import", "data:text/javascript,process.env.SITE_TODAY=" + JSON.stringify(env.SITE_TODAY)] : []), "scripts/schedule.ts", "--from", ahead(1), "--dry-run");
  several(made, 0, 2, typed);
  article(made, "late", "queue");
  const day = plan().text.match(/(\S+) {2}\/late\//)?.[1], monday = new Date(Date.now() - ((new Date().getUTCDay() + 6) % 7) * 86_400_000 + 7 * 86_400_000).toISOString().slice(0, 10);
  assert.ok(day >= monday, day + " " + monday);
  for (const script of [["scripts/schedule.ts"], ["scripts/shift-release.ts", "--from", ahead(1), "--days", "1"]]) refused(run(made, "--import", 'data:text/javascript,process.env.SITE_TODAY="2020-01-01"', ...script), /2020-01-01, and that day has passed/);
  assert.match(read(made, "content/late.md"), /published: queue/);
  assert.ok(!existsSync(join(made, "seo/schedules")));
});
