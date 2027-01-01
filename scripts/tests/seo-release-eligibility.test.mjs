import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { firstDifference, inCode, paceCases, paceInCode, paceSource, proved, provedPace, sitesIn, source } from "../../verification/seo/correspondence/release.mjs";

const root = join(import.meta.dirname, "../..");
const kernel = [join(root, "skills/growth/thulolab-seo/scripts/assurance/kernel/runtime"), join(root, "skills/growth/thulolab-seo/scripts/assurance/kernel/release")];

const faults = {
  "a page goes out a day early": ["published <= now", "published <= now || published === \"2027-01-03\""],
  "a page waits one day too long": ["published <= now", "published < now"],
  "no review is needed": ["article.reviewed && isReleased", "isReleased"],
  "the review day itself is free": ["published < reviewedFrom", "published <= reviewedFrom"],
  "a review of an older text counts": ["readText === text", "readText !== null"],
  "an impossible date goes out": ["isDay(published) && published <= now", "published <= now"],
  "an impossible date reads as nothing waiting": ["if (undated)", "if (false)"],
  "a queued article hides the last day": ['isDay(a.published) && a.published > now', 'a.published > now'],
  "the first day is taken for the last": [".sort().at(-1) ?? null", ".sort()[0] ?? null"],
  "a draft counts as waiting": ['listArticles(root).filter((a) => a.meta.draft !== "yes")', "listArticles(root)"],
  "an unreviewed article counts as waiting": ["a.published > now && a.reviewed", "a.published > now"],
};

const dir = mkdtempSync(join(tmpdir(), "seo-release-"));
after(() => rmSync(dir, { recursive: true }));
const gates = sitesIn(dir), right = proved(gates, kernel);

test("the kit and the proved rule agree on every site of up to two articles", () => {
  assert.ok(right.length > 4000, String(right.length));
  assert.deepEqual(new Set(right.map(({ last }) => last)), new Set([null, "unreadable", "2027-01-02", "2027-01-03", "2027-01-05", "2027-01-06"]));
  const code = inCode(gates), at = firstDifference(right, code);
  assert.equal(at, -1, at === -1 ? "" : JSON.stringify({ site: gates.flatMap(({ cases }) => cases)[at], proved: right[at], kit: code[at] }));
});

const text = readFileSync(source, "utf8");
for (const [name, [find, replace]] of Object.entries(faults)) {
  test("planted fault: " + name, () => {
    assert.equal(text.split(find).length, 2, "the planted fault must fit exactly one place");
    assert.notEqual(firstDifference(right, inCode(gates, text.replace(find, () => replace))), -1, "no case tells the fault from the proved rule");
  });
}

const days = paceCases(), rightDays = provedPace(days, kernel), paceText = readFileSync(paceSource, "utf8");
test("the kit and the proved rule agree on the live day, the recorded line and the full days and weeks", () => {
  assert.ok(rightDays.some((one) => one.days.length) && rightDays.some((one) => one.weeks.length));
  assert.deepEqual(new Set(rightDays.flatMap(({ lines }) => lines)), new Set([null, "2027-01-01", "2027-01-04", "2027-01-05", "2027-01-11"]));
  const code = paceInCode(days), at = firstDifference(rightDays, code);
  assert.equal(at, -1, at === -1 ? "" : JSON.stringify({ site: days[at], proved: rightDays[at], kit: code[at] }));
});

const paceFaults = {
  "a typed past date counts": ["isOut(a, today)) return today", "isOut(a, today)) return a.published"],
  "a recorded day is written again": ["export function nextLine(a: Listed | undefined, line: string | undefined, built: boolean, today: string): string | undefined {\n  if (line !== undefined && line <= today)", "export function nextLine(a: Listed | undefined, line: string | undefined, built: boolean, today: string): string | undefined {\n  if (line !== undefined && line < today)"],
  "the typed day is recorded": ["a.published > today ? a.published : today", "a.published"],
  "a plan that was taken back stays": ["!a || !goes(a) || ", "!a || "],
  "a page that was not built is recorded": ["(line === undefined && !built)", "false"],
  "one page too many": ["size(own) > limit", "size(own) > limit + 1"],
  "translations count twice": ["new Set(own.map((one) => one.group)).size", "own.length"],
  "a draft counts": ['if (kept && a.meta.draft !== "yes" && isOut', "if (kept && isOut"],
};
for (const [name, [find, replace]] of Object.entries(paceFaults)) {
  test("planted fault in the count: " + name, () => {
    assert.equal(paceText.split(find).length, 2, "the planted fault must fit exactly one place");
    assert.notEqual(firstDifference(rightDays, paceInCode(days, paceText.replace(find, () => replace))), -1, "no case tells the fault from the proved rule");
  });
}
