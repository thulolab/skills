import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const source = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts");
const days = Array.from({ length: 28 }, (_, index) => new Date(Date.UTC(2024, 1, 10 + index)).toISOString().slice(0, 10));
const head = "Top pages,Clicks,Impressions,CTR,Position\n";
const rows = ['https://site.example/plan,0,50,0%,20', 'https://site.example/list,14,"2,400",0.58%,4', "https://site.example/far,3,900,0.3%,20.01", "https://blog.site.example/new,0,49,0%,8", "https://site.example/top,40,400,10%,1.5"];

const withBundle = (work, { lines = rows, dates = days, target, scripts = source } = {}) => {
  const dir = mkdtempSync(join(tmpdir(), "seo-certificate-"));
  const at = (name) => join(dir, name);
  const certify = (...args) => spawnSync(process.execPath, [join(scripts, "certify.mjs"), ...args], { encoding: "utf8" });
  try {
    writeFileSync(at("Pages.csv"), head + lines.join("\n") + "\n");
    writeFileSync(at("Dates.csv"), "Date,Clicks\n" + dates.map((date) => date + ",1").join("\n") + "\n");
    const made = spawnSync("python3", ["-I", join(scripts, "opportunities.py"), at("Pages.csv"), at("Dates.csv"), ...(target ? ["--check-title", target] : [])], { encoding: "utf8" });
    writeFileSync(at("opportunities.json"), made.stdout);
    return work({
      dir, at, made, certify,
      issue: (...args) => certify("issue", "--kind", "opportunities", "--bundle", dir, "--site", "site.example", "--run", "r1", ...args),
      check: (...args) => certify("check", "--bundle", dir, ...args),
      change: (name, edit) => {
        const value = JSON.parse(readFileSync(at(name), "utf8"));
        writeFileSync(at(name), JSON.stringify(edit(value) ?? value));
      },
    });
  } finally {
    rmSync(dir, { recursive: true });
  }
};

const refused = (answer, code, pattern) => {
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  assert.match(answer.stderr, pattern);
};

test("a report made by opportunities.py is certified, rechecked and explained", () => withBundle(({ issue, check, certify, dir, at }) => {
  const issued = issue();
  assert.equal(issued.status, 0, issued.stderr);
  assert.equal(check("--site", "site.example", "--run", "r1", "--kind", "opportunities").status, 0);
  assert.equal(certify("check-all", "--root", dir).status, 0);
  assert.match(certify("explain", "--bundle", dir).stdout, /Not claimed: .*rankings/);
  const certificate = JSON.parse(readFileSync(at("certificate.json"), "utf8"));
  assert.deepEqual(certificate.properties.length, 10);
}));

const corruptions = {
  "a clicked page called a title test": ["SEO-OPP-003", (r) => { r.pages.find((p) => p.clicks === 14).action = "review-title"; }],
  "another class": ["SEO-OPP-001", (r) => { r.pages.find((p) => p.clicks === 3).action = "improve-existing"; }],
  "a low-data page dropped": ["SEO-OPP-004", (r) => { r.pages = r.pages.filter((p) => p.impressions !== 49); }],
  "an eligible page repeated": ["SEO-OPP-004", (r) => { r.pages.unshift(r.pages[0]); }],
  "two classes swapped": ["SEO-OPP-006", (r) => { [r.pages[0], r.pages[1]] = [r.pages[1], r.pages[0]]; }],
  "a changed address": ["SEO-OPP-005", (r) => { r.pages[0].url = "https://site.example/other"; }],
  "a changed count": ["SEO-OPP-005", (r) => { r.pages[1].impressions = 24000; }],
  "a changed period": ["SEO-OPP-009", (r) => { r.start = "2024-02-11"; r.end = "2024-03-09"; }],
};

for (const [name, [property, edit]] of Object.entries(corruptions)) {
  test(`${name} is refused by ${property}, before and after certification`, () => withBundle(({ issue, check, change }) => {
    assert.equal(issue().status, 0);
    change("opportunities.json", edit);
    refused(check(), 1, new RegExp(`FAIL ${property}`));
    refused(issue(), 1, new RegExp(`FAIL ${property}`));
  }));
}

