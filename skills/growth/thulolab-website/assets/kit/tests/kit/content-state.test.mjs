import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readChecklist } from "../../scripts/lib/seo/checklist.ts";
import { ROOT } from "./content-helpers.mjs";
import { checkContent, RULE_IDS } from "../../scripts/check-content.ts";
import { checklistItems, coverageProblems } from "../../scripts/lib/content-coverage.ts";
import { prune } from "../../scripts/lib/baseline.ts";
import * as state from "../../scripts/lib/content-state.ts";
import { manualTasks } from "../../scripts/lib/manual-tasks.ts";
import { MANUAL_GROUPS } from "../../scripts/lib/seo/coverage.ts";

const plain = (value) => JSON.parse(JSON.stringify(value));
const F = [["md.depth", "content/a.md", "a: thin"], ["md.depth", "content/a.md", "a: thin again"], ["md.faq", "content/b.md", "b: faq"]];

test("judge: nothing recorded means every finding is an error", () => {
  const { errors, stale, tolerated } = state.judge(F, {}, new Set(["md.depth", "md.faq"]));
  assert.equal(errors.length, 3);
  assert.deepEqual(stale, []);
  assert.equal(tolerated, 0);
});

test("judge: a count excuses nothing and the file is named with the command that fixes it", () => {
  const baseline = { "md.depth": { "content/a.md": 2, "content/c.md": 1 }, "md.faq": { "content/b.md": ["b: faq"] } };
  const { errors, stale, tolerated } = state.judge(F, baseline, new Set(Object.keys(baseline)));
  assert.deepEqual(errors, F.slice(0, 2));
  assert.equal(tolerated, 1);
  assert.equal(stale.length, 1);
  assert.match(stale[0][2], /^seo\/content-baseline\.json cannot be compared: it holds a count and no faults for md\.depth on content\/a\.md and 1 more.*check-content\.ts --write-baseline --by/);
});

test("judge: rules that did not run are not stale", () => {
  assert.deepEqual(state.judge([], { "md.depth": { "content/a.md": ["a: thin"] } }, new Set()).stale, []);
});

test("judge: scope limits the judgement to changed files", () => {
  const { errors } = state.judge(F, {}, new Set(["md.depth", "md.faq"]), new Set(["content/b.md"]));
  assert.deepEqual(errors.map((e) => e[1]), ["content/b.md"]);
});

test("judge: a recorded fault is tolerated and another one in its place is not", () => {
  const baseline = { "md.depth": { "content/a.md": ["a: thin", "a: gone"] } };
  const { errors, stale, tolerated } = state.judge(F.slice(0, 2), baseline, new Set(["md.depth"]));
  assert.deepEqual(errors, [F[1]]);
  assert.equal(tolerated, 1);
  assert.match(stale[0][2], /no longer fails "a: gone"/);
});

test("a gap recorded for an article still waiting for its date is neither stale nor pruned", () => {
  const baseline = { "jsonld.faq": { "/held/": ["m"], "/live/": ["m"] } };
  const held = new Set(["/held/"]);
  assert.deepEqual(state.judge([], baseline, new Set(["jsonld.faq"]), null, held).stale.map((s) => s[2].split(" ")[0]), ["/live/"]);
  const run = { complete: true, crashed: false, found: {}, held: [...held] };
  assert.deepEqual(plain(prune({ adopted: {}, open: [], places: baseline }, { "jsonld.faq": 1 }, run).places), { "jsonld.faq": { "/held/": ["m"] } });
});

const ground = { adopted: "2026-12-12", has: (file) => file === "marketing/metrics/crawl.csv" };
const tasks = (record, today = "2026-12-21") => manualTasks(record, today, ground);
const entry = { checked: "2026-12-20", by: "Ana", note: "read the report" };

test("manual: unrecorded tasks warn in grace and fail after", () => {
  const soft = tasks({ _graceUntil: "2027-01-15" });
  assert.ok(soft.length && soft.every((t) => t.severity === "warn"));
  assert.ok(tasks({ _graceUntil: "2026-12-20" }).every((t) => t.severity === "error"));
  assert.ok(tasks({ _graceUntil: "2027-01-17" }).every((t) => t.severity === "error"), "36 days after adoption");
});

test("manual: dated entries", () => {
  const every = Object.fromEntries(Object.keys(MANUAL_GROUPS).map((g) => [g, { ...entry }]));
  assert.deepEqual(tasks(every), []);
  const says = (one) => tasks({ ...every, "keyword-research": one }).map((t) => t.message).join("\n");
  assert.match(says({ ...entry, checked: "2026-01-01" }), /repeats every 35 days/);
  assert.match(says({ checked: "2026-12-20" }), /no "by"[^]*no "note"/);
  assert.match(says({ ...entry, checked: "2027-05-01" }), /in the future/);
  assert.equal(says({ ...entry, checked: "2026-12-22" }), "", "east of Greenwich the day starts before the UTC day does");
  assert.match(says({ ...entry, checked: "2026-12-23" }), /in the future/);
  assert.match(says({ ...entry, checked: "2026-11-31" }), /not a real YYYY-MM-DD day/);
  assert.equal(says({ ...entry, note: "marketing/metrics/crawl.csv" }), "");
  assert.match(says({ ...entry, note: "marketing/metrics/other.csv" }), /its note names marketing\/metrics\/other\.csv/);
});

test("manual: unknown group", () => {
  assert.ok(tasks({ "made-up": {} }).some((t) => t.message.includes("not a manual group")));
});

test("coverage: every shipped item is mapped", () => {
  const text = readChecklist(join(ROOT, "seo", "checklist"));
  assert.ok(Object.keys(checklistItems(text)).length > 600);
  assert.deepEqual(coverageProblems(text, new Set(RULE_IDS)).filter((p) => p.includes("mapping") || p.includes("does not exist")), []);
});

test("coverage: an unmapped item is reported", () => {
  const text = readChecklist(join(ROOT, "seo", "checklist")) + "\n* A new item.\n";
  assert.ok(coverageProblems(text, new Set(RULE_IDS)).some((p) => p.includes("has no mapping")));
});

