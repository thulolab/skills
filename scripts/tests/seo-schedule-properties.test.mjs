import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { allCases } from "../../verification/seo/correspondence/schedule-cases.mjs";
import { runWithInput } from "../with-input.mjs";
import { change, certifier, inFolder, source } from "./seo-bundles.mjs";

const root = join(import.meta.dirname, "../..");
const kit = join(root, "skills/growth/thulolab-website/assets/kit");
const rules = join(kit, "scripts/lib/release-plan.ts");
const kernel = join(source, "assurance/kernel");
const cases = allCases();
const proved = runWithInput("python3", ["-I", join(root, "verification/seo/correspondence/decide-schedule.py"), join(kernel, "runtime"), join(kernel, "schedule")], cases.map((one) => JSON.stringify(one)).join("\n") + "\n");
const answers = proved.stdout.trim().split("\n").map((line) => JSON.parse(line).judged);
const unlike = (judge) => cases.findIndex(({ q, m, entries }, i) => (judge(q, m, entries)?.rule ?? null) !== answers[i]);

test("the kit and the shipped checker give one verdict on every case, and every rule is reached", async () => {
  assert.equal(proved.status, 0, proved.stderr);
  assert.equal(answers.length, cases.length);
  const { judge } = await import(pathToFileURL(rules).href), at = unlike(judge);
  assert.equal(at, -1, at === -1 ? "" : JSON.stringify({ ...cases[at], proved: answers[at] }));
  assert.deepEqual([...new Set(answers.map((rule) => rule ?? "Accepted"))].sort(), ["Accepted", "AlternatesAgree", "AlternatesKnown", "DayLimit", "DaysRight", "EachOnce", "LimitsPositive", "MoveValid", "OrderKept", "PagesDistinct", "Together", "WeekLimit"]);
});

const faults = {
  "a limit of 0 is taken": ["(value as number) >= 1", "(value as number) >= 0"],
  "a start today is taken": ["first(m) > q.today", "first(m) >= q.today"],
  "a shift of 0 days is taken": ["m.days !== 0 && ", ""],
  "two articles share an address": ["?? repeated(q.articles.map((a) => a.path))", ""],
  "one-sided translations pass": ["(scoped(m, a) || scoped(m, b)) && nameKey(a)", "scoped(m, a) && scoped(m, b) && nameKey(a)"],
  "a missing translation passes": ["!byPath.has(name) && !routes.has(name)", "false"],
  "a page is left out": ["Math.max(moved.length, entries.length)", "Math.min(moved.length, entries.length)"],
  "a page before the first day": ["entries[i].day >= m.from && ", ""],
  "translations on two days": ["groupDay.get(one.names)!.day !== one.day", "false"],
  "a moved page passes one that stays": ["one.day < latest.day", "false"],
  "dates already set are not counted": ["new Calendar([...before, ...landed])", "new Calendar(landed)"],
  "one page too many a day": ["&& pages.length > q.perDay", "&& pages.length > q.perDay + 1"],
  "one article too many a week": ["groups.size > q.perWeek", "groups.size > q.perWeek + 1"],
  "weeks that start on Sunday": ["Math.floor((day - 1) / 7)", "Math.floor(day / 7)"],
};
for (const [name, [find, replace]] of Object.entries(faults)) {
  test("planted fault: " + name, async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "seo-plan-")), text = readFileSync(rules, "utf8"), path = join(dir, "release-plan.ts");
    t.after(() => rmSync(dir, { recursive: true }));
    assert.equal(text.split(find).length, 2, "the planted fault must fit exactly one place");
    writeFileSync(path, text.replace(find, () => replace));
    assert.notEqual(unlike((await import(pathToFileURL(path).href)).judge), -1, "no case tells the fault from the proved rule");
  });
}

const article = (path, published = "queue", alternates = []) => ({ file: "content" + path.slice(0, -1) + ".md", path, alternates, published });
const plan = (articles, dates) => ({
  "articles.json": { articles, routes: ["/"], per_day: 2, per_week: 1 },
  "release-plan.json": { action: "schedule", from: "2026-12-07", days: null, dates: articles.filter(({ published }) => published === "queue").map(({ file, path }, i) => ({ file, path, published: dates[i] })) },
});
const pair = [article("/a/", "queue", ["/es/a/"]), article("/es/a/", "queue", ["/a/"])];
const sound = () => plan([...structuredClone(pair), article("/b/"), article("/out/", "2026-11-30")], ["2026-12-07", "2026-12-07", "2026-12-14"]);
const issued = (files) => inFolder((dir) => {
  for (const [name, value] of Object.entries(files)) writeFileSync(join(dir, name), JSON.stringify(value));
  const answer = certifier()("issue", "--kind", "schedule", "--bundle", dir, "--site", "site.example", "--run", "one", "--as-of", "2026-12-01");
  return { code: answer.status, out: answer.stdout + answer.stderr };
});

test("a sound plan gets a certificate", () => assert.equal(issued(sound()).code, 0));

