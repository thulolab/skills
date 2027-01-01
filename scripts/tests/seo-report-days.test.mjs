import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { runWithInput } from "../with-input.mjs";
import { filled, label } from "./answer-fixture.mjs";
import { site } from "./scorecard-site.mjs";
import { certifier, certifierOn, change, source, writeTitleTest } from "./seo-bundles.mjs";
import { evidence, issuer, PHRASES, quote, save, window, writeKeywords } from "./seo-keyword-bundles.mjs";
import { climb, put, sha, TOOL, upstream, URL_OF } from "./seo-ladder-fixture.mjs";
import { DAY, empty, factsOf, PAGE, reportFolder, SITE, tool, writeBrief } from "./seo-report-fixture.mjs";

const cleaners = [], ready = {}, certify = certifier();
const temporary = () => {
  const root = mkdtempSync(join(tmpdir(), "seo-days-"));
  cleaners.push(() => rmSync(root, { recursive: true }));
  return root;
};
before(async () => {
  ready.root = temporary();
  ready.build = await upstream(ready.root, { after: (clean) => cleaners.push(clean) });
});
after(() => cleaners.forEach((clean) => clean()));

const held = (answer) => assert.equal(answer.status, 0, answer.stdout + answer.stderr);
const issued = (kind, folder, day, ...more) => held(certify("issue", "--kind", kind, "--bundle", folder, "--site", SITE, "--run", "one", "--as-of", day, ...more));
const advise = (root, folder, day) => {
  const bundle = reportFolder(root), fact = factsOf(folder).facts.find(({ backs }) => backs.length);
  save(join(bundle, "owner-report.json"), {
    ...empty, writer: "Ana", reader: "Bo", sources: [{ id: "S1", folder: relative(bundle, folder) }], facts: [{ id: "F1", source: "S1", say: fact.say, about: fact.about }],
    recommendations: [{ id: "A1", about: fact.subject, decision: fact.backs[0], action: "do the next step", measure: "clicks on the same searches", reason: "", evidence: ["F1"], judgement: null, status: "recommended" }],
  });
  return tool("write", "--bundle", bundle, "--site", SITE, "--as-of", day);
};

const august = (root, build) => {
  const page = climb(root, build), at = (name) => join(page, name);
  for (const name of ["submission.json", "index.json", "answers.json"]) rmSync(at(name));
  for (const name of ["staged.json", "settled.json", "look.json", "seen.json", "deployment.json", "live.json", "page.json"]) put(at(name), readFileSync(at(name), "utf8").replaceAll("2026-12-0", "2026-08-0"));
  change(at("seen.json"), (seen) => { seen.look = sha(readFileSync(at("look.json"))); });
  change(at("page.json"), (one) => { Object.assign(one, { schedule: null, prompts: [], outOfScope: ["submitted", "answered"].map((rung) => ({ rung, reason: "no access", by: "ana", on: "2026-08-01T07:00:00Z" })) }); });
  return page;
};
const sources = {
  experiment: [(folder) => { held(writeTitleTest(folder, { url: PAGE, first: "2026-08-01" }).certifyList()); issued("experiment", folder, DAY); }, "2026-08-28"],
  quote: [(folder) => { save(join(folder, "quote.json"), quote()); held(certifierOn("2026-07-02")("issue", "--kind", "quote", "--bundle", folder, "--site", SITE, "--run", "one")); }, "2026-06-01", "2026-07-07"],
  keywords: [(folder) => { writeKeywords(folder); held(issuer("keywords", folder)()); }, "2026-06-03"],
  brief: [(folder) => { writeBrief(folder); issued("brief", folder, DAY); }, "2026-06-12"],
};
for (const [kind, [make, read, day = DAY]] of Object.entries(sources)) test(`issuing the ${kind} certificate again does not make its reading new`, () => {
  const root = temporary(), folder = join(root, kind);
  make(folder);
  const answer = advise(root, folder, day);
  assert.equal(answer.status, 1, "the report was accepted");
  assert.match(answer.stderr, /FAIL SEO-RPT-010/);
  assert.equal(factsOf(folder).day, read);
});