test("edits that keep the rules still make the certificate stale", () => withBundle(({ issue, check, at }) => {
  assert.equal(issue().status, 0);
  writeFileSync(at("opportunities.json"), readFileSync(at("opportunities.json"), "utf8") + "\n");
  refused(check(), 3, /changed after .*output/);
  assert.equal(issue().status, 0);
  writeFileSync(at("Dates.csv"), readFileSync(at("Dates.csv"), "utf8") + "\n");
  refused(check(), 3, /changed after .*inputs/);
}));

test("a hand-made or borrowed certificate does not pass", () => withBundle(({ issue, check, change, at, dir, certify }) => {
  refused(check(), 3, /certificate\.json is missing/);
  refused(certify("check-all", "--root", dir), 3, /certificate\.json is missing/);
  writeFileSync(at("certificate.json"), '{"result":"CERTIFIED"}');
  refused(check(), 4, /unsupported/);
  assert.equal(issue().status, 0);
  refused(check("--site", "other.example"), 3, /belongs to site site\.example/);
  refused(check("--run", "r2"), 3, /belongs to run r1/);
  change("certificate.json", (c) => { c.site = "other.example"; });
  refused(check(), 2, /is not a page of other\.example/);
  assert.equal(issue().status, 0);
  change("certificate.json", (c) => { c.specification.version = 1; });
  refused(check(), 3, /specification/);
  assert.equal(issue().status, 0);
  change("certificate.json", (c) => { c.note = "rankings will rise"; });
  refused(check(), 3, /note/);
  assert.equal(issue().status, 0);
  change("certificate.json", (c) => { c.asOf = "2999-01-01"; });
  refused(check(), 1, /in the future/);
}));

test("title queries certify only the eligible page", () => {
  const target = "https://site.example/plan";
  withBundle(({ issue, check, change }) => {
    assert.equal(issue("--target", target).status, 0);
    assert.equal(check().status, 0);
    change("certificate.json", (c) => { c.target = null; });
    refused(check(), 1, /SEO-OPP-004/);
    refused(issue("--target", "https://site.example/list"), 1, /SEO-OPP-007/);
  }, { target });
});

test("the period must be 28 finished days", () => {
  const broken = { short: days.slice(1), repeated: [...days.slice(1), days[1]], gap: [...days.slice(0, 27), "2024-03-20"] };
  for (const dates of Object.values(broken)) withBundle(({ issue, at }) => {
    writeFileSync(at("opportunities.json"), JSON.stringify({ start: dates[0], end: "2024-03-08", pages: [] }));
    refused(issue(), 1, /SEO-OPP-008/);
  }, { dates });
  withBundle(({ issue }) => {
    refused(issue("--as-of", days[27]), 1, /SEO-OPP-009/);
    assert.equal(issue("--as-of", "2024-03-09").status, 0);
  });
});

test("records the checker cannot read are refused, never guessed", () => withBundle(({ issue, at, made, change }) => {
  const report = made.stdout;
  for (const [text, pattern] of [["", /not JSON|Expecting value/], [report.replace('"start"', '"start": "2024-01-01", "start"'), /repeats a field/], [report.replace("20.0", "NaN"), /NaN/], [report.replace("20.0", "true"), /position/], [report.replace('"clicks": 0', '"clicks": 0.0'), /whole numbers/], [report.replace('"start"', '"note": "x", "start"'), /exactly start, end and pages/]]) {
    writeFileSync(at("opportunities.json"), text);
    refused(issue(), 2, pattern);
  }
  writeFileSync(at("opportunities.json"), report);
  rmSync(at("Dates.csv"));
  refused(issue(), 5, /Dates\.csv is missing/);
}));

test("a position just past 20 is not rounded into a title test", () => withBundle(({ issue, made }) => {
  assert.equal(JSON.parse(made.stdout).pages[0].action, "review-title");
  refused(issue(), 1, /SEO-OPP-005/);
}, { lines: ["https://site.example/edge,0,80,0%,20.00000000000000000001"] }));