const refused = {
  "an oversized group": ["SEO-SCH-003", (p) => { p["articles.json"].per_day = 1; }],
  "a limit of 0": ["SEO-SCH-003", (p) => { p["articles.json"].per_week = 0; }],
  "a broken translation link": ["SEO-SCH-006", (p) => { p["articles.json"].articles[1].alternates = []; }],
  "a translation that does not exist": ["SEO-SCH-006", (p) => { p["articles.json"].articles[2].alternates = ["/es/b/"]; }],
  "translations on two days": ["SEO-SCH-005", (p) => { p["release-plan.json"].dates[1].published = "2026-12-08"; }],
  "a page listed twice": ["SEO-SCH-001", (p) => { p["articles.json"].articles.push(article("/b/", "2026-10-01")); }],
  "a page dated twice": ["SEO-SCH-001", (p) => { p["release-plan.json"].dates.push(p["release-plan.json"].dates[2]); }],
  "a page that was not waiting": ["SEO-SCH-001", (p) => { p["release-plan.json"].dates[2] = { file: "content/out.md", path: "/out/", published: "2026-12-14" }; }],
  "two articles in one week": ["SEO-SCH-004", (p) => { p["release-plan.json"].dates[2].published = "2026-12-13"; }],
  "a full week that was there before": ["SEO-SCH-004", (p) => { p["articles.json"].articles.push(article("/c/", "2027-01-05"), article("/d/", "2027-01-06")); }],
  "a plan that starts today": ["SEO-SCH-002", (p) => { p["release-plan.json"].from = "2026-12-01"; }],
  "a date before the plan starts": ["SEO-SCH-002", (p) => { p["release-plan.json"].dates[2].published = "2026-12-02"; }],
};
for (const [name, [property, spoil]] of Object.entries(refused)) {
  test("no certificate: " + name, () => {
    const files = sound();
    spoil(files);
    const answer = issued(files);
    assert.equal(answer.code, 1, answer.out);
    assert.match(answer.out, new RegExp("FAIL " + property));
  });
}

test("a day that does not exist, a limit that is not whole and an unknown field are malformed", () => {
  for (const spoil of [(p) => { p["release-plan.json"].dates[2].published = "2026-02-30"; }, (p) => { p["articles.json"].per_day = 1.5; }, (p) => { p["articles.json"].note = "x"; }, (p) => { p["release-plan.json"].days = 3; }]) {
    const files = sound();
    spoil(files);
    assert.equal(issued(files).code, 2);
  }
});

const post = ({ path, published, alternates = "" }) => `---\ntitle: T\npath: ${path}\npublished: ${published}\n${alternates && `alternates: ${alternates}\n`}---\nBody\n`;
const inSite = (articles, work) => inFolder((dir) => {
  for (const [name, one] of Object.entries(articles)) {
    mkdirSync(dirname(join(dir, "content", name)), { recursive: true });
    writeFileSync(join(dir, "content", name), post(one));
  }
  for (const name of ["site", "scripts"]) cpSync(join(kit, name), join(dir, name), { recursive: true });
  cpSync(join(kit, "tests/kit/site.config.json"), join(dir, "site.config.json"));
  const texts = () => Object.keys(articles).map((name) => readFileSync(join(dir, "content", name), "utf8"));
  const run = (script, args, skill = join(source, "..")) => spawnSync(process.execPath, [join(dir, "scripts", script), ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, THULOLAB_SEO_DIR: skill } });
  const bundles = () => existsSync(join(dir, "seo/schedules")) ? readdirSync(join(dir, "seo/schedules")).map((name) => join(dir, "seo/schedules", name)) : [];
  return work({ dir, texts, run, bundles });
});
const waiting = { "a.md": { path: "/a/", published: "queue", alternates: "es=/es/a/" }, "a-es.md": { path: "/es/a/", published: "queue", alternates: "en=/a/" }, "b.md": { path: "/b/", published: "queue" } };

test("schedule.ts and shift-release.ts write only certified dates, and the certificate fails once it is edited", () => inSite(waiting, ({ texts, run, bundles }) => {
  const dated = run("schedule.ts", ["--from", "2098-01-06"]);
  assert.equal(dated.status, 0, dated.stderr);
  assert.ok(texts().every((text) => text.includes("published: 2098-01-06")));
  const moved = run("shift-release.ts", ["--from", "2098-01-06", "--days", "7"]);
  assert.equal(moved.status, 0, moved.stderr);
  assert.ok(texts().every((text) => text.includes("published: 2098-01-13")));
  assert.equal(bundles().length, 2);
  for (const bundle of bundles()) assert.equal(certifier()("check", "--kind", "schedule", "--bundle", bundle).status, 0);
  change(join(bundles()[0], "release-plan.json"), (value) => { value.dates[0].published = "2098-01-07"; });
  assert.notEqual(certifier()("check", "--bundle", bundles()[0]).status, 0);
}));

test("without a certificate no article changes and no plan is kept", () => inSite(waiting, ({ dir, texts, run, bundles }) => {
  const before = texts(), liar = join(dir, "liar");
  mkdirSync(join(liar, "scripts"), { recursive: true });
  writeFileSync(join(liar, "scripts/certify.mjs"), 'console.error("FAIL planted"); process.exitCode = 1;');
  for (const [skill, message] of [[liar, /FAIL planted/], [join(dir, "nowhere"), /thulolab-seo with scripts\/certify\.mjs is not in/]]) {
    const answer = run("schedule.ts", ["--from", "2098-01-06"], skill);
    assert.equal(answer.status, 1);
    assert.match(answer.stderr, message);
    assert.deepEqual(texts(), before);
    assert.deepEqual(bundles(), []);
  }
}));

test("a site of 2,000 articles is certified in time", () => {
  const dated = Array.from({ length: 1600 }, (_, i) => article(`/p${i}/`, `20${String(10 + Math.floor(i / 300)).padStart(2, "0")}-01-01`)), queued = Array.from({ length: 400 }, (_, i) => article(`/q${i}/`));
  const files = plan([...dated, ...queued], queued.map((_, i) => new Date(Date.parse("2026-12-07") + i * 7 * 86400000).toISOString().slice(0, 10)));
  const answer = issued(files);
  assert.equal(answer.code, 0, answer.out);
});
