import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const script = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/check-answers.mjs");
const run = (...args) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: status, out: stdout + stderr };
};
const write = (path, value) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
};
const PROMPTS = { p01: "best lamp app", b01: "what is Lamp" };
const TABLE = "| id | prompt | type | words | lang |\n|---|---|---|---|---|\n| p01 | best lamp app | best | category | en |\n| b01 | what is Lamp |  |  | en |\n";
const answer = (id) => `# ${PROMPTS[id]}\n\nAnswer ${id}. ${"A whole answer with its reasons and sources. ".repeat(8)} https://example.com/${id}`;
const scored = (id, more = {}) => ({ engine: "claude", id, prompt: PROMPTS[id], brand_named: true, own_site_cited: false, cited_urls: [`https://example.com/${id}`], recommended: ["Lamp"], recommended_as_matched: ["Lamp"], label: "recommended", ...more });
const edit = (path, change) => {
  const value = JSON.parse(readFileSync(path, "utf8"));
  change(value);
  write(path, value);
};
const fixture = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "check-answers-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  write(join(dir, "prompts.md"), TABLE);
  for (const id of ["p01", "b01"]) write(join(dir, `answers/claude/${id}.md`), answer(id));
  write(join(dir, "answers/settings.json"), { claude: { date: "2027-01-05", country: "US", signedIn: false } });
  write(join(dir, "results.json"), { brand: "Lamp", answers: [scored("p01"), scored("b01")] });
  return dir;
};
const rows = (change) => (dir) => edit(join(dir, "results.json"), (results) => change(results.answers, results));
const common = ["--panel", "2"];

const check = async (t, cases) => {
  for (const [name, change, code, pattern, args = []] of cases) {
    await t.test(name, (t) => {
      const dir = fixture(t);
      change(dir);
      const result = run(dir, ...(args[0] === "FULL" ? [] : common), ...args.filter((arg) => arg !== "FULL").map((arg) => arg.replace("DIR", dir)));
      assert.equal(result.code, code, result.out);
      assert.match(result.out, pattern);
    });
  }
};

test("check-answers reads every saved answer", (t) => check(t, [
  ["accepts a whole run", () => {}, 0, /claude 2/],
  ["catches a missing answer", (dir) => rmSync(join(dir, "answers/claude/p01.md")), 1, /p01: no answer file/],
  ["accepts a missing answer with a reason", (dir) => { rmSync(join(dir, "answers/claude/p01.md")); write(join(dir, "answers/claude/not-run.md"), "- p01: signed out\n"); rows((list) => list.shift())(dir); }, 0, /claude 1/],
  ["catches a stub", (dir) => write(join(dir, "answers/claude/p01.md"), "error"), 1, /not a whole answer/],
  ["catches one answer saved twice", (dir) => write(join(dir, "answers/claude/p01.md"), answer("b01")), 1, /is the same text as/],
  ["catches a saved session token", (dir) => write(join(dir, "answers/claude/p01.md"), `${answer("p01")} Bearer ${"a".repeat(30)}`), 1, /session token/],
  ["catches a prompt reworded since the last run", (dir) => write(join(dir, "before.md"), TABLE.replace("lamp app", "lamp apps")), 1, /p01 was reworded/, ["--since", "DIR/before.md"]],
]));

test("check-answers reads every score", (t) => check(t, [
  ["catches unscored answers", (dir) => rmSync(join(dir, "results.json")), 1, /score the answers first/],
  ["catches a sentence that only names the engine", (dir) => write(join(dir, "results.json"), '"claude was never scored"'), 1, /results.json: holds no list of scored answers/],
  ["catches results that are not JSON", (dir) => write(join(dir, "results.json"), "claude"), 1, /results.json is not valid JSON/],
  ["catches an answer without a score", rows((list) => list.pop()), 1, /claude\/b01 is not scored/],
  ["catches a score without an answer", rows((list) => list.push(scored("p01", { id: "p09" }))), 1, /scores claude\/p09, which has no answer file/],
  ["catches an answer scored twice", rows((list) => list.push(scored("p01"))), 1, /scores claude\/p01 twice/],
  ["catches an answer nobody read", rows((list) => Object.assign(list[0], { recommended: null, label: null })), 1, /claude\/p01: nobody filled its recommended list/],
  ["catches a list filled after the totals were made", rows((list) => Object.assign(list[0], { label: "mentioned" })), 1, /claude\/p01: its label does not match its recommended list/],
  ["catches a score that is not yes or no", rows((list) => { list[0].brand_named = "maybe"; }), 1, /claude\/p01: brand_named must be true or false/],
  ["catches scores of an older answer", rows((list) => { list[0].cited_urls = ["https://example.com/old"]; }), 1, /claude\/p01: was scored from another text/],
  ["catches scores of another prompt", rows((list) => { list[0].prompt = "best torch app"; }), 1, /claude\/p01: was scored from another prompt/],
  ["prints the totals with what could not be observed", rows((list) => { list[0].label = "mentioned"; list[0].recommended = []; }), 0, /claude, 1 unbranded: retrieved 0\/0 and 1 unknown, cited 0\/1, named 1\/1, recommended 0\/1\n[\s\S]*claude, 1 branded: .*recommended 1\/1/],
  ["reads the results file that belongs to the answers folder", (dir) => { renameSync(join(dir, "answers"), join(dir, "answers-2027-01-05")); write(join(dir, "results-answers-2027-01-05.json"), { brand: "Lamp", answers: [] }); }, 1, /results-answers-2027-01-05.json: claude\/p01 is not scored/, ["--answers", "answers-2027-01-05"]],
]));

