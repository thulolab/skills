import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readChecklist } from "../../scripts/lib/seo/checklist.ts";
import { ROOT } from "./content-helpers.mjs";
import { checkContent, RULE_IDS } from "../../scripts/check-content.ts";
import { checklistItems, coverageProblems } from "../../scripts/lib/content-coverage.ts";
import * as state from "../../scripts/lib/content-state.ts";

const F = [["md.depth", "content/a.md", "a: thin"], ["md.depth", "content/a.md", "a: thin again"], ["md.faq", "content/b.md", "b: faq"]];

test("judge: nothing recorded means every finding is an error", () => {
  const { errors, stale, tolerated } = state.judge(F, {}, new Set(["md.depth", "md.faq"]));
  assert.equal(errors.length, 3);
  assert.deepEqual(stale, []);
  assert.equal(tolerated, 0);
});

test("judge: recorded counts are tolerated", () => {
  const baseline = { "md.depth": { "content/a.md": 2 }, "md.faq": { "content/b.md": 1 } };
  assert.deepEqual(state.judge(F, baseline, new Set(Object.keys(baseline))), { errors: [], stale: [], tolerated: 3 });
});

test("judge: a new violation on a recorded page fails", () => {
  const { errors } = state.judge(F.slice(0, 2), { "md.depth": { "content/a.md": 1 } }, new Set(["md.depth"]));
  assert.equal(errors.length, 2);
  assert.ok(errors[0][2].includes("the baseline allows 1"));
});

test("judge: a fixed violation makes the entry stale", () => {
  const { stale } = state.judge(F.slice(0, 1), { "md.depth": { "content/a.md": 2 } }, new Set(["md.depth"]));
  assert.equal(stale.length, 1);
  assert.ok(stale[0][2].includes("Lower it with --prune-baseline"));
});

test("judge: rules that did not run are not stale", () => {
  assert.deepEqual(state.judge([], { "md.depth": { "content/a.md": 2 } }, new Set()).stale, []);
});

test("judge: scope limits the judgement to changed files", () => {
  const { errors } = state.judge(F, {}, new Set(["md.depth", "md.faq"]), new Set(["content/b.md"]));
  assert.deepEqual(errors.map((e) => e[1]), ["content/b.md"]);
});

test("files: write, prune and growth", () => {
  const tmp = mkdtempSync(join(tmpdir(), "kit-baseline-"));
  const path = join(tmp, "baseline.json");
  assert.equal(state.writeBaseline(path, F), 3);
  const baseline = JSON.parse(readFileSync(path, "utf8"));
  assert.deepEqual(baseline, { "md.depth": { "content/a.md": 2 }, "md.faq": { "content/b.md": 1 } });
  assert.equal(state.pruneBaseline(path, baseline, F.slice(0, 1)), 2);
  assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), { "md.depth": { "content/a.md": 1 } });
});

test("files: growth against a ref", () => {
  const repo = mkdtempSync(join(tmpdir(), "kit-growth-"));
  const run = (...args) => execFileSync(args[0], args.slice(1), { cwd: repo, stdio: "pipe" });
  run("git", "init", "-q");
  mkdirSync(join(repo, "website", "seo"), { recursive: true });
  writeFileSync(join(repo, "website", "seo", "baseline.json"), '{"md.depth": {"content/a.md": 1}}');
  run("git", "add", ".");
  run("git", "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "base");
  const grown = state.baselineGrowth(repo, "HEAD", { "md.depth": { "content/a.md": 2, "content/c.md": 1 } });
  assert.equal(grown.length, 2);
  assert.deepEqual(state.baselineGrowth(repo, "HEAD", { "md.depth": { "content/a.md": 1 } }), []);
});

test("manual: unrecorded tasks warn in grace and fail after", () => {
  const soft = state.manualFindings({ _graceUntil: "2027-01-15" }, "2026-12-21");
  assert.ok(soft.length && soft.every(([s]) => s === "warn"));
  const hard = state.manualFindings({ _graceUntil: "2026-12-01" }, "2026-12-21");
  assert.ok(hard.every(([s]) => s === "error"));
});

test("manual: dated entries", () => {
  const every = Object.fromEntries(Object.keys(state.MANUAL_GROUPS).map((g) => [g, { checked: "2026-12-20", by: "Sailesh", note: "x" }]));
  assert.deepEqual(state.manualFindings(every, "2026-12-21"), []);
  every["keyword-research"]["checked"] = "2026-01-01";
  assert.ok(state.manualFindings(every, "2026-12-21").some(([, m]) => m.includes("repeats every 35 days")));
  every["keyword-research"] = { checked: "2026-12-20" };
  assert.ok(state.manualFindings(every, "2026-12-21").some(([, m]) => m.includes('no "by"')));
  every["keyword-research"] = { checked: "2027-05-01", by: "x" };
  assert.ok(state.manualFindings(every, "2026-12-21").some(([, m]) => m.includes("in the future")));
});

test("manual: unknown group", () => {
  assert.ok(state.manualFindings({ "made-up": {} }, "2026-12-21").some(([, m]) => m.includes("not a manual group")));
});

test("coverage: the shipped checklist is fully mapped and the snapshot is current", () => {
  const text = readChecklist(join(ROOT, "seo", "checklist"));
  assert.deepEqual(coverageProblems(text, new Set(RULE_IDS)), []);
  const snapshot = readFileSync(join(ROOT, "seo", "checklist-ids.txt"), "utf8");
  const expected = Object.entries(checklistItems(text)).map(([id, item]) => id + "\t" + item).join("\n") + "\n";
  assert.equal(snapshot, expected);
});

test("coverage: an unmapped item is reported", () => {
  const text = readChecklist(join(ROOT, "seo", "checklist")) + "\n* A new item.\n";
  assert.ok(coverageProblems(text, new Set(RULE_IDS)).some((p) => p.includes("has no mapping")));
});

test("shipped: the source rules pass against the baseline", () => {
  const original = console.log;
  console.log = () => {};
  let code = 1;
  try { code = checkContent(["--source-only", "--skip-manual"]); } finally { console.log = original; }
  assert.equal(code, 0);
});

test("shipped: the pull request pages are not in the baseline", () => {
  const baseline = JSON.parse(readFileSync(join(ROOT, "seo", "content-baseline.json"), "utf8"));
  const recorded = new Set();
  for (const places of Object.values(baseline)) for (const place of Object.keys(places)) recorded.add(place);
  for (const slug of ["is-a-prayer-pause-legalistic", "how-to-pray-before-you-scroll"]) {
    assert.deepEqual([...recorded].filter((p) => p.includes(slug)), [], slug);
  }
});
