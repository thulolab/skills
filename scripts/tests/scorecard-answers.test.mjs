import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { analyzeAnswers, compareAudits } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers.mjs";
import { askClaude, readStream } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers-claude.mjs";
import { refreshAnswers } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers-collect.mjs";
import { collectAnswers } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers-read.mjs";
import { budget } from "../../skills/growth/thulolab-seo/scripts/scorecard/budget.mjs";
import { answerRows, makeConfig, mark, NOW, prompts } from "./scorecard-fixture.mjs";

const CHECK = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/check-answers.mjs");
const WORDS = "This answer compares several focus apps and says what each one does well, with prices and limits for each of them. ".repeat(3);
const promptTable = (list) => "| id | prompt | type | words | lang |\n|---|---|---|---|---|\n" + list.map((p) => `| ${p.id} | ${p.prompt} | ${p.type} | ${p.words} | ${p.lang} |`).join("\n") + "\n";
function home(more = {}, list = prompts(35, 5)) {
  const root = mkdtempSync(join(tmpdir(), "scorecard-aeo-")), base = join(root, "website"), dir = join(root, "aeo");
  mkdirSync(base, { recursive: true });
  mkdirSync(dir);
  writeFileSync(join(dir, "prompts.md"), promptTable(list));
  const config = makeConfig();
  return { root, base, dir, state: join(root, "state"), config: { ...config, answers: { ...config.answers, repeats: 0, ...more }, budgets: { ...config.budgets, ...more.budgets } } };
}
const refresh = (h, more = {}) => refreshAnswers({ config: h.config, base: h.base, state: h.state, audit: "2026-12-20", offline: false, say: () => {}, ...more });
const packOf = (h) => join(h.base, "seo/scorecard/answers/2026-12-20/chatgpt/responses.json");
const edit = (path, fn) => { const value = JSON.parse(readFileSync(path, "utf8")); fn(value); writeFileSync(path, JSON.stringify(value)); };
async function filled(change = () => {}) {
  const h = home();
  await refresh(h);
  edit(packOf(h), (pack) => {
    pack.settings.signedIn = false;
    pack.responses.forEach((r, i) => Object.assign(r, { text: WORDS + "See [ours](https://example.com/pricing).".repeat(i < 9 ? 1 : 0), capturedAt: "2026-12-20T10:00:00Z", trace: { complete: i < 22, urls: i < 14 ? ["https://example.com/"] : ["https://other.org/"] } }));
    change(pack);
  });
  await refresh(h);
  return h;
}
const read = (h) => collectAnswers({ config: h.config, base: h.base, now: NOW });
const label = (h, change = () => {}) => {
  const { captures } = JSON.parse(readFileSync(join(h.dir, "answers-2026-12-20/audit.json"), "utf8"));
  const labels = Object.fromEntries(captures.map((c, i) => [c.id, { named: i < 11 ? "yes" : "no", recommended: i < 6 ? "yes" : "no", loss: i < 6 ? null : "not in the running" }]));
  const review = { version: 1, reviewer: "ana", freshContext: true, date: "2026-12-21", labels, checks: [0, 1, 7, 12, 30].map((i) => ({ capture: captures[i].id, by: "ben", named: labels[captures[i].id].named, recommended: labels[captures[i].id].recommended })) };
  change(review, captures);
  writeFileSync(join(h.dir, "answers-2026-12-20/review.json"), JSON.stringify(review));
  return captures;
};

test("retrieval counts observed traces only, and each measure keeps its own base", () => {
  const rows = answerRows((i) => mark(i < 14 ? "yes" : i < 22 ? "no" : "unknown", i < 9 ? "yes" : "no", i < 11 ? "yes" : "no", i < 6 ? "yes" : "no"));
  const { unbranded, branded } = analyzeAnswers(rows, null).engines[0];
  assert.deepEqual(unbranded.retrieved.counts, { yes: 14, observable: 22, unknown: 18, planned: 40 });
  assert.equal((100 * unbranded.retrieved.value).toFixed(2), "63.64");
  assert.equal(unbranded.cited.counts.observable, 40);
  assert.equal(branded.named.counts.planned, 5);
});

