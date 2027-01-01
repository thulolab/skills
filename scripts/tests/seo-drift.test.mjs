import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { KIT, openRepo, record, SEO, synced } from "./seo-drift-fixture.mjs";

const DRIFT = "verification/seo/drift.json", OUTPUTS = "verification/seo/outputs/research.json", FLOW = ".github/workflows/seo-assurance.yml";
let repo;
before(() => { repo = synced(openRepo()); });
afterEach(() => repo.restore());
after(() => repo.drop());

const faults = {
  "covered code changed and nobody looked": [() => repo.put(`${SEO}/scorecard/budget.mjs`, repo.read(`${SEO}/scorecard/budget.mjs`) + "\n"), /budget: changed since its last review[\s\S]*budget\.mjs changed \(covered code\)/],
  "a file that covered code loads changed": [() => repo.put(`${SEO}/scorecard/util.mjs`, repo.read(`${SEO}/scorecard/util.mjs`) + "\n"), /lock: changed since its last review[\s\S]*util\.mjs changed \(code that covered code loads\)/],
  "a covered function moved to another file": [() => { repo.swap(`${SEO}/scorecard/budget.mjs`, "function admission(", "function admitted("); repo.put(`${SEO}/scorecard/admission.mjs`, "export function admission() {}\n"); }, /budget: .*budget\.mjs no longer defines admission\. It is now in .*scorecard\/admission\.mjs/],
  "a new file writes the page groups": [() => repo.put(`${KIT}/quick.ts`, 'writeFileSync("seo/page-groups.json", "{}");\n'), /page-groups: .*scripts\/quick\.ts can write the page groups .* not a known writer/],
  "a new file calls the writer of the run history": [() => repo.put(`${SEO}/scorecard/tidy.mjs`, 'import { removeRun } from "./runs.mjs";\nremoveRun("x", "y");\n'), /run-store: .*tidy\.mjs can write the stored runs/],
  "a known writer that no longer writes": [() => repo.change(DRIFT, (plan) => plan.state[0].writers.push(`${SEO}/certify.mjs`)), /certify\.mjs is listed as a writer of the stored runs and their history and no longer writes it/],
  "the specification moved on without the shipped checker": [() => repo.put("verification/seo/specifications/quotes/Policy.dfy", repo.read("verification/seo/specifications/quotes/Policy.dfy") + "\n"), /quotes: the specification is not the one the shipped checker was made from/],
  "a shipped checker edited by hand": [() => repo.put(`${SEO}/assurance/kernel/quotes/QuotePolicy.py`, "pass\n"), /quotes: .*QuotePolicy\.py is not the file the checker was approved with/],
  "a compared checker edited by hand": [() => repo.put("verification/seo/correspondence/release/ReleasePolicy.py", "pass\n"), /release: changed since[\s\S]*ReleasePolicy\.py changed \(the generated checker\)/],
  "a manifest whose numbers were typed in": [() => repo.change(`${SEO}/assurance/manifest/quote.json`, (made) => { made.checker.files["certify.mjs"] = "0".repeat(64); }), /quotes: .*manifest\/quote\.json does not add up/],
  "a manifest that is gone": [() => repo.put(`${SEO}/assurance/manifest/quote.json`, null), /quotes: .*quote\.json is missing, so no installed copy can accept seo\.quote/],
  "a shipped file loads one nobody listed": [() => { repo.put(`${SEO}/assurance/loose.mjs`, "export const x = 1;\n"); repo.swap(`${SEO}/assurance/kinds.mjs`, 'import { join } from "node:path";', 'import { join } from "node:path";\nimport { x } from "./loose.mjs";'); }, /quotes: assurance\/kinds\.mjs loads assurance\/loose\.mjs, and .* does not list it/],
  "a lemma taken on trust": [() => repo.swap("verification/seo/proofs/quotes/Properties.dfy", "lemma QTE06_", "lemma {:axiom} QTE06_"), /proofs\/quotes\/Properties\.dfy:\d+ switches verification off/],
  "a property without its lemma": [() => repo.change(record("quotes"), (entry) => { entry.properties[0].lemmas = []; }), /SEO-QTE-\d+ has neither a lemma nor a model rule/],
  "a model that stopped checking a rule": [() => repo.swap("verification/seo/models/lock/Lock.cfg", "  OneWriter\n", ""), /lock: models\/lock\/Lock\.cfg does not check OneWriter/],
  "a proof job that may fail": [() => repo.swap(FLOW, "prove-seo.mjs proofs", "prove-seo.mjs proofs || true"), /seo-assurance\.yml:\d+: lets a check fail without stopping the run/],
  "a proof job that is gone": [() => repo.swap(FLOW, "      - run: node scripts/prove-seo.mjs models\n", ""), /no job runs: node scripts\/prove-seo\.mjs models/],
  "a smaller model nobody reviewed": [() => repo.change(record("lock"), (entry) => { entry.models[0].states = 40; }), /lock: models\/lock\/Lock\.cfg explored 832 states when it was reviewed and now 40/],
  "a smaller bound of a model that has two": [() => repo.change(record("run-store"), (entry) => { entry.models[1].states = 40; }), /^run-store: models\/run-store\/RunStore\.cfg explored 937467 states when it was reviewed and now 40/m],
  "smaller bounds nobody reviewed": [() => repo.swap("verification/seo/models/lock/Lock.cfg", "MaxCrashes = 3", "MaxCrashes = 1"), /lock: changed since[\s\S]*Lock\.cfg changed \(the model\)/],
  "a property without a broken variant": [() => repo.change(record("quotes"), (entry) => { delete entry.properties[0].mutation; }), /names no broken variant, so nobody knows that it can fail/],
  "a broken variant that was taken out": [() => repo.change("verification/seo/mutations/quotes.json", (list) => list.shift()), /quotes: SEO-QTE-\d+ names the broken variant [\w-]+, which mutations\/quotes\.json does not have/],
  "a broken variant of another property": [() => repo.change(record("quotes"), (entry) => { entry.properties[0].mutation = "old-price"; }), /names old-price, which breaks QTE04_\w+\. That is not a part of this property/],
  "a broken variant that no longer applies": [() => repo.change("verification/seo/mutations/quotes.json", (list) => { list[0].find = "not in the file"; }), /quotes: the broken variant [\w-]+ no longer applies/],
  "a required example that proves something else": [() => repo.change(DRIFT, (plan) => { plan.protects[0].mutant = "short-period-allowed"; }), /Opportunities: short-period-allowed breaks OPP08_EveryDayPresent, which is not a part of SEO-OPP-003/],
  "a required example that is gone": [() => repo.change(DRIFT, (plan) => { plan.protects[3].mutant = "gone"; }), /Lock: needs the broken variant "Allow an obsolete owner to write", and lock has no gone/],
  "a result nobody knows": [() => repo.change(record("quotes"), (entry) => { delete entry.review; }), /quotes: its sync record has no usable review, so the last result is UNKNOWN/],
  "a blocked result": [() => repo.change(record("quotes"), (entry) => { entry.review.outcome = "blocked"; }), /quotes: its last result is "blocked"/],
  "a review without a reason": [() => repo.change(record("quotes"), (entry) => { entry.review.reason = "ok"; }), /quotes: its sync record has no usable review/],
  "a covered file that is gone": [() => repo.put(`${SEO}/next-month.py`, null), /forecast: the registry names .*next-month\.py, which does not exist/],
  "a proof file that is gone": [() => repo.put("verification/seo/proofs/quotes/Properties.dfy", null), /quotes: the registry names verification\/seo\/proofs\/quotes\/Properties\.dfy, which does not exist/],
  "an output only this repository can check": [() => repo.change(OUTPUTS, ({ outputs }) => outputs.push({ ...outputs[0], id: "research.new", acceptance: { command: "node --test scripts/tests/opportunities.test.mjs" } })), /research\.new: has no acceptance that runs in an installed copy/],
  "an output accepted by a kind nobody ships": [() => repo.change(OUTPUTS, ({ outputs }) => outputs.push({ ...outputs[0], id: "research.new", acceptance: { command: `node ${SEO}/certify.mjs check --kind rivals --bundle <folder>` } })), /research\.new: is accepted by the kind rivals, which no installed copy has/],
  "trust nobody explained": [() => repo.change(record("quotes"), (entry) => { entry.assumptions.push("good-luck"); }), /quotes: takes good-luck on trust/],
  "a sync commit that does not exist": [() => repo.change(record("quotes"), (entry) => { entry.syncCommit = "deadbeef"; }), /quotes: its sync commit deadbeef does not exist/],
  "a digest typed in by hand": [() => repo.change(record("quotes"), (entry) => { entry.sourceDigest = "0".repeat(64); }), /quotes: its sourceDigest is not that of commit/],
};