test("the brief of a new page is as old as the search record that decided it", () => {
  const root = temporary(), folder = join(root, "brief");
  writeKeywords(join(folder, "keywords"));
  held(issuer("keywords", join(folder, "keywords"))());
  writeBrief(folder, { page: "new", listed: null, url: "https://site.example/app/", search: { query: "Free meal planner app", country: "us", language: "en" } });
  assert.equal(factsOf(folder).day, "2026-06-03");
  held(advise(root, folder, "2026-07-08"));
  assert.match(advise(root, folder, "2026-07-09").stderr, /FAIL SEO-RPT-010/);
});

const demand = (root, edit, phrases = PHRASES) => {
  const folder = join(root, "keywords"), sources = evidence();
  edit(sources.sources);
  writeKeywords(folder, { sources, phrases });
  held(issuer("keywords", folder)());
  return { folder, root };
};
const older = (sources, start, end) => sources.push({ ...sources[0], id: "past", ref: "Past.csv", window: window(start, end) });

test("demand is as old as the newest period behind its group, whenever that period was exported", () => {
  const past = demand(temporary(), (sources) => { sources[0].window = window("2023-05-15", "2023-06-11"); });
  assert.equal(factsOf(past.folder).day, "2023-06-11");
  const refused = advise(past.root, past.folder, "2026-06-15");
  assert.equal(refused.status, 1, "the report was accepted");
  assert.match(refused.stderr, /FAIL SEO-RPT-010/);
  const brief = join(past.root, "brief");
  writeKeywords(join(brief, "keywords"), { sources: JSON.parse(readFileSync(join(past.folder, "sources.json"), "utf8")) });
  held(issuer("keywords", join(brief, "keywords"))());
  writeBrief(brief, { page: "new", listed: null, url: "https://site.example/app/", search: { query: "Free meal planner app", country: "us", language: "en" } });
  assert.equal(factsOf(brief).day, "2023-06-11");
  const year = demand(temporary(), (sources) => { sources[0].window = window("2025-06-01", "2026-05-31"); });
  assert.equal(factsOf(year.folder).day, "2026-05-31");
  held(advise(year.root, year.folder, "2026-06-15"));
});

test("an older period beside a new one does not age a group, and a group that has only the older one is that old", () => {
  const both = PHRASES.replace("free meal planner app,us,en,rival", "meal planner,us,en,past,90,9,\nfree meal planner app,us,en,rival");
  assert.equal(factsOf(demand(temporary(), (sources) => older(sources, "2025-05-15", "2025-06-11"), both).folder).day, "2026-06-03");
  const root = temporary(), folder = join(root, "keywords"), sources = evidence();
  older(sources.sources, "2025-05-15", "2025-06-11");
  const phrases = PHRASES.replace("cheap catering,us,en,suggest,,,", "cheap catering,us,en,suggest,,,\ncheap catering,us,en,past,40,9,");
  writeKeywords(folder, { sources, phrases });
  change(join(folder, "decisions.json"), (record) => { record.phrases.find((one) => one.phrase === "cheap catering").demand = { observed: 40 }; });
  held(issuer("keywords", folder)());
  assert.equal(factsOf(folder).day, "2025-06-11");
});

test("an article and a release plan hold no reading day, so no advice rests on them alone", () => {
  for (const folder of ["work", "site/seo/schedules/2026-11-26-1"].map((name) => join(ready.root, name))) {
    assert.equal(factsOf(folder).day, null);
    const answer = advise(ready.root, folder, DAY);
    assert.equal(answer.status, 1, "the report was accepted");
    assert.match(answer.stderr, /FAIL SEO-RPT-010/);
  }
});

