import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import * as kit from "../../skills/growth/thulolab-website/assets/kit/scripts/lib/baseline.ts";
import { allCases } from "./baseline-cases.mjs";

const root = join(import.meta.dirname, "../..");
const lib = join(root, "skills/growth/thulolab-website/assets/kit/scripts/lib");
const cases = allCases();
const proved = spawnSync("python3", [join(root, "verification/seo/correspondence/decide-baseline.py")], { encoding: "utf8", input: cases.map((c) => JSON.stringify(c)).join("\n") + "\n", maxBuffer: 1 << 27 });
const answers = proved.stdout.trim().split("\n");

const shown = (d, { spread }) => d && {
  adopted: Object.entries(d.adopted).sort(),
  places: spread(d.places).map(({ rule, page, value }) => [rule, page, typeof value === "number" ? value : [...value].sort()]).sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1)),
  open: d.open.length,
};
const answer = (code, c) => {
  if (c.ask === "growth") return code.growth(c.before, c.after, c.versions)[0]?.rule ?? null;
  if (c.ask === "tolerated") return code.tolerated(c.debt, c.versions, c.rule, c.page, c.texts).sort();
  return shown(code[c.ask](c.debt, c.versions, c.run), code);
};
const spelled = answers.map((line) => JSON.stringify(JSON.parse(line || "null")));
const firstDifference = (code) => cases.findIndex((c, i) => JSON.stringify(answer(code, c)) !== spelled[i]);

test("the kit and the proved rule give one answer on every case in the small world", () => {
  assert.equal(proved.status, 0, proved.stderr);
  assert.equal(answers.length, cases.length);
  assert.ok(cases.length > 20000, String(cases.length));
  const at = firstDifference(kit);
  assert.equal(at, -1, at === -1 ? "" : JSON.stringify({ case: cases[at], proved: spelled[at], kit: answer(kit, cases[at]) }, null, 1));
});

test("the small world reaches acceptance, every refusal and every kind of answer", () => {
  const seen = (ask) => new Set(spelled.filter((_, i) => cases[i].ask === ask));
  assert.deepEqual([...seen("growth")].sort(), ['"AdoptionKept"', '"NothingGained"', '"OpenKept"', '"RulesClosed"', "null"]);
  assert.ok(seen("tolerated").size > 3);
  for (const ask of ["adopt", "prune"]) assert.ok(seen(ask).has("null") && seen(ask).size > 10, ask);
});

const faults = {
  "a swap at equal size passes": ["if (known) return without(now, known);", "if (known) return now.length <= known.length ? [] : now;"],
  "debt may move to another page": ["isOlder(before) ? now.filter((text) => !opens(before, rule, page, text)) : now;", "now.filter((text) => !opens(before, rule, page, text) && !Object.values(before.places[rule] ?? {}).flat().includes(text));"],
  "a known kind excuses a new fault": ["return shared(texts, allowed);", "return texts.filter((t) => allowed.some((a) => kindOf(a) === kindOf(t)));"],
  "one more of the same is excused": ["return n > 0;", "return left.has(text) && known.includes(text);"],
  "a count excuses what is above it": ["return texts.length <= allowed ? texts : [];", "return texts.slice(0, allowed);"],
  "a changed rule keeps its debt": ["debt.adopted[rule] === versions[rule]);", "debt.adopted[rule] > 0);"],
  "one version adopted twice": ["before.adopted[rule] < versions[rule] :", "before.adopted[rule] <= versions[rule] :"],
  "an older file starts again": [": !isOlder(before);", ": true;"],
  "a lost adoption passes": ["for (const [rule, version] of Object.entries(before.adopted)) {", "for (const [rule, version] of Object.entries(before.adopted).filter(([r]) => has(after.adopted, r))) {"],
  "a made-up version passes": ['say("AdoptionKept", `${rule} is adopted at', 'void ("AdoptionKept", `${rule} is adopted at'],
  "an older file is never closed": ["if (isOlder(before) && !isOlder(after)) for", "if (false) for"],
  "an entry for every page comes back": ["for (const o of after.open) if", "for (const o of []) if"],
  "a count replaces named faults": ['if (typeof now === "number") return [`a count of ${now} without the faults`];', 'if (typeof now === "number") return [];'],
  "pruning forgets a waiting page": ["if (!has(versions, rule) || held.has(page)) return", "if (!has(versions, rule)) return"],
  "pruning records a new fault": ["Math.min(value, found.length) : shared(found, value)", "Math.min(value, found.length) : found"],
  "rewriting an older file takes every fault": ["return found.filter((text) => opens(debt, rule, page, text));", "return found;"],
  "a second write takes new faults": ["if (standing(debt, versions, rule)) return known ?? [];", "if (!has(versions, rule)) return known ?? [];"],
  "a crashed run prunes": ["export function prune(debt: Debt, versions: Versions, run: Run): Debt | null {\n  if (!run.complete || run.crashed)", "export function prune(debt: Debt, versions: Versions, run: Run): Debt | null {\n  if (!run.complete)"],
  "a partial run adopts": ["export function adopt(debt: Debt, versions: Versions, run: Run): Debt | null {\n  if (!run.complete || run.crashed)", "export function adopt(debt: Debt, versions: Versions, run: Run): Debt | null {\n  if (run.crashed)"],
};

for (const [name, [find, replace]] of Object.entries(faults)) {
  test("planted fault: " + name, async () => {
    const dir = mkdtempSync(join(tmpdir(), "baseline-"));
    try {
      const text = readFileSync(join(lib, "baseline.ts"), "utf8");
      assert.equal(text.split(find).length, 2, "the planted fault must fit exactly one place");
      mkdirSync(join(dir, "seo"));
      cpSync(join(lib, "seo/kind.ts"), join(dir, "seo/kind.ts"));
      writeFileSync(join(dir, "baseline.ts"), text.replace(find, () => replace));
      assert.notEqual(firstDifference(await import(pathToFileURL(join(dir, "baseline.ts")).href)), -1, "no case tells the fault from the proved rule");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
}