test("3 of 4 cited becoming 3 of 3 is no change", () => {
  const list = prompts(4, 0), then = answerRows((i) => mark("yes", i < 3 ? "yes" : "no", "no", "no"), { list, audit: "2026-11-20" }), now = answerRows((i) => mark("yes", i < 3 ? "yes" : "unknown", "no", "no"), { list });
  const { cited } = compareAudits(now, then, "chatgpt").measures;
  assert.deepEqual([cited.change, cited.coverage, cited.gained.length, cited.lost.length, cited.unchanged], [0, 0.75, 0, 0, 3]);
  assert.match(compareAudits({ ...now, panel: "other" }, then, "chatgpt").reason, /prompts or the wrapper/);
  const signed = structuredClone(now);
  signed.engines.chatgpt.signedIn = true;
  assert.match(compareAudits(signed, then, "chatgpt").reason, /settings/);
});

test("sessions with earlier context stay out, and repeats never fill a missing primary", () => {
  const rows = answerRows(() => mark("yes", "yes", "yes", "yes"), { list: prompts(3, 0) });
  rows.captures[0].context = "follow-up";
  rows.captures[1].retrieved = "unknown";
  rows.captures.push({ ...rows.captures[1], id: "second-1", sample: 2, retrieved: "yes" }, { ...rows.captures[2], id: "second-2", sample: 2, cited: "no" });
  const [e] = analyzeAnswers(rows, null).engines;
  assert.equal(e.outside.length, 1);
  assert.deepEqual(e.unbranded.retrieved.counts, { yes: 1, observable: 1, unknown: 2, planned: 3 });
  assert.deepEqual(e.agreement.cited, { agree: 1, pairs: 2 });
  assert.deepEqual(e.agreement.retrieved, { agree: 1, pairs: 1 });
});

test("paste packs come in, unread answers stay pending, and a checked review settles them", async () => {
  const h = home(), first = await refresh(h);
  assert.equal(first.packs.length, 1);
  assert.equal(first.missing, 40);
  assert.equal(read(h).status, "unavailable");
  const done = await filled(), pending = read(done);
  assert.equal(pending.status, "partial");
  assert.ok(pending.reasons.some((r) => r.code === "unreviewed"));
  assert.ok(pending.rows.captures.every((c) => c.named === "unknown"));
  assert.equal(pending.rows.captures.filter((c) => c.cited === "yes").length, 9);
  assert.equal(pending.rows.captures.filter((c) => c.retrieved === "no").length, 8);
  label(done);
  const settled = read(done);
  assert.equal(settled.status, "complete", JSON.stringify(settled.reasons));
  assert.equal(settled.rows.captures.filter((c) => c.recommended === "yes").length, 6);
  assert.doesNotMatch(JSON.stringify(settled), /compares several focus apps/);
  label(done, (r) => { r.checks = r.checks.slice(0, 3); });
  assert.match(read(done).reasons[0].text, /3 of 5 labels/);
  label(done, (r) => { r.freshContext = false; });
  assert.match(read(done).reasons[0].text, /fresh context/);
  label(done, (r) => { r.checks[0].named = "no"; });
  assert.ok(read(done).reasons.some((x) => x.code === "conflicts"));
  const captures = label(done, (r) => { r.checks[0].named = "no"; r.resolutions = [{ capture: r.checks[0].capture, measure: "named", value: "yes", reason: "read again" }]; });
  assert.equal(read(done).status, "complete");
  label(done, (r) => { r.labels[captures[0].id].collision = true; });
  assert.match(read(done).reasons[0].text, /belongs to something else/);
});