const DRIVER = `
import json, sys
from pathlib import Path
sys.path.insert(0, sys.argv[1])
from report_days import read_on
print(json.dumps([read_on(kind, Path(folder), found, issued) for kind, folder, found, issued in json.load(sys.stdin)]))
`;
const daysOf = (...asked) => {
  const answer = runWithInput("python3", ["-I", "-B", "-c", DRIVER, join(source, "assurance")], JSON.stringify(asked));
  assert.equal(answer.status, 0, answer.stderr);
  return JSON.parse(answer.stdout);
};

test("a source is as old as the oldest reading it rests on, and never younger than its certificate", () => {
  const root = temporary(), trends = (name, text) => { save(join(root, name, "multiTimeline.csv"), text); return join(root, name); }, clock = "2026-12-26T10:00:00Z", windows = { current: { start: "2026-08-01", end: "2026-08-28" } };
  writeKeywords(join(root, "brief/keywords"));
  save(join(root, "policy.json"), { day: "2026-12-24" });
  const existing = { page: "existing", listed: "published-urls.txt", judge: { on: "2026-12-20" }, capabilities: [{ seen: "2026-12-11" }], compares: { rivals: [{ seen: "2026-11-30" }] } };
  const run = { clock, search: null, ai: null, watch: null, answers: null, sources: [{ source: "answers", observedAt: "2026-10-02T10:00:00Z" }] };
  assert.deepEqual(daysOf(
    ["outlook", trends("monthly", "Month,tomato\n2026-11,3\n2026-09,1\n"), {}, DAY], ["outlook", trends("weekly", "Week,tomato\n2026-12-06,3\n"), {}, DAY],
    ["brief", join(root, "brief"), existing, DAY], ["brief", join(root, "brief"), { ...existing, page: "new", listed: null }, DAY], ["brief", join(root, "brief"), { ...existing, listed: null }, DAY],
    ["scorecard", root, run, DAY], ["scorecard", root, { ...run, search: { windows } }, DAY], ["scorecard", root, { ...run, ai: { windows } }, DAY], ["scorecard", root, { ...run, ai: { withheld: "no reader" } }, DAY], ["scorecard", root, { ...run, watch: { answer: { current: "2026-12-01" } } }, DAY], ["scorecard", root, { ...run, answers: { lostBuyers: [] } }, DAY],
    ["spending", root, { clock: "2026-12-27T01:00:00Z" }, DAY], ["answer-audit", root, { first: "2026-12-20", last: "2026-12-22" }, DAY], ["lifecycle", root, { read: null }, DAY],
    ["opportunities", root, { start: "2026-11-01", end: "2026-11-28" }, DAY], ["index-loss", root, { current: "2026-12-02" }, DAY], ["public-pages", root, {}, DAY], ["schedule", root, {}, DAY], ["article", root, {}, DAY],
  ), ["2026-11-01", "2026-12-06", "2026-11-30", "2026-06-03", "2026-06-03", DAY, "2026-08-28", "2026-08-28", DAY, "2026-12-01", "2026-10-02", DAY, "2026-12-20", null, "2026-11-28", "2026-12-02", "2026-12-24", null, null]);
});

