import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { gain, unitsOf } from "../../skills/growth/thulolab-seo/scripts/scorecard/score.mjs";
import { exposureOf, rank } from "../../skills/growth/thulolab-seo/scripts/scorecard/triage.mjs";
import { stable } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { golden } from "./scorecard-fixture.mjs";
import { source } from "./seo-bundles.mjs";
import { judge, world } from "./seo-scorecard-cases.mjs";

const worlds = Array.from({ length: 25 }, (_, i) => world(i + 1)).flat();
const edited = (is, change) => {
  const found = worlds.find(([snap, report]) => is(report, snap));
  assert.ok(found, String(is));
  const report = JSON.parse(JSON.stringify(found[1]));
  change(report, found[0]);
  return [found[0], report];
};
const reranked = (r, s) => {
  r.tasks = rank(r.tasks.map((task) => ({ ...task, exposure: exposureOf(task.routes, r.search?.pages ?? null) })));
  const gate = s.sources.find((one) => one.source === "gate"), faults = (tasks) => tasks.flatMap((task) => task.findings);
  if (r.batch) r.batch = { top: gain(unitsOf(gate.rows), faults(r.tasks.slice(0, 3))), all: gain(unitsOf(gate.rows), faults(r.tasks)) };
};
const open = (s, t, m) => s.prior.ledger?.[t.id]?.members[m];
const both = (r) => Object.entries(r.search.pages.rows).filter(([, row]) => typeof row.current?.clicks === "number" && typeof row.previous?.clicks === "number");

const PART = "SEO-SC-022", ORDER = "SEO-SC-008", DATE = "SEO-SC-010", DROPS = "SEO-SC-012", SEAL = "SEO-SC-023";
const CASES = [
  ["the search part is removed", PART, (r) => r.drops.length, (r, s) => { r.search = null; r.drops = []; reranked(r, s); }],
  ["the page table is removed", PART, (r) => r.drops.length, (r, s) => { r.search.pages = null; r.drops = []; reranked(r, s); }],
  ...["brand", "ai", "links", "answers", "batch", "publication", "navigation"].map((part) => [`${part} is removed`, PART, (r) => r[part], (r) => { r[part] = null; }]),
  ["an AI page table nobody collected is added", PART, (r) => r.ai && !r.ai.pages && r.search?.pages, (r) => { r.ai.pages = r.search.pages; }],
  ["a part is there without its source", PART, (r) => !r.publication, (r) => { r.publication = { intended: 1, missing: [], unknown: [], historical: [] }; }],
  ["the drops are emptied", DROPS, (r) => r.drops.length, (r) => { r.drops = []; }],
  ["a drop is made smaller", DROPS, (r) => r.drops[0]?.lost > 1, (r) => { r.drops.at(-1).lost -= 1; }],
  ["a blocked page is moved to the last tier", ORDER, (r) => r.tasks.length > 1 && r.tasks[0].kind === "blocker" && r.search?.pages, (r, s) => { r.tasks[0].tier = 2; reranked(r, s); }],
  ["a lost address is called a missing page", ORDER, (r) => r.search?.pages && r.tasks.some((t) => t.kind === "lost-address"), (r, s) => { r.tasks.find((t) => t.kind === "lost-address").tier = 0; reranked(r, s); }],
  ["a batch of findings is moved to the first tier", ORDER, (r) => r.search?.pages && r.tasks.at(-1)?.kind === "batch", (r, s) => { r.tasks.at(-1).tier = 0; reranked(r, s); }],
  ["open work gets a later first date", DATE, (r, s) => r.tasks.some((t) => t.members.some((m) => open(s, t, m))), (r, s) => { for (const t of r.tasks) for (const m of t.members) if (open(s, t, m)) r.next.ledger[t.id].members[m] = "2027-06-06"; }],
  ["open work loses its first date", DATE, (r, s) => r.tasks.some((t) => t.members.some((m) => open(s, t, m))), (r, s) => { for (const t of r.tasks) for (const m of t.members) if (open(s, t, m)) delete r.next.ledger[t.id].members[m]; }],
  ["two pages that grew exchange their names", SEAL, (r) => r.search?.pages && both(r).length > 1, (r, s) => { const [[a, x], [b, y]] = both(r); Object.assign(r.search.pages.rows, { [a]: y, [b]: x }); for (const list of ["gains", "losses"]) for (const entry of r.search.pages[list]) entry.page = entry.page === a ? b : entry.page === b ? a : entry.page; for (const entry of r.drops) entry.page = entry.page === a ? b : entry.page === b ? a : entry.page; reranked(r, s); }],
  ["the gate verdict is changed to PASS", SEAL, (r) => r.gate?.verdict === "FAIL", (r) => { r.gate.verdict = "PASS"; }],
  ["a page that is not in the build is left out of the addresses", SEAL, (r) => r.publication?.missing.length, (r) => { r.publication.missing = []; }],
  ["a task is given another fix to do", SEAL, (r) => r.tasks.length, (r) => { r.tasks[0].fix = "Nothing to do."; }],
];