test("identical answers from two captures are fine, a reused capture is not", async () => {
  const h = await filled((pack) => { pack.responses.forEach((r) => { r.text = WORDS; }); });
  label(h);
  const check = () => spawnSync(process.execPath, [CHECK, h.dir, "--answers", "answers-2026-12-20"], { encoding: "utf8" });
  const whole = check();
  assert.equal(whole.status, 0, whole.stderr);
  assert.match(whole.stdout, /chatgpt, 35 unbranded: named 11\/35, recommended 6\/35/);
  label(h, (r) => { r.checks = []; });
  assert.match(check().stderr, /0 of 5 labels were checked/);
  label(h, (r) => { delete r.labels[Object.keys(r.labels)[39]]; });
  assert.match(check().stderr, /b05: has no label in review.json/);
  label(h);
  edit(join(h.dir, "answers-2026-12-20/audit.json"), (a) => { a.captures[1].id = a.captures[0].id; });
  assert.equal(check().status, 1);
  assert.match(check().stderr, /reuses the capture/);
  assert.equal(read(h).status, "invalid");
});

test("stubs, leaked sessions, bad links and unknown settings are refused before anything is stored", async () => {
  const faults = [[(p) => { p.responses[0].text = "short"; }, /not a whole answer/], [(p) => { p.responses[0].text += " Bearer abcdefghijklmnopqrstuvwxyz0123"; }, /session token/], [(p) => { p.responses[0].text += '"conversation_id":1'; }, /raw or corrupt/], [(p) => { p.responses[0].links = ["javascript:alert(1)"]; }, /not a web address/], [(p) => { p.settings.signedIn = null; }, /signedIn/], [(p) => { p.responses[1].capture = p.responses[0].capture; }, /reuses the capture/]];
  for (const [change, pattern] of faults) await assert.rejects(filled(change), pattern);
  const h = await filled((p) => { p.responses[3].text = ""; p.responses[3].missing = "the page asked for a sign-in"; });
  assert.match(read(h).reasons[0].text, /asked for a sign-in/);
  edit(join(h.dir, "answers-2026-12-20/audit.json"), (a) => { a.missing = []; });
  assert.match(read(h).reasons[0].text, /no capture and no reason/);
});

test("a changed prompt, a brand in a discovery prompt and a short panel are refused", async () => {
  const h = await filled();
  writeFileSync(join(h.dir, "prompts.md"), promptTable(prompts(35, 5).map((p, i) => (i ? p : { ...p, prompt: "another question" }))));
  assert.match(read(h).reasons[0].text, /changed after the panel was frozen/);
  await assert.rejects(refresh(h), /frozen with other prompts/);
  await assert.rejects(refresh(home({}, prompts(35, 5).map((p, i) => (i ? p : { ...p, prompt: "is calm lock good" })))), /names the brand/);
  await assert.rejects(refresh(home({}, prompts(12, 5))), /needs 35 to 90/);
});

test("wrong facts keep every citation, and a lost buyer prompt needs a fix or a reason", async () => {
  const h = await filled(), folder = join(h.dir, "answers-2026-12-20"), captures = label(h);
  const cite = (support) => ({ url: "https://example.com/pricing", passage: "Free for ten apps", date: "2026-12-20", support });
  const fact = { id: "f1", capture: captures[0].id, span: "compares several focus apps", citations: [cite("supported"), { ...cite("contradicted"), url: "https://other.org/" }], truth: { status: "outdated", evidenceUrl: "https://example.com/pricing", date: "2026-12-22" }, correction: "State the new limit on the pricing page", owner: "ana" };
  writeFileSync(join(folder, "facts.json"), JSON.stringify({ version: 1, assertions: [fact] }));
  writeFileSync(join(folder, "fixes.json"), JSON.stringify({ version: 1, fixes: [{ id: "01", type: "OWN", prompts: ["p07", "p08"], action: "Write the page", evidence: "not retrieved", confirmed: false, owner: "ana", ship: "2027-01-05", recheck: "2027-01-26" }], reasons: [{ prompt: "p09", reason: "not our market" }] }));
  const got = read(h), out = analyzeAnswers(got.rows, null);
  assert.equal(out.facts[0].citations.length, 2);
  assert.deepEqual(out.lostBuyers.map((l) => [l.prompt, l.fix?.id ?? l.reason]), [["p07", "01"], ["p08", "01"], ["p09", "not our market"], ["p10", null]]);
  writeFileSync(join(folder, "facts.json"), JSON.stringify({ version: 1, assertions: [{ ...fact, span: "never said" }] }));
  assert.match(read(h).reasons[0].text, /span is not in the answer/);
});

