import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addDays, certifier, change, inFolder, source, writeTitleTest } from "./seo-bundles.mjs";

const url = "https://site.example/plan";

const withTest = (work, options = {}) => inFolder((dir) => {
  const certify = certifier(options.scripts);
  const plan = writeTitleTest(dir, { url, ...options });
  return work({
    dir, plan, certify,
    at: (name) => join(dir, name),
    issue: (...more) => certify("issue", "--kind", "experiment", "--bundle", dir, "--site", "site.example", "--run", "r1", ...more),
    check: () => certify("check", "--bundle", dir, "--kind", "experiment"),
  });
});

const refused = (answer, code, pattern) => {
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  assert.match(answer.stderr, pattern);
};

test("a title test on an eligible page is certified, rechecked and explained", () => withTest(({ dir, plan, certify, issue, check }) => {
  assert.equal(plan.certifyList().status, 0);
  const issued = issue();
  assert.equal(issued.status, 0, issued.stderr);
  assert.equal(check().status, 0);
  assert.equal(certify("check-all", "--root", dir).status, 0);
  assert.match(certify("explain", "--bundle", dir).stdout, /2024-02-10 to 2024-03-08 against the 28 days from 2024-03-12, reviewed on 2024-04-09/);
}));

test("a list nobody certified, or one changed since, opens no title test", () => withTest(({ at, plan, issue, check }) => {
  refused(issue(), 3, /FAIL SEO-EXP-002[\s\S]*certificate\.json is missing/);
  assert.equal(plan.certifyList().status, 0);
  assert.equal(issue().status, 0);
  const list = at("baseline/opportunities.json"), text = readFileSync(list, "utf8");
  writeFileSync(list, text + "\n");
  refused(check(), 3, /FAIL SEO-EXP-002[\s\S]*output/);
  writeFileSync(list, text.replace('"clicks": 9', '"clicks": 8'));
  refused(check(), 1, /FAIL SEO-EXP-002[\s\S]*SEO-OPP-005/);
  writeFileSync(list, text);
  assert.equal(check().status, 0);
  rmSync(at("baseline/certificate.json"));
  refused(check(), 3, /FAIL SEO-EXP-002/);
}));

test("a list certified for another site opens no title test", () => withTest(({ plan, certify, dir }) => {
  assert.equal(plan.certifyList().status, 0);
  refused(certify("issue", "--kind", "experiment", "--bundle", dir, "--site", "other.example", "--run", "r1"), 3, /FAIL SEO-EXP-002[\s\S]*belongs to site site\.example/);
}));

test("a list narrowed to the page opens its title test", () => withTest(({ at, certify, issue, check }) => {
  change(at("baseline/opportunities.json"), (list) => { list.pages = list.pages.filter((page) => page.url === url); });
  const made = certify("issue", "--kind", "opportunities", "--bundle", at("baseline"), "--site", "site.example", "--run", "b", "--target", url);
  assert.equal(made.status, 0, made.stderr);
  assert.equal(issue().status, 0);
  assert.equal(check().status, 0);
}));

const split = (at, clicks) => {
  writeFileSync(at("baseline/Pages.csv"), `Top pages,Clicks,Impressions,Position\n${url},0,77,12\n${url}/#prices,${clicks},40,5\n`);
  writeFileSync(at("baseline/opportunities.json"), spawnSync("python3", ["-I", join(source, "opportunities.py"), at("baseline/Pages.csv"), at("baseline/Dates.csv")], { encoding: "utf8" }).stdout);
};

test("a click under another address of the page closes its title test, and none under any opens it under the listed address", () => withTest(({ at, plan, issue }) => {
  split(at, 3);
  assert.equal(plan.certifyList().status, 0);
  refused(issue(), 1, /FAIL SEO-EXP-001/);
  split(at, 0);
  assert.equal(plan.certifyList().status, 0);
  const issued = issue();
  assert.equal(issued.status, 0, issued.stderr);
  change(at("experiment.json"), (e) => { e.url = `${url}/#prices`; });
  refused(issue(), 1, /FAIL SEO-EXP-001/);
}));

