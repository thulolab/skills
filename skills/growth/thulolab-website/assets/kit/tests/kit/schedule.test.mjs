import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { folder } from "./with-config.mjs";
import { dayNumber, dayText } from "../../site/lib/calendar.ts";
import { judge, propose } from "../../scripts/lib/release-plan.ts";
import { schedule } from "../../scripts/schedule.ts";
import { MAX_PER_DAY } from "../../scripts/lib/content-editorial.ts";

const art = (slug, published, { path = "/" + slug + "/", others = [] } = {}) => ({ file: "content/" + slug + ".md", path, others, slot: published === "queue" || published === null ? published : dayNumber(published) });
const pair = [art("b-en", "queue", { path: "/b/", others: ["/es/b/"] }), art("es-b", "queue", { path: "/es/b/", others: ["/b/"] })];
const ask = (articles, perDay, perWeek, today = "2026-12-31") => ({ articles, routes: [], perDay, perWeek, today: dayNumber(today) });
const plan = (articles, from, perDay = 8, perWeek = Infinity) => {
  const request = ask(articles, perDay, perWeek), found = propose(request, dayNumber(from));
  if (found.entries) assert.equal(judge(request, { action: "schedule", from: dayNumber(from) }, found.entries), null);
  return found.entries ? found.entries.map(({ path, day }) => path + "@" + dayText(day)) : found.refusal.rule;
};
const post = (path, published, more = "") => "---\ntitle: T\npath: " + path + "\npublished: " + published + "\n" + more + "---\nBody\npublished: queue\n";
const accept = () => {};
const now = "2026-12-31";

test("the daily limit is the one the content check enforces", () => assert.equal(MAX_PER_DAY, 8));

test("10,000 queued articles go out at most N a day, oldest day first, with no gaps", () => {
  const out = propose(ask(Array.from({ length: 10000 }, (_, i) => art("a" + String(i).padStart(5, "0"), "queue")), 8, Infinity), dayNumber("2027-01-01")).entries;
  const perDay = Map.groupBy(out, ({ day }) => day);
  assert.equal(out.length, 10000);
  assert.ok([...perDay.values()].every((pages) => pages.length === 8));
  assert.equal(perDay.size, 1250);
  assert.equal(dayText(out[0].day), "2027-01-01");
  assert.equal(dayText(out.at(-1).day), "2030-06-03");
});

test("days already holding dated pages only take what is left", () => {
  const dated = Array.from({ length: 6 }, (_, i) => art("d" + i, "2027-01-01"));
  assert.deepEqual(plan([...dated, ...["q1", "q2", "q3", "q4"].map((s) => art(s, "queue"))], "2027-01-01"), ["/q1/@2027-01-01", "/q2/@2027-01-01", "/q3/@2027-01-02", "/q4/@2027-01-02"]);
});

test("a page and its queued alternate share a day, even when that means moving on", () => {
  const out = plan([...Array.from({ length: 7 }, (_, i) => art("a" + i, "queue")), ...pair], "2027-01-01");
  assert.deepEqual(out.slice(-2), ["/b/@2027-01-02", "/es/b/@2027-01-02"]);
});

test("no more than the weekly limit of articles goes out from Monday to Sunday, a translation riding along free", () => {
  const items = [art("a", "2027-01-05"), pair[0], art("c", "queue"), art("d", "queue"), art("e", "queue"), pair[1]];
  assert.deepEqual(plan(items, "2027-01-05", 8, 2), ["/b/@2027-01-05", "/c/@2027-01-11", "/d/@2027-01-11", "/e/@2027-01-18", "/es/b/@2027-01-05"]);
});

test("a translation of a waiting article joins it on its day, and is refused when that day is full", () => {
  const waiting = { ...pair[0], slot: dayNumber("2027-01-20") };
  assert.deepEqual(plan([art("a", "queue"), waiting, pair[1]], "2027-01-04"), ["/a/@2027-01-04", "/es/b/@2027-01-20"]);
  assert.equal(plan([waiting, pair[1]], "2027-01-04", 1), "NoRoom");
});

