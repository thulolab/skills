import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CHECK, filled, label } from "./answer-fixture.mjs";

const buying = (change = () => {}) => async () => {
  const h = await filled();
  label(h);
  change(h);
  const site = { ...h.config, answers: { ...h.config.answers, dir: h.dir } };
  writeFileSync(join(h.root, "scorecard.config.json"), JSON.stringify(site));
  return { h, check: (...more) => spawnSync(process.execPath, [CHECK, h.dir, "--answers", "answers-2026-12-20", "--config", join(h.root, "scorecard.config.json"), ...more], { encoding: "utf8" }) };
};

test("a lost buyer prompt without a fix or a reason fails the check", async () => {
  const { h, check } = await buying()();
  const open = check();
  assert.equal(open.status, 1, open.stdout);
  for (const prompt of ["p07", "p08", "p09", "p10"]) assert.match(open.stderr, new RegExp(`chatgpt/${prompt}: a lost buyer prompt without a fix or a reason`));
  assert.doesNotMatch(open.stderr, /p06|p11/);
  const fix = { id: "f1", type: "OWN", prompts: ["p07", "p08"], action: "say the price", evidence: "no price on the page", owner: "ana", ship: null, recheck: null };
  writeFileSync(join(h.dir, "answers-2026-12-20/fixes.json"), JSON.stringify({ version: 1, fixes: [fix], reasons: [{ prompt: "p09", reason: "another kind of app" }, { prompt: "p10", reason: " " }] }));
  assert.match(check().stderr, /p10: a lost buyer prompt/);
  assert.doesNotMatch(check().stderr, /p0[789]/);
  writeFileSync(join(h.dir, "answers-2026-12-20/fixes.json"), JSON.stringify({ version: 1, fixes: [fix], reasons: [{ prompt: "p09", reason: "another kind of app" }, { prompt: "p10", reason: "left for spring" }] }));
  const planned = check();
  assert.equal(planned.status, 0, planned.stderr);
  assert.match(planned.stdout, /4 buyer prompts lost in the first answer, each with a fix or a reason/);
});

test("the check refuses what the certificate refuses", async () => {
  const fix = { id: "f1", type: "OWN", prompts: ["p07", "p08", "p09", "p10"], action: "say the price", evidence: "no price on the page", owner: "ana", ship: null, recheck: null };
  const { h, check } = await buying()(), at = (name) => join(h.dir, "answers-2026-12-20", name), review = readFileSync(at("review.json"), "utf8");
  const write = (plan, change = () => {}) => { const file = JSON.parse(review); change(file); writeFileSync(at("review.json"), JSON.stringify(file)); writeFileSync(at("fixes.json"), JSON.stringify({ version: 1, fixes: [fix], reasons: [], ...plan })); };
  const settle = (reason) => (file) => { file.checks[0].named = "no"; file.resolutions = [{ capture: file.checks[0].capture, measure: "named", value: "yes", reason }]; };
  const reasons = (more) => ({ fixes: [], reasons: fix.prompts.map((prompt) => ({ prompt, reason: "another kind of app", ...more })) });
  const refused = {
    "a reason that lists prompts": [/a reason needs a known prompt/, { fixes: [], reasons: [{ prompts: fix.prompts, reason: "another kind of app" }] }],
    "a reason for another assistant": [/p07: a lost buyer prompt/, reasons({ engine: "claude" })],
    "a reason for a blank assistant": [/names no assistant/, reasons({ engine: " " })],
    "a fix for one assistant": [/covers every assistant/, { fixes: [{ ...fix, engine: "chatgpt" }] }],
    "a fix without an owner": [/owner is missing/, { fixes: [{ ...fix, owner: null }] }],
    "two fixes with one id": [/stands twice/, { fixes: [fix, fix] }],
    "a recheck after 29 days": [/14 to 28 days/, { fixes: [{ ...fix, ship: "2026-12-22", recheck: "2027-01-20" }] }],
    "a dispute on named alone": [/recommended, but not named/, {}, (file) => { file.checks[0].named = "no"; }],
    "a check that holds only named": [/a check needs/, {}, (file) => { delete file.checks[0].recommended; }],
    "a check without a reader": [/a check needs/, {}, (file) => { delete file.checks[0].by; file.checks.push({ ...file.checks[1], capture: Object.keys(file.labels)[2] }); }],
    "a resolution without a reason": [/a resolution needs/, {}, settle(" ")],
    "a label that decides cited": [/the links decide cited/, {}, (file) => { Object.values(file.labels)[0].cited = "yes"; }],
  };
  for (const [name, [pattern, ...setup]] of Object.entries(refused)) {
    write(...setup);
    const answer = check("--certify", "example.com");
    assert.equal(answer.status, 1, `${name}: ${answer.stdout}${answer.stderr}`);
    assert.match(answer.stderr, pattern, name);
    assert.doesNotMatch(answer.stdout, /answers ok/, name);
  }
  for (const setup of [[{}], [reasons({ engine: "chatgpt" })], [{}, settle("read again")]]) {
    write(...setup);
    const answer = check("--certify", "example.com");
    assert.equal(answer.status, 0, answer.stdout + answer.stderr);
  }
});

test("with the config a discovery prompt that names the brand fails, and a missing config is no pass", async () => {
  const { h, check } = await buying((h) => { h.config = { ...h.config, brand: { aliases: [{ text: "focus" }], exclude: [] } }; })();
  assert.match(check("--before-scoring").stderr, /names the brand and is counted as unbranded/);
  const none = spawnSync(process.execPath, [CHECK, h.dir, "--answers", "answers-2026-12-20", "--config", join(h.root, "none.json")], { encoding: "utf8" });
  assert.equal(none.status, 2);
  assert.match(none.stderr, /does not exist/);
});

test("the schedule prints the cap in the config as the paid allowance", async () => {
  const { h } = await buying((h) => { h.config = { ...h.config, budgets: { ...h.config.budgets, prompts: 12, usd: 7.5, usdPerCall: 0.5, retries: 1 } }; })();
  const shown = spawnSync(process.execPath, [join(CHECK, "../scorecard.mjs"), "schedule", "--site", h.base, "--config", join(h.root, "scorecard.config.json")], { encoding: "utf8", env: { ...process.env, SCORECARD_HOME: h.state } });
  assert.equal(shown.status, 0, shown.stderr);
  assert.match(shown.stdout, /Nothing was installed or run\. Paid calls allowed by the config: 12 prompts and \$7\.5 in any 28 days/);
});