const events = (text, cost = 0.1) => [{ type: "system", model: "claude-x" }, { type: "assistant", message: { content: [{ type: "tool_use", id: "t1", name: "WebSearch", input: { query: "q" } }] } }, { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t1", content: 'Links: [{"title":"x","url":"https://example.com/pricing"}]' }] } }, { type: "result", subtype: "success", is_error: false, result: text, total_cost_usd: cost }].map((e) => JSON.stringify(e)).join("\n");

test("the Claude stream gives the answer, its cost and a trace that is complete only when every call came back", () => {
  const got = readStream(events("hello"));
  assert.deepEqual([got.ok, got.usd, got.model, got.trace], [true, 0.1, "claude-x", { complete: true, urls: ["https://example.com/pricing"] }]);
  assert.equal(readStream(events("hello").split("\n").filter((l) => !l.includes("tool_result")).join("\n")).trace.complete, false);
  assert.equal(readStream("").ok, false);
});

test("paid answers need caps, stop at them, and are never bought twice", async () => {
  const paid = (budgets) => home({ engines: ["claude"], budgets: { prompts: 40, usd: 100, usdPerCall: 0.5, retries: 1, acceptOverrun: true, ...budgets } });
  let asked = 0;
  const ask = async () => { asked++; return { ok: true, text: WORDS, usd: 0.2, model: "m", trace: { complete: true, urls: [] }, outcome: "answered" }; };
  const free = await refresh(paid({ prompts: 0 }), { ask });
  assert.equal(asked, 0);
  assert.equal(free.packs.length, 1);
  await refresh(paid({}), { ask, offline: true });
  assert.equal(asked, 0);
  const few = paid({ prompts: 3 }), got = await refresh(few, { ask });
  assert.deepEqual([asked, got.captured, got.missing], [3, 3, 37]);
  await refresh(few, { ask });
  assert.equal(asked, 3);
  asked = 0;
  const tight = paid({ usd: 1.5 }), end = await refresh(tight, { ask });
  assert.equal(asked, 3);
  assert.ok(end.committed <= 1.5);
  asked = 0;
  const bad = await refresh(paid({ prompts: 2 }), { ask: async () => { asked++; return { ok: false, usd: null, outcome: "error" }; } });
  assert.deepEqual([asked, bad.committed], [4, 2]);
});

test("a crash after the reservation still counts against the cap", () => {
  const path = join(mkdtempSync(join(tmpdir(), "scorecard-budget-")), "a.json"), caps = { prompts: 5, usd: 1, usdPerCall: 0.5, retries: 0, acceptOverrun: true };
  assert.equal(budget(path, caps).begin("claude/p01/1").ok, true);
  const later = budget(path, caps);
  assert.equal(later.committed(), 0.5);
  assert.equal(later.begin("claude/p01/1").code, "tries");
  assert.equal(later.begin("claude/p02/1").ok, true);
  assert.equal(later.begin("claude/p03/1").code, "usd");
});

test("the prompt reaches claude on stdin from an empty folder, with a cost cap", async () => {
  const dir = mkdtempSync(join(tmpdir(), "scorecard-fake-")), fake = join(dir, "claude");
  writeFileSync(fake, `#!/usr/bin/env node\nimport("node:fs").then((fs) => { fs.writeFileSync(${JSON.stringify(join(dir, "seen.json"))}, JSON.stringify({ args: process.argv.slice(2), input: fs.readFileSync(0, "utf8"), files: fs.readdirSync(".") })); console.log(${JSON.stringify(events("fine"))}); });\n`);
  chmodSync(fake, 0o755);
  const got = await askClaude("--help; $(touch x)", 0.5, fake), seen = JSON.parse(readFileSync(join(dir, "seen.json"), "utf8"));
  assert.equal(got.text, "fine");
  assert.equal(seen.input, "--help; $(touch x)");
  assert.deepEqual(seen.files, []);
  assert.equal(seen.args[seen.args.indexOf("--max-budget-usd") + 1], "0.5");
  assert.ok(!seen.args.some((a) => a.includes("touch")));
  assert.deepEqual(readdirSync(dir).sort(), ["claude", "seen.json"]);
  assert.match((await askClaude("x", 1, join(dir, "none"))).outcome, /did not start/);
});

const PAID = { prompts: 99, usd: 99, usdPerCall: 0.5, retries: 0, acceptOverrun: true };
const auditOf = (h) => JSON.parse(readFileSync(join(h.dir, "answers-2026-12-20/audit.json"), "utf8"));
const said = (n) => ({ ok: true, text: `${WORDS} Password: choose-long-ones ${n}`, usd: 0.1, model: "m", outcome: "answered", trace: { complete: true, urls: [] } });

test("a paid refresh that stops leaves an audit that can be read and resumed", async () => {
  const h = home({ engines: ["claude"], budgets: PAID });
  let n = 0;
  await assert.rejects(refresh(h, { ask: async () => { if (++n > 3) throw new Error("power cut"); return said(n); } }), /power cut/);
  const later = () => collectAnswers({ config: h.config, base: h.base, now: new Date(Date.now() + 1000).toISOString() }), half = later();
  assert.equal(half.status, "partial", half.reasons[0].text);
  assert.equal(half.rows.captures.length, 3);
  assert.equal(auditOf(h).missing.length, 37);
  await refresh(h, { ask: async () => said(++n) });
  const whole = later();
  assert.deepEqual([whole.rows.captures.length, whole.rows.missing.length], [39, 1], "the call that was cut off may have been charged, so it is not bought again");
});

test("a claude that does not start is tried once and costs nothing", async () => {
  const h = home({ engines: ["claude"], budgets: PAID });
  let n = 0;
  const out = await refresh(h, { ask: async () => { n++; return { ok: false, usd: 0, outcome: "did not start: ENOENT" }; } });
  assert.deepEqual([n, out.committed, out.captured], [1, 0, 0]);
});

test("pasted claude answers are never mixed with paid ones", async () => {
  const h = home({ engines: ["claude"] });
  await refresh(h);
  edit(packOf(h).replace("chatgpt", "claude"), (pack) => { pack.settings.signedIn = true; Object.assign(pack.responses[0], { text: WORDS, capturedAt: "2026-12-20T10:00:00Z" }); });
  await refresh(h);
  h.config.budgets = PAID;
  let n = 0;
  await refresh(h, { ask: async () => said(++n) });
  assert.deepEqual([n, auditOf(h).captures.length, auditOf(h).engines.claude.method], [0, 1, "paste"]);
});

test("an answer already pasted is kept when the plan no longer asks for it", async () => {
  const h = home({ repeats: 1 });
  await refresh(h);
  edit(packOf(h), (pack) => { pack.settings.signedIn = false; Object.assign(pack.responses.at(-1), { text: WORDS, capturedAt: "2026-12-20T10:00:00Z" }); });
  h.config.answers.repeats = 0;
  await refresh(h);
  assert.ok(JSON.parse(readFileSync(packOf(h), "utf8")).responses.some((r) => r.text === WORDS));
  assert.equal(auditOf(h).captures.length, 1);
});
