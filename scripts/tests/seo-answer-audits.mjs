import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CHECK, edit, filled, label } from "./answer-fixture.mjs";
import { certifier } from "./seo-bundles.mjs";

export const NOW = "answers-2026-12-20", THEN = "answers-2026-11-25";
export const fix = (more = {}) => ({ id: "f1", type: "OWN", prompts: ["p07", "p08", "p09", "p10"], action: "say the price", evidence: "no price on the page", owner: "ana", ship: null, recheck: null, ...more });
export const certify = certifier();
export const run = (folder, ...args) => spawnSync(process.execPath, [CHECK, folder, ...args], { encoding: "utf8" });

const made = await filled();
label(made);
const settings = { ...made.config, answers: { ...made.config.answers, dir: made.dir } };
writeFileSync(join(made.dir, NOW, "fixes.json"), JSON.stringify({ version: 1, fixes: [fix()], reasons: [] }));
let copies = 0;

export const silence = (h, which) => {
  const gone = [];
  edit(h.at("audit.json"), (a) => {
    for (const one of a.captures.filter(which)) gone.push(one.id), a.missing.push({ engine: one.engine, prompt: one.prompt, sample: one.sample, reason: "waiting for the paste pack" }), rmSync(h.at(one.file));
    a.captures = a.captures.filter((one) => !which(one));
  });
  const { captures } = JSON.parse(readFileSync(h.at("audit.json"), "utf8"));
  edit(h.at("review.json"), (r) => {
    for (const id of gone) delete r.labels[id];
    r.checks = [0, 1, 7, 12, captures.length - 1].map((i) => captures[i]).map(({ id }) => ({ capture: id, by: "ben", named: r.labels[id].named, recommended: r.labels[id].recommended }));
  });
};
export const again = (h, prompt, recommended, sample = 2) => edit(h.at("audit.json"), (a) => {
  const one = a.captures.find((c) => c.prompt === prompt && c.sample === 1), id = `${one.id}-again-${sample}`, file = `${one.engine}/${prompt}-s${sample}.md`;
  writeFileSync(h.at(file), `${readFileSync(h.at(one.file), "utf8").replaceAll(one.id, id)}\nAsked again, time ${sample}.\n`);
  a.captures.push({ ...one, id, file, sample });
  edit(h.at("review.json"), (r) => { r.labels[id] = { named: recommended, recommended, loss: recommended === "no" ? "not in the running" : null }; });
});
export const buyer = ({ prompt }) => /^p(0[1-9]|10)$/.test(prompt);

export const audit = (setup = () => {}) => {
  const dir = join(made.root, `copy-${copies += 1}`), config = join(made.root, `config-${copies}.json`);
  cpSync(made.dir, dir, { recursive: true });
  writeFileSync(config, JSON.stringify(settings));
  const at = (name) => join(dir, NOW, name);
  const h = {
    dir, at, config,
    produce: (...more) => run(dir, "--answers", NOW, "--config", config, "--certify", "example.com", ...more),
    issue: () => certify("issue", "--kind", "answer-audit", "--bundle", join(dir, NOW), "--site", "example.com", "--run", "2026-12-20"),
    check: () => certify("check", "--kind", "answer-audit", "--bundle", join(dir, NOW)),
  };
  setup(h);
  return h;
};

export const ok = (answer) => assert.equal(answer.status, 0, answer.stdout + answer.stderr);
export const refused = (answer, code, pattern) => {
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  assert.match(answer.stderr, pattern);
};
export const today = new Date().toLocaleDateString("sv-SE");
export const first = (h) => JSON.parse(readFileSync(h.at("audit.json"), "utf8")).captures[0];
