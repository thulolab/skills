import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { firstDifference, inCode, proved, sitesIn, source } from "../../verification/seo/correspondence/release.mjs";

const root = join(import.meta.dirname, "../..");
const kernel = [join(root, "skills/growth/thulolab-seo/scripts/assurance/kernel/runtime"), join(root, "verification/seo/correspondence/release")];

const faults = {
  "a page goes out a day early": ["published <= now", "published <= now || published === \"2027-01-03\""],
  "a page waits one day too long": ["published <= now", "published < now"],
  "no review is needed": ["article.reviewed && isReleased", "isReleased"],
  "the review day itself is free": ["published < reviewedFrom", "published <= reviewedFrom"],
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