test("a scorecard task is as old as what it was read from, whenever the scorecard ran", async () => {
  const day = new Date(Date.now() - 80 * 86400000).toISOString().slice(0, 10), h = await filled(), from = join(h.dir, "answers-2026-12-20"), [{ id }] = label(h, (review) => { review.date = day; }), s = site();
  change(join(from, "audit.json"), ({ captures }) => captures.forEach((one) => { one.capturedAt = `${day}T10:00:00Z`; }));
  save(join(from, "facts.json"), { version: 1, assertions: [{ id: "f1", capture: id, span: "compares several focus apps", citations: [], truth: { status: "wrong", evidenceUrl: "https://example.com/pricing", date: day }, correction: "State the new limit", owner: "ana" }] });
  cpSync(h.dir, join(s.repo, "aeo"), { recursive: true });
  s.set((config) => { config.answers = h.config.answers; config.freshness = { ...config.freshness, answers: 90 }; });
  const { json } = s.go("run", "--json"), folder = join(s.state, "reports", json.run), host = new URL(json.origin).hostname, told = factsOf(folder, "--site", json.site), fact = told.facts.find(({ about }) => about === json.tasks.find(({ kind }) => kind === "wrong-fact").id);
  assert.deepEqual([told.day, fact.read, told.facts.find(({ say }) => say === "score").read], [day, day, json.clock.slice(0, 10)]);
  const bundle = reportFolder(s.repo), now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
  save(join(bundle, "owner-report.json"), { ...empty, writer: "Ana", reader: "Bo", sources: [{ id: "S1", folder: relative(bundle, folder) }], facts: [{ id: "F1", source: "S1", say: fact.say, about: fact.about }], recommendations: [{ id: "A1", about: fact.subject, decision: "clear the task", action: "correct the page", measure: "the same question asked again", reason: "", evidence: ["F1"], judgement: null, status: "recommended" }] });
  const answer = tool("write", "--bundle", bundle, "--site", host, "--as-of", today);
  assert.equal(answer.status, 1, "the report was accepted");
  assert.match(answer.stderr, /FAIL SEO-RPT-010/);
});

test("the day of a page is that of the reading behind its highest rung, whenever it is judged", () => {
  const page = climb(ready.root, ready.build), at = (name) => join(page, name);
  const drafted = (day) => JSON.parse(spawnSync("python3", ["-I", "-B", join(source, "assurance/lifecycle.py"), page, "--as-of", day, "--site", SITE, "--draft"], { encoding: "utf8" }).stdout);
  const told = (...wanted) => { for (const day of [DAY, "2027-09-30"]) { const { reached, read } = drafted(day); assert.deepEqual([reached, read], wanted, day); } };
  told("answered", "2026-12-20");
  const audit = join(ready.root, "answers-2026-12-20"), { prompts } = JSON.parse(readFileSync(join(audit, "answer-audit.json"), "utf8")), mine = prompts.find(({ prompt }) => prompt === "question number 1 about focus").id;
  change(join(audit, "audit.json"), ({ captures }) => captures.forEach((one) => { one.capturedAt = one.prompt === mine ? "2026-12-18T10:00:00Z" : one.prompt === "p05" ? "2026-12-17T10:00:00Z" : one.capturedAt; }));
  told("answered", "2026-12-18");
  rmSync(at("answers.json"));
  change(at("live.json"), (live) => { live.at = "2026-12-09T09:00:00Z"; });
  told("indexed", "2026-12-20");
  for (const broken of [(index) => { index.canonical = "https://site.example/other/"; }, (index) => { index.canonical = URL_OF; index.crawled = "2026-11-01T09:00:00Z"; }]) {
    change(at("index.json"), broken);
    told("submitted", "2026-12-09");
  }
  rmSync(at("index.json"));
  told("submitted", "2026-12-09");
  change(at("submission.json"), (sent) => { Object.values(sent.sent)[0].at = "2026-12-11T09:00:00Z"; });
  told("submitted", "2026-12-09");
  rmSync(at("submission.json"));
  told("deployed", "2026-12-09");
  rmSync(at("live.json"));
  told("seen", "2026-12-01");
  rmSync(at("staged.json"));
  told(null, null);
});

test("a page that was last seen live in August gives no advice today, whenever its record is worked out again", () => {
  const page = august(ready.root, ready.build), now = new Date(), day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
  held(spawnSync(process.execPath, [TOOL, "report", "--page", page, "--need", "deployed"], { encoding: "utf8" }));
  const answer = advise(ready.root, page, day);
  assert.equal(answer.status, 1, "the report was accepted");
  assert.match(answer.stderr, /FAIL SEO-RPT-010/);
  assert.equal(factsOf(page).day, "2026-08-02");
});