test("a report with a part left out, moved or exchanged is refused under its rule", () => {
  const answers = judge(CASES.map(([, , is, change]) => edited(is, change)));
  for (const [i, [name, property]] of CASES.entries()) assert.equal(answers[i].property ?? answers[i].message, property, name);
});

const leaves = (value, path = []) => (value && typeof value === "object" ? Object.entries(value).flatMap(([key, inner]) => leaves(inner, [...path, key])) : [path]);
const other = (value) => (typeof value === "number" ? value + 1 : typeof value === "string" ? value + "x" : typeof value === "boolean" ? !value : "x");

test("any one value of a report that is changed or taken out is refused", () => {
  const snap = golden(), report = JSON.parse(JSON.stringify(analyze(snap))), all = leaves(report), step = Math.floor(all.length / 90);
  const cases = all.filter((_, i) => i % step === 0).map((path, i) => {
    const made = structuredClone(report), at = path.slice(0, -1).reduce((inner, key) => inner[key], made), key = path.at(-1);
    if (i % 2) at[key] = other(at[key]); else if (Array.isArray(at)) at.splice(Number(key), 1); else delete at[key];
    return [snap, made];
  });
  assert.ok(cases.length >= 90);
  assert.deepEqual(judge(cases).filter((answer) => answer.verdict === "accepted"), []);
});

test("a run that does not hold the digest of its report is unreadable", () => {
  const snap = golden(), report = analyze(snap);
  const [none, another] = judge([[{ ...snap, reportDigest: "0" }, report], [{ ...snap, reportDigest: "0".repeat(64) }, report]]);
  assert.equal(none.verdict, "malformed");
  assert.match(none.message, /digest of its report/);
  assert.equal(another.property, "SEO-SC-023");
});

test("Python writes the same bytes as the script for every kind of value", () => {
  const value = {
    "\ud83d\ude00": "emoji", "\uff5e": "sorts after an emoji by code point, before it in the script", b: [1, -0, 0.1, 1e21, 1e-7, 1.5e300, -2.5, 9007199254740991], "": null, Z: true, a: false, 10: "ten", 9: "nine",
    text: "quote \" slash / back \\ line \n tab \t return \r feed \f back \b null \u0000 unit \u001f delete \u007f line \u2028 page \u2029 alone \ud800 and \udc00 caf\u00e9", nested: [{}, [], [[]], { x: { y: [] } }],
  };
  const code = "import sys\nsys.path.insert(0, sys.argv[1])\nimport scorecard, scorecard_parts\nfrom reading import load_json\nsys.stdout.buffer.write(scorecard_parts.stable(load_json(sys.stdin.buffer.read())).encode('utf-8'))";
  const made = spawnSync("python3", ["-I", "-B", "-c", code, join(source, "assurance")], { input: JSON.stringify(value, null, 2), encoding: "utf8" });
  assert.equal(made.stderr, "");
  assert.equal(made.stdout, stable(value));
});
