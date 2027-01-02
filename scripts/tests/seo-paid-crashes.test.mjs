import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { refreshAnswers } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers-collect.mjs";
import { lock } from "../../skills/growth/thulolab-seo/scripts/scorecard/lock.mjs";
import { makeConfig, prompts } from "./scorecard-fixture.mjs";

const scripts = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts"), id = "2026-12-20";
const WORDS = "This answer compares several focus apps and says what each one does well, with prices and limits for each of them. ".repeat(3);
const BUDGETS = { prompts: 99, usd: 99, usdPerCall: 0.5, retries: 2, acceptOverrun: true };

function home(t, budgets = BUDGETS) {
  const root = mkdtempSync(join(tmpdir(), "seo-paid-")), base = join(root, "website"), dir = join(root, "aeo");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(base, "seo"), { recursive: true });
  mkdirSync(dir);
  writeFileSync(join(dir, "prompts.md"), "| id | prompt | type | words | lang |\n|---|---|---|---|---|\n" + prompts(35, 5).map((p) => `| ${p.id} | ${p.prompt} | ${p.type} | ${p.words} | ${p.lang} |`).join("\n") + "\n");
  const made = makeConfig(), config = { ...made, answers: { ...made.answers, engines: ["claude"], repeats: 0 }, budgets };
  writeFileSync(join(base, "seo/scorecard.config.json"), JSON.stringify(config));
  return { root, base, dir, config, state: join(root, "state"), bills: join(root, "bills") };
}
const refresh = (h, ask) => refreshAnswers({ config: h.config, base: h.base, state: h.state, audit: id, offline: false, say: () => {}, ask });
const billed = (h) => (existsSync(h.bills) ? readFileSync(h.bills, "utf8").trim().split("\n") : []);
const answer = { ok: true, text: WORDS, usd: 0.2, model: "m", trace: { complete: true, urls: [] }, outcome: "answered" };

async function killed(h, where) {
  const url = (name) => JSON.stringify(pathToFileURL(join(scripts, name)).href);
  const body = `import fs, { appendFileSync } from "node:fs"; import { syncBuiltinESMExports } from "node:module";
    const die = () => process.kill(process.pid, "SIGKILL"), where = ${JSON.stringify(where)}, rename = fs.renameSync;
    let asked = 0;
    fs.renameSync = (from, to) => { rename(from, to); if (where === "stored" && asked === 2 && to.endsWith("audit.json")) die(); };
    syncBuiltinESMExports();
    const { refreshAnswers } = await import(${url("scorecard/answers-collect.mjs")});
    const ask = async () => { asked += 1; if (where === "sent" && asked === 2) die(); appendFileSync(${JSON.stringify(h.bills)}, "bill\\n"); if (where === "billed" && asked === 2) die(); return ${JSON.stringify(answer)}; };
    await refreshAnswers({ config: ${JSON.stringify(h.config)}, base: ${JSON.stringify(h.base)}, state: ${JSON.stringify(h.state)}, audit: ${JSON.stringify(id)}, offline: false, say: () => {}, ask });`;
  const [, signal] = await once(spawn(process.execPath, ["--no-warnings", "--input-type=module", "-e", body], { stdio: "inherit" }), "close");
  assert.equal(signal, "SIGKILL");
}

for (const where of ["sent", "billed", "stored"]) test(`a run killed when an answer is ${where} never buys that answer again`, async (t) => {
  const h = home(t);
  await killed(h, where);
  const before = billed(h).length;
  let asked = 0;
  const got = await refresh(h, async () => { asked += 1; return answer; });
  assert.equal(asked, 38);
  assert.equal(before, where === "sent" ? 1 : 2);
  assert.equal(got.captured, where === "stored" ? 40 : 39);
  const calls = Object.values(JSON.parse(readFileSync(join(h.state, "audits", `${id}.json`), "utf8")).calls);
  assert.equal(calls.filter((c) => c.attempts.some((a) => a.charge === null && a.hold === 500000)).length, 1);
});

test("a bill above the limit stops the same run at once", async (t) => {
  const h = home(t);
  let asked = 0;
  const got = await refresh(h, async () => { asked += 1; return { ...answer, usd: asked === 2 ? 3 : 0.2 }; });
  assert.deepEqual([asked, got.captured, got.missing], [2, 2, 38]);
});