const corruptions = {
  "a page with clicks": ["SEO-EXP-001", (e) => { e.url = "https://site.example/other"; }],
  "a page outside the list": ["SEO-EXP-001", (e) => { e.url = "https://site.example/new"; }],
  "a longer baseline than the list covers": ["SEO-EXP-003", (e) => { e.baseline.start = "2024-02-09"; }],
  "a change inside the baseline": ["SEO-EXP-003", (e) => { e.start = "2024-03-08"; }],
  "a change 11 days after the baseline": ["SEO-EXP-004", (e) => { e.start = "2024-03-19"; e.review = "2024-04-30"; }],
  "a review a day early": ["SEO-EXP-005", (e) => { e.review = "2024-04-08"; }],
  "a review before the change": ["SEO-EXP-005", (e) => { e.review = "2024-03-01"; }],
  "another measure": ["SEO-EXP-007", (e) => { e.metric = "shares"; }],
};

for (const [name, [property, edit]] of Object.entries(corruptions)) {
  test(`${name} is refused by ${property}, before and after certification`, () => withTest(({ at, plan, issue, check }) => {
    assert.equal(plan.certifyList().status, 0);
    assert.equal(issue().status, 0);
    change(at("experiment.json"), edit);
    refused(check(), 1, new RegExp(`FAIL ${property}`));
    refused(issue(), 1, new RegExp(`FAIL ${property}`));
  }));
}

test("a later review is a new record, and an unreadable one is refused", () => withTest(({ at, plan, issue, check }) => {
  assert.equal(plan.certifyList().status, 0);
  assert.equal(issue().status, 0);
  change(at("experiment.json"), (e) => { e.review = "2024-05-01"; });
  refused(check(), 3, /FAIL certificate of SEO-EXP\n.*output/);
  assert.equal(issue().status, 0);
  for (const edit of [(e) => { e.action = "refresh"; }, (e) => { e.start = "2024-02-30"; }, (e) => { delete e.metric; }, (e) => { e.baseline = "last month"; }, (e) => { e.note = "x"; }]) {
    const before = readFileSync(at("experiment.json"), "utf8");
    change(at("experiment.json"), edit);
    refused(issue(), 2, /FAIL record/);
    writeFileSync(at("experiment.json"), before);
  }
}));

test("an opportunities.py that lets a clicked page through cannot open its title test", () => inFolder((home) => {
  const scripts = join(home, "scripts"), producer = join(scripts, "opportunities.py"), honest = "clicks == 0 and position <= 20";
  cpSync(source, scripts, { recursive: true });
  const text = readFileSync(producer, "utf8");
  assert.equal(text.split(honest).length, 2);
  writeFileSync(producer, text.replace(honest, "position <= 20"));
  withTest(({ plan, issue }) => {
    refused(plan.certifyList(), 1, /SEO-OPP-003/);
    refused(issue(), 3, /SEO-EXP-002/);
  }, { scripts, clicks: 3 });
}));

test("random plans are certified exactly when every date keeps its rule", () => {
  let seed = 20270127;
  const pick = (limit) => (seed = (seed * 48271) % 2147483647) % limit;
  const seen = new Set();
  for (let round = 0; round < 14; round += 1) {
    const clicks = pick(4) ? 0 : 1 + pick(5), gap = pick(13) - 1, wait = 26 + pick(6);
    withTest(({ at, plan, issue }) => {
      assert.equal(plan.certifyList().status, 0);
      change(at("experiment.json"), (e) => { e.review = addDays(plan.start, wait); });
      const sound = clicks === 0 && gap >= 1 && gap <= 10 && wait >= 28;
      const answer = issue();
      assert.equal(answer.status, sound ? 0 : 1, `${clicks} clicks, gap ${gap}, review after ${wait}: ${answer.stderr}`);
      seen.add(sound);
    }, { clicks, gap, first: addDays("2024-01-01", pick(400)) });
  }
  assert.equal(seen.size, 2);
});