const since = (text) => (dir) => write(join(dir, "before.md"), text);
const BEFORE = ["--since", "DIR/before.md"];

test("check-answers reads the whole panel", (t) => check(t, [
  ["catches a panel of two prompts", () => {}, 1, /the panel has 1 unbranded prompts, it needs 35 to 90/, ["FULL"]],
  ["catches a panel of another size than the one named", () => {}, 1, /holds 2 prompts and --panel says 3/, ["--panel", "3"]],
  ["refuses a panel size that is not a number", () => {}, 2, /--panel few is not a whole number/, ["--panel", "few"]],
  ["catches a prompt asked twice", (dir) => write(join(dir, "prompts.md"), TABLE.replace("what is Lamp", "best lamp app")), 1, /b01 asks the same as p01/],
  ["catches a missing prompt file", (dir) => rmSync(join(dir, "prompts.md")), 1, /prompts.md: cannot be read: ENOENT/],
  ["catches a row it cannot read", (dir) => write(join(dir, "prompts.md"), `${TABLE}| q07 | lamp for a desk | best | buyer | en |\n`), 1, /the row "q07" was not read/],
  ["leaves another table in the file alone", (dir) => write(join(dir, "prompts.md"), `${TABLE}\n| engine | note |\n|---|---|\n| claude | fine |\n`), 0, /answers ok/],
  ["catches a prompt dropped since the last run", since(`${TABLE}| p02 | lamp for a desk | best | buyer | en |\n`), 1, /p02 was asked last time and is gone/, BEFORE],
  ["catches a prompt added since the last run", since(TABLE.replace(/\| b01.*\n/, "")), 1, /b01 is new since the last run/, BEFORE],
  ["accepts a dropped prompt with a note, and says so", (dir) => { since(`${TABLE}| p02 | lamp for a desk | best | buyer | en |\n`)(dir); write(join(dir, "prompts.md"), `${TABLE}\n- p02: we left that market\n`); }, 0, /2 prompts compared word for word, 1 dropped or added with a note/, BEFORE],
  ["catches a last run that holds no prompts", since("# Prompts\n"), 1, /before.md: 0 prompts found, so nothing was compared/, BEFORE],
  ["catches a last run that is not there", () => {}, 1, /before.md: cannot be read: ENOENT/, BEFORE],
  ["catches a run compared with itself", () => {}, 1, /is this run's own prompts.md/, ["--since", "DIR/prompts.md"]],
  ["says when no earlier run was compared", () => {}, 0, /not compared with an earlier run/],
  ["catches an answer file nobody asked for", (dir) => write(join(dir, "answers/claude/p09.md"), answer("p01")), 1, /claude\/p09.md: was not read/],
  ["catches an answer saved as another kind of file", (dir) => write(join(dir, "answers/claude/p01.txt"), answer("p01")), 1, /claude\/p01.txt: was not read/],
  ["catches a run in which no engine answered", (dir) => { for (const id of ["p01", "b01"]) rmSync(join(dir, `answers/claude/${id}.md`)); write(join(dir, "answers/claude/not-run.md"), "- p01: signed out\n- b01: signed out\n"); rows((list) => list.splice(0))(dir); }, 1, /0 answers were saved, so nothing was checked/],
]));

const settings = (change) => (dir) => edit(join(dir, "answers/settings.json"), change);

test("check-answers reads how each answer was taken", (t) => check(t, [
  ["catches answers without a record of how they were taken", (dir) => rmSync(join(dir, "answers/settings.json")), 1, /settings.json: does not say how claude was asked/],
  ["catches a record that leaves one engine out", settings((all) => { delete all.claude; }), 1, /settings.json: does not say how claude was asked/],
  ["catches a date that is not one", settings((all) => { all.claude.date = "January"; }), 1, /claude needs a date/],
  ["catches a missing country", settings((all) => { delete all.claude.country; }), 1, /claude needs a country/],
  ["catches a sign-in state nobody wrote down", settings((all) => { all.claude.signedIn = null; }), 1, /claude needs signedIn/],
  ["catches an answer without its prompt", (dir) => write(join(dir, "answers/claude/p01.md"), answer("p01").replace("best lamp app", "Notes")), 1, /claude\/p01: does not hold its prompt/],
  ["catches an answer without sources", (dir) => write(join(dir, "answers/claude/p01.md"), answer("p01").replace("https://example.com/p01", "")), 1, /claude\/p01: names no source/],
  ["accepts an answer that gave no sources and says so", (dir) => { write(join(dir, "answers/claude/p01.md"), answer("p01").replace("https://example.com/p01", "\n\nSources: none")); rows((list) => { list[0].cited_urls = []; })(dir); }, 0, /answers ok/],
  ["says that answers saved before scoring are not scored", (dir) => rmSync(join(dir, "results.json")), 0, /^(?![\s\S]*answers ok)[\s\S]*answers saved, NOT SCORED: 2 prompts, claude 2/, ["--before-scoring"]],
  ["still checks the answers before scoring", (dir) => write(join(dir, "answers/claude/p01.md"), "error"), 1, /not a whole answer/, ["--before-scoring"]],
]));