const refusals = {
  "a day limit of 0": [[art("a", "queue")], 0, 2, "LimitsPositive"],
  "a week limit of 0": [[art("a", "queue")], 8, 0, "LimitsPositive"],
  "a week limit below 0": [[art("a", "queue")], 8, -1, "LimitsPositive"],
  "a week limit of 1.5": [[art("a", "queue")], 8, 1.5, "LimitsPositive"],
  "a week limit in words": [[art("a", "queue")], 8, "two", "LimitsPositive"],
  "one address twice": [[art("a", "queue"), art("z", null, { path: "/a/" })], 8, 2, "PagesDistinct"],
  "a translation that does not name its article": [[pair[0], { ...pair[1], others: [] }], 1, 2, "AlternatesAgree"],
  "the same, read in the other order": [[{ ...pair[1], others: [] }, pair[0], art("c", "queue")], 8, 1, "AlternatesAgree"],
  "a translation nobody wrote": [[pair[0]], 8, 2, "AlternatesKnown"],
  "a group above the day limit": [pair, 1, 2, "GroupTooLarge"],
  "a future week that is already too full": [[...["x", "y", "z"].map((s) => art(s, "2027-02-02")), art("a", "queue")], 8, 2, "WeekLimit"],
  "a future day that is already too full": [[...["x", "y", "z"].map((s) => art(s, "2027-02-02")), art("a", "queue")], 2, 9, "DayLimit"],
};
for (const [name, [articles, perDay, perWeek, rule]] of Object.entries(refusals)) test("refused, not endless: " + name, () => assert.equal(plan(articles, "2027-01-04", perDay, perWeek), rule));

test("a queue that needs more than ten years is refused", () => {
  assert.equal(plan(Array.from({ length: 600 }, (_, i) => art("a" + i, "queue")), "2027-01-04", 1, 1), "NoRoom");
});

test("schedule writes published, updated and updated_text into the front matter of queued files only", () => {
  const root = folder({
    "content/old.md": post("/old/", "2026-12-11", "updated: 2026-12-11\nupdated_text: 11 December 2026\n"),
    "content/new.md": post("/new/", "queue"),
    "content/es-nuevo.md": post("/es/nuevo/", "queue", "lang: es\nupdated: queue\nupdated_text: queue\n"),
  });
  const read = (name) => readFileSync(join(root, "content", name), "utf8");
  const dates = [["/es/nuevo/", "2027-03-01"], ["/new/", "2027-03-01"]];
  assert.deepEqual(schedule(root, "2027-03-01", { dry: true, now, accept }), dates);
  assert.match(read("new.md"), /^published: queue\n---/m);
  assert.deepEqual(schedule(root, "2027-03-01", { now, accept }), dates);
  assert.match(read("new.md"), /published: 2027-03-01\nupdated: 2027-03-01\nupdated_text: 1 March 2027\n---\nBody\npublished: queue\n/);
  assert.match(read("es-nuevo.md"), /published: 2027-03-01\nlang: es\nupdated: 2027-03-01\nupdated_text: 1 de marzo de 2027\n/);
  assert.match(read("old.md"), /published: 2026-12-11/);
  assert.ok(!existsSync(join(root, "seo/dates-in-progress.json")));
});

test("a day that does not exist, a day that is not ahead and an article with an impossible date write nothing", () => {
  const root = folder({ "content/a.md": post("/a/", "queue"), "content/b.md": post("/b/", "2026-12-01") });
  const text = () => readFileSync(join(root, "content/a.md"), "utf8"), before = text();
  for (const from of ["2027-02-30", "2027-13-45", "tomorrow"]) assert.throws(() => schedule(root, from, { now, accept }), /not a date/);
  for (const from of ["2026-12-31", "2020-01-01"]) assert.throws(() => schedule(root, from, { now, accept }), /No date may be set before 2027-01-01/);
  writeFileSync(join(root, "content/b.md"), post("/b/", "2026-02-30"));
  assert.throws(() => schedule(root, "2027-01-04", { now, accept }), /content\/b\.md: published 2026-02-30 is not a real day/);
  assert.equal(text(), before);
});

test("nothing is written when the plan is not accepted, or when an article changed since", () => {
  const root = folder({ "content/a.md": post("/a/", "queue"), "content/b.md": post("/b/", "queue") });
  const text = () => readFileSync(join(root, "content/a.md"), "utf8"), before = text();
  assert.throws(() => schedule(root, "2027-01-04", { now, accept: () => { throw new Error("refused"); } }), /refused/);
  assert.throws(() => schedule(root, "2027-01-04", { now, accept: () => writeFileSync(join(root, "content/b.md"), post("/b/", "2027-01-04")) }), /changed after the dates were planned/);
  const kept = join(root, "plan");
  const accept = () => { writeFileSync(kept, ""); writeFileSync(join(root, "content/b.md"), post("/b/", "queue") + "more"); return () => rmSync(kept); };
  writeFileSync(join(root, "content/b.md"), post("/b/", "queue"));
  assert.throws(() => schedule(root, "2027-01-04", { now, accept }), /content\/b\.md changed while/);
  assert.ok(!existsSync(kept));
  assert.equal(text(), before);
});
