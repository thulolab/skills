import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { decide } from "../../skills/growth/thulolab-website/assets/kit/scripts/lib/seo/page-groups.ts";
import { runWithInput } from "../with-input.mjs";
import { allCases } from "./page-groups-cases.mjs";

const root = join(import.meta.dirname, "../..");
const kit = join(root, "skills/growth/thulolab-website/assets/kit/scripts/lib/seo/page-groups.ts");
const cases = allCases();
const proved = runWithInput("python3", [join(root, "verification/seo/correspondence/decide-page-groups.py")], cases.map((c) => JSON.stringify(c)).join("\n") + "\n");
const answers = proved.stdout.trim().split("\n").map((line) => JSON.parse(line));
const firstDifference = (judge) => cases.findIndex((c, i) => JSON.stringify(judge(c.record, c.request, c.limit)) !== JSON.stringify(answers[i]));

test("the kit and the proved checker give one answer on every case in the small world", () => {
  assert.equal(proved.status, 0, proved.stderr);
  assert.equal(answers.length, cases.length);
  assert.ok(cases.length > 5000, String(cases.length));
  const at = firstDifference(decide);
  assert.equal(at, -1, at === -1 ? "" : JSON.stringify({ case: cases[at], proved: answers[at], kit: decide(cases[at].record, cases[at].request, cases[at].limit) }, null, 1));
});

test("the small world reaches acceptance and every refusal", () => {
  const seen = new Set(answers.map((a) => a?.rule ?? "Accepted"));
  assert.deepEqual([...seen].sort(), ["Accepted", "ApprovalsSound", "FoldersApproved", "FrozenSound", "GroupsOpened", "GroupsSound", "InventoryKept", "LedgerSound", "OneLivePage", "PagesGrouped", "Recorded", "StateReadable", "TwinsTogether", "WithinAuthorized"]);
});

const faults = {
  "only the new pages counted": ["populations([...state.entries, ...next])", "populations(next)"],
  "any approval is unlimited": ["a.group === group.id)?.size ??", "a.group === group.id)?.size * 1000 ||"],
  "no check on an empty record": ["(after.get(g.id)?.size ?? 0) >", "state.entries.length > 0 && (after.get(g.id)?.size ?? 0) >"],
  "translated pages left out": ["for (const e of entries) {\n    if (!out.has(e.group))", "for (const e of entries.filter((x) => !x.url.startsWith(\"/fr/\"))) {\n    if (!out.has(e.group))"],
  "a folder rename starts again": ["known.has(s));", "known.has(s)) && undefined;"],
  "a page that is still live hands over its place": ["!live.has(s) && known.has(s)", "known.has(s)"],
  "an approval without evidence": ['["source", !captured],', '["source", false],'],
  "an approval nobody saw pages for": ["seen < 1", "seen < 0"],
  "evidence from before the pages": ['["early", a.previous > cohort(state.entries, a.group, start)],', '["early", false],'],
  "pages recorded during the evidence period": ["cohort(state.entries, a.group, start)", "cohort(state.entries, a.group, end)"],
  "a line from tomorrow": [" || e.day > request.today", ""],
  "the same evidence used twice": ["end <= before],", "end < before],"],
  "an approval from the future": ["a.day > today", "false"],
  "an approval with no owner": ["!a.named", "false"],
  "an approval for another group": ["approvals.findLast((a) => a.group === group.id)?.size", "approvals.at(-1)?.size"],
  "an approval for a folder added later": [" ? [i] : []", " ? [] : []"],
  "a rename out of an approved folder refused": [" && !from.has(place(e))", ""],
  "a rename out of any folder allowed": ["named.has(e.group) && inside(e.group, e.url)).map", "true).map"],
  "a missing record accepted": ['if (record.kind !== "present") return { rule: "StateReadable", at: 0 };', 'if (record.kind !== "present") return null;'],
  "a lost line accepted": ["!articles.has(url) && !known.has(url)", "false"],
  "a new group with nobody named": ['if (!group.opener) return "unnamed";', ""],
  "a group opened tomorrow": ["group.day > today", "false"],
  "a new group that claims the migration": ["group.opener === MIGRATION && !had.length", "false"],
  "an opening written over": ["e.opener !== group.opener || e.day !== group.day", "false"],
  "a frozen size typed by hand": ["g.frozen > cohort(state.entries, g.id, g.day)", "false"],
  "pages recorded later in the frozen size": ["cohort(state.entries, g.id, g.day)", "cohort(state.entries, g.id, 99)"],
  "a frozen size in a new group": ["group.frozen !== 0 && group.opener !== MIGRATION", "false"],
  "a frozen size raised later": ["e.frozen !== group.frozen", "false"],
  "one folder in two groups": ["s.path !== t.path && s.key !== t.key", "true"],
  "translations in two groups": ["groupAt(state.groups, one) !== groupAt(state.groups, other)", "false"],
  "two live pages in one place": ["firstUrl.get(e.url) !== i || firstIdentity.get(e.identity) !== i", "false"],
  "release of unrecorded pages": ["request.recording ? -1", "true ? -1"],
};

for (const [name, [find, replace]] of Object.entries(faults)) {
  test("planted fault: " + name, async () => {
    const dir = mkdtempSync(join(tmpdir(), "page-groups-"));
    try {
      const text = readFileSync(kit, "utf8");
      assert.equal(text.split(find).length, 2, "the planted fault must fit exactly one place");
      const path = join(dir, "page-groups.ts");
      writeFileSync(path, text.replace(find, () => replace));
      const broken = await import(pathToFileURL(path).href);
      assert.notEqual(firstDifference(broken.decide), -1, "no case tells the fault from the proved rule");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
}