test("records that were refreshed are in sync, and the rows still to come are named", () => {
  assert.match(repo.passes(), /^seo drift ok: \d+ areas, \d+ properties in sync, \d+ required broken variants/);
});

for (const [name, [plant, pattern]] of Object.entries(faults)) test(`refused: ${name}`, () => {
  plant();
  repo.refused(pattern);
});

test("rewording a review does not make its own record stale", () => {
  repo.change(record("quotes"), (entry) => { entry.review.reason = "the same reading, told in other words"; });
  repo.passes();
});

test("every domain of the mutation policy is listed once", () => {
  const { protects } = JSON.parse(repo.read(DRIFT));
  assert.deepEqual(protects.map(({ domain }) => domain), ["Opportunities", "Run ordering", "Retention", "Lock", "Budget", "Page groups", "Baseline", "Schedule", "Score", "Redirects", "Lifecycle", "Index loss", "Reports"]);
});

test("a commit outside this branch and a shallow clone are both refused", () => {
  const branch = repo.git("rev-parse", "--abbrev-ref", "HEAD"), synced = repo.git("rev-parse", "HEAD");
  repo.git("checkout", "-q", "--orphan", "rebased");
  repo.git("commit", "-q", "-m", "the same files in a new history");
  repo.refused(/quotes: its sync commit [0-9a-f]{40} is not in the history of this branch/);
  repo.git("checkout", "-q", branch);
  assert.equal(repo.git("rev-parse", "HEAD"), synced);
  const shallow = join(repo.root, "..", "shallow");
  execFileSync("git", ["clone", "-q", "--depth", "1", `file://${repo.root}`, shallow]);
  const answer = repo.run(["--root", shallow]);
  assert.equal(answer.status, 1, answer.stdout);
  assert.match(answer.stderr, /quotes: its sync commit [0-9a-f]{40} cannot be looked up, because this is a shallow clone/);
});