test("the owner sees an open ask, settles it, and paid work goes on", async (t) => {
  const h = home(t), env = { ...process.env, SCORECARD_HOME: join(h.root, "home") };
  const run = (...args) => spawnSync(process.execPath, ["--no-warnings", join(scripts, "scorecard.mjs"), "budget", "--site", h.base, ...args], { encoding: "utf8", env });
  const clean = run();
  assert.equal(clean.status, 0, clean.stderr);
  const state = join(h.root, "home", h.config.site);
  let asked = 0;
  await refresh({ ...h, state }, async () => { asked += 1; return { ...answer, usd: 3 }; });
  assert.equal(asked, 1);
  const stopped = run(), [, open] = stopped.stdout.match(/^open: ([^,]+),/m);
  assert.equal(stopped.status, 1);
  assert.match(stopped.stdout, /billed \$3\.00 against \$0\.50 allowed/);
  assert.equal(run("--settle", open, "--usd", "3").status, 2);
  assert.equal(run("--settle", open, "--usd", "three", "--note", "invoice").status, 2);
  assert.equal(run("--settle", "nothing/here", "--usd", "3", "--note", "invoice").status, 2);
  const settled = run("--settle", open, "--usd", "3", "--note", "invoice 12");
  assert.equal(settled.status, 0, settled.stderr);
  assert.match(settled.stdout, /\$3\.00 committed/);
});

test("an open ask is settled only with a plain decimal amount, and anything else changes nothing", async (t) => {
  const h = home(t), env = { ...process.env, SCORECARD_HOME: join(h.root, "home") }, state = join(h.root, "home", h.config.site), file = join(state, "audits", `${id}.json`);
  const settle = (key, ...usd) => spawnSync(process.execPath, ["--no-warnings", join(scripts, "scorecard.mjs"), "budget", "--site", h.base, "--settle", `${id}/${key}`, ...usd, "--note", "billing page"], { encoding: "utf8", env });
  await refresh({ ...h, state }, async () => ({ ...answer, ok: false, usd: null, outcome: "cut off" }));
  const before = readFileSync(file, "utf8"), [key] = Object.keys(JSON.parse(before).calls);
  for (const usd of [[], ["--usd="], ["--usd= "], ["--usd=0x1"], ["--usd=1e-7"], ["--usd=1e1"], ["--usd=-1"], ["--usd=+1"], ["--usd=.5"], ["--usd=1."], ["--usd=1,5"], ["--usd= 1"], ["--usd=0.0000001"], ["--usd=Infinity"], ["--usd=9007199254740993"]]) {
    const got = settle(key, ...usd);
    assert.equal(got.status, 2, `${usd}: ${got.stdout}`);
    assert.match(got.stderr, /--usd must be the amount the provider billed, in plain digits/);
    assert.equal(readFileSync(file, "utf8"), before, String(usd));
  }
  settle(key, "--usd=0.204001");
  assert.equal(JSON.parse(readFileSync(file, "utf8")).calls[key].attempts.at(-1).charge, 204001);
});

test("an ask that is still running cannot be settled, and its bill is kept", async (t) => {
  const h = home(t), env = { ...process.env, SCORECARD_HOME: join(h.root, "home") }, state = join(h.root, "home", h.config.site), file = join(state, "audits", `${id}.json`);
  const settle = (key) => spawnSync(process.execPath, ["--no-warnings", join(scripts, "scorecard.mjs"), "budget", "--site", h.base, "--settle", `${id}/${key}`, "--usd", "0", "--note", "nothing on the billing page yet"], { encoding: "utf8", env });
  mkdirSync(state, { recursive: true });
  const running = lock(state);
  let tried = null;
  try {
    await refresh({ ...h, state }, async () => {
      if (!tried) {
        const before = readFileSync(file, "utf8"), [key] = Object.keys(JSON.parse(before).calls);
        tried = { key, result: settle(key), same: readFileSync(file, "utf8") === before };
      }
      return answer;
    });
  } finally { running.release(); }
  assert.equal(tried.result.status, 1, tried.result.stdout);
  assert.match(tried.result.stderr, /another scorecard for this site is running[^]*Try again when it ends/);
  assert.equal(tried.same, true);
  const call = JSON.parse(readFileSync(file, "utf8")).calls[tried.key];
  assert.deepEqual([call.settled, call.attempts.length, call.attempts[0].charge], [true, 1, 200000]);
});

test("paid asks stay off and say why until the overrun is accepted", async (t) => {
  const h = home(t, { ...BUDGETS, acceptOverrun: undefined });
  let asked = 0;
  const got = await refresh(h, async () => { asked += 1; return answer; });
  assert.deepEqual([asked, got.packs.length], [0, 1]);
});