const SPELLINGS = ["https://site.example/guide/#prices", "http://site.example/guide/", "https://site.example/guide", "https://SITE.example/guide/", "https://site.example:443/guide/", "https://site.example./guide/", "https://site.example/%67uide/", "https://site.example/a/../guide/", "https://site.example/guide/index.html", "https://site.example/guide/?"];
const PROPERTIES = { "www beside the bare host": ["https://www.site.example/plan", /Data rows 1 and 2 mix site\.example and www\.site\.example, which are two properties/] };
const HEADED = JSON.stringify({ start: days[0], end: days[27], pages: [] });
const split = (other, pattern) => withBundle(({ issue, made, at }) => {
  assert.equal(made.status, 2, made.stdout);
  assert.match(made.stderr, pattern);
  writeFileSync(at("opportunities.json"), HEADED);
  const answer = issue();
  refused(answer, 1, /FAIL SEO-OPP-010/);
  assert.match(answer.stderr, pattern);
}, { lines: ["https://site.example/guide/,900,20000,0%,3.1", `${other},0,120,0%,5.0`] });

for (const other of SPELLINGS) test(`${other} beside https://site.example/guide/ is refused with both rows named`, () => split(other, /Data rows 1 and 2 are one page: https:\/\/site\.example\/guide\/ and [^]*Filter Search Console to these addresses together/));
for (const [name, [other, pattern]] of Object.entries(PROPERTIES)) test(`${name} is refused with both rows named`, () => split(other, pattern));

test("addresses that can hold different pages stay apart", () => withBundle(({ issue, made }) => {
  assert.equal(made.status, 0, made.stderr);
  assert.equal(issue().status, 0);
}, { lines: ["/guide/", "/Guide/", "/guide/?page=2", "/guide/?page=3", "/guide/%2Fprices", "/guide/prices", "/"].map((path) => `https://site.example${path},0,60,0%,5`).concat("https://blog.site.example/guide/,0,60,0%,5") }));

test("counts and positions that the checker cannot read are refused by opportunities.py too", () => {
  for (const line of ["https://site.example/a,0,1_000,0%,5", "https://site.example/a,0,60,0%,1e1", "https://site.example/a,0,\"1,00\",0%,5", "https://site.example/a,-0,60,0%,5", "https://site.example/a,0,60,0%, 5"]) withBundle(({ made, issue }) => {
    assert.equal(made.status, 2, line + made.stdout);
    assert.match(made.stderr, /must be plain numbers for https:\/\/site\.example\/a/);
    assert.notEqual(issue().status, 0);
  }, { lines: [line] });
});

test("random exports from the real producer are all certified", () => {
  let seed = 20270101;
  const pick = (limit) => (seed = (seed * 48271) % 2147483647) % limit;
  for (let round = 0; round < 12; round += 1) {
    const lines = Array.from({ length: 1 + pick(60) }, (_, index) => {
      const impressions = [0, 1, 49, 50, 51, pick(5000)][pick(6)];
      const clicks = pick(2) ? 0 : pick(impressions + 1);
      const place = ["1", "3.99", "4", "4.01", "19.99", "20", "20.01", (1 + pick(9000) / 100).toFixed(2)][pick(8)];
      return `https://site.example/p${index},${clicks},${impressions},0%,${place}`;
    });
    withBundle(({ issue, made }) => {
      const answer = issue();
      assert.equal(answer.status, 0, answer.stderr + made.stderr + lines.join("\n"));
    }, { lines });
  }
});

test("a changed checker or a missing one is refused", () => {
  const copy = mkdtempSync(join(tmpdir(), "seo-tampered-"));
  const scripts = join(copy, "scripts");
  try {
    cpSync(source, scripts, { recursive: true });
    withBundle(({ issue, check }) => {
      assert.equal(issue().status, 0);
      const kernel = join(scripts, "assurance/kernel/opportunities/OpportunityPolicy.py");
      const text = readFileSync(kernel, "utf8");
      writeFileSync(kernel, text.replace("(50)", "(40)"));
      assert.notEqual(readFileSync(kernel, "utf8"), text);
      refused(check(), 4, /OpportunityPolicy\.py is not the released checker file/);
      rmSync(kernel);
      refused(issue(), 4, /OpportunityPolicy\.py/);
    }, { scripts });
  } finally {
    rmSync(copy, { recursive: true });
  }
});
