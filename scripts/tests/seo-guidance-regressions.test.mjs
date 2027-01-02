import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { IDS, pagesOf, registerFaults, returned, undated } from "./seo-guidance.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const load = (name) => JSON.parse(readFileSync(join(ROOT, "verification/seo/guidance", name), "utf8"));
const { claims, pending } = load("claims.json");
const sources = load("sources.json");
const TODAY = new Date().toISOString().slice(0, 10);
const PAGES = pagesOf(ROOT, ["skills/growth/thulolab-seo", "skills/growth/thulolab-article", "skills/growth/thulolab-website"]);
const DATED = PAGES.filter((p) => p.name.includes("/thulolab-seo/"));
const page = (text) => ({ name: "planted.md", text });

test("every claim has a decision, an honest class and a place that holds it", () => {
  assert.deepEqual(registerFaults({ claims, sources }, ROOT, TODAY), []);
});

test("no page brings back a claim that was refused", () => {
  assert.deepEqual(PAGES.flatMap((p) => returned(p, claims)), []);
});

test("every statement from outside carries the day it was read", () => {
  const late = DATED.flatMap((p) => undated(p, TODAY));
  const of = (name) => late.filter((l) => l.includes("/" + name + ":"));
  assert.deepEqual(late.filter((l) => !Object.keys(pending).some((name) => l.includes("/" + name + ":"))), []);
  for (const [name, allowed] of Object.entries(pending)) assert.equal(of(name).length, allowed, name + " changed: set pending in claims.json to the new count, or take it out at 0\n" + of(name).join("\n"));
});

for (const c of claims.filter((each) => each.refuse)) {
  test("claim " + c.id + " cannot come back", () => {
    assert.ok(returned(page("# A page\n\n- First line\n- " + c.planted + "\n"), claims).some((f) => f.includes("claim " + c.id + " ")));
  });
}

test("a statement without a date, with a future one or with an impossible one is refused", () => {
  const link = "Google asks for this ([rules](https://developers.google.com/search/docs/x)";
  assert.equal(undated(page(link + ")."), TODAY).length, 1);
  assert.equal(undated(page(link + ", read 2026-12-30)."), TODAY).length, 0);
  assert.equal(undated(page(link + ", read 1 January 2026)."), TODAY).length, 0);
  assert.equal(undated(page(link + ", read 31 February 2026)."), TODAY).length, 1);
  assert.equal(undated(page(link + ", read 2999-01-01)."), TODAY).length, 1);
  assert.equal(undated(page(link + ", read 2026-02-31)."), TODAY).length, 1);
  assert.equal(undated(page("A lookup costs $0.10."), TODAY).length, 1);
  assert.equal(undated(page("- one\n- " + link + ").\n- read 2026-12-30"), TODAY).length, 1);
});

test("code, live tools and placeholders need no date", () => {
  assert.deepEqual(undated(page("```\nsee [x](https://a.test/b) $5\n```\n\nOpen [Trends](https://trends.google.com/trends/) and https://<site>/robots.txt."), TODAY), []);
});

const broken = (change) => {
  const copy = structuredClone({ claims, sources });
  change(copy, (id) => copy.claims.find((c) => c.id === id));
  return registerFaults(copy, ROOT, TODAY);
};

const FAULTS = [
  ["a claim that vanished", (r) => { r.claims = r.claims.filter((c) => c.id !== "17"); }, /^17 is missing$/],
  ["a claim listed twice", (r) => { r.claims.push(r.claims[0]); }, /listed twice/],
  ["evidence without a source", (r, get) => { get("2").sources = []; }, /2 is EVIDENCED without a source/],
  ["a source nobody listed", (r, get) => { get("2").sources = ["NOWHERE"]; }, /NOWHERE, which is not listed/],
  ["a source without a day", (r) => { r.sources.G1.read = ""; }, /source G1 has no day/],
  ["a source read tomorrow", (r) => { r.sources.G1.read = "2999-01-01"; }, /source G1 has no day/],
  ["a claim promoted to proved", (r, get) => { get("1").class = "PROVED"; }, /1 has class PROVED/],
  ["an unknown without its reason", (r, get) => { get("1").scope = " "; }, /1 does not say how far/],
  ["a page section that is gone", (r, get) => { get("1").held = ["skills/growth/thulolab-seo/GUERRILLA.md#gone"]; }, /#gone, which does not exist/],
  ["a used claim nobody holds", (r, get) => { get("22").held = []; }, /22 is used and no page/],
  ["a rejected claim nothing stops", (r, get) => { delete get("17").refuse; }, /17 is rejected and nothing stops/],
  ["a pattern that misses its own sentence", (r, get) => { get("17").refuse = "zebra"; }, /17 does not refuse/],
  ["a claim that points at nothing", (r, get) => { get("c1").same = "c3"; }, /c1 points at c3/],
];

for (const [name, change, expected] of FAULTS) {
  test("the register refuses " + name, () => {
    assert.ok(broken(change).some((f) => expected.test(f)), broken(change).join("\n"));
  });
}

test("the register covers all claims of the plan", () => {
  assert.equal(IDS.length, 41);
  assert.equal(claims.length, 41);
});
