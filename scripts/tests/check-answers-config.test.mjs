import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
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
  assert.match(planned.stdout, /4 lost buyer prompts, each with a fix or a reason/);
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
