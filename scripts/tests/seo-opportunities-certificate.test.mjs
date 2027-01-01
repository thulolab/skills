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
  assert.deepEqual(certificate.properties.length, 12);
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

const only = (made) => JSON.parse(made.stdout).pages;

test("a position just past 20 is not rounded into a title test", () => withBundle(({ issue, made, change }) => {
  const [page] = only(made);
  assert.deepEqual([page.action, page.position, page.positionExact], ["inspect-intent", 20, "2000000000000000000001/100000000000000000000"]);
  assert.equal(issue().status, 0);
  change("opportunities.json", (r) => { r.pages[0].action = "review-title"; });
  refused(issue(), 1, /SEO-OPP-003/);
  change("opportunities.json", (r) => { delete r.pages[0].positionExact; });
  refused(issue(), 1, /SEO-OPP-005/);
  change("opportunities.json", (r) => { r.pages[0].positionExact = "21/1"; });
  refused(issue(), 2, /position 20 is not the plain number for 21\/1/);
}, { lines: ["https://site.example/edge,0,80,0%,20.00000000000000000001"] }));

const GUIDE = "https://site.example/guide/";
const SPELLINGS = ["https://site.example/guide/#prices", "http://site.example/guide/", "https://site.example/guide", "https://SITE.example/guide/", "https://site.example:443/guide/", "https://site.example./guide/", "https://site.example/%67uide/", "https://site.example/a/../guide/", "https://site.example/guide/index.html", "https://site.example/guide/?"];

for (const other of SPELLINGS) test(`${other} beside ${GUIDE} is one page with the sums of both rows`, () => {
  const lines = [`${GUIDE},900,20000,0%,3.1`, `${other},0,120,0%,5.0`];
  withBundle(({ issue, made }) => {
    assert.equal(made.status, 0, made.stderr);
    assert.deepEqual(only(made), [{ url: GUIDE, addresses: [GUIDE, other], clicks: 900, impressions: 20120, position: 1565 / 503, positionExact: "1565/503", action: "inspect-intent" }]);
    const answer = issue();
    assert.equal(answer.status, 0, answer.stderr);
    refused(issue("--target", other), 1, /SEO-OPP-007/);
  }, { lines });
  for (const target of [GUIDE, other]) withBundle(({ made }) => refused(made, 1, /Hold title experiment/), { lines, target });
});

test("the row carries the first address of the page without its jump link", () => withBundle(({ issue, made }) => {
  assert.deepEqual(only(made).map(({ url, addresses }) => [url, addresses]), [["https://site.example/guide", ["https://site.example/guide#a", GUIDE, `${GUIDE}#b`]], ["https://site.example/alone/", ["https://site.example/alone/#c"]]]);
  assert.equal(issue().status, 0);
}, { lines: ["https://site.example/guide#a,1,90,0%,5", "https://site.example/alone/#c,1,60,0%,5", `${GUIDE},0,0,0%,9`, `${GUIDE}#b,0,9,0%,7`] }));

test("a page is judged on its sums, on both sides of every limit", () => {
  const judged = { "0,30,0%,5 0,20,0%,7": ["review-title", 5.8], "0,30,0%,5 0,19,0%,7": ["low-data", 283 / 49], "0,100,0%,19 0,100,0%,21": ["review-title", 20], "0,100,0%,19 0,101,0%,21": ["inspect-intent", 4021 / 201], "0,999999999999999,0%,20 0,1,0%,20.01": ["inspect-intent", 20], "0,500,0%,3 1,500,0%,5": ["improve-existing", 4], "0,0,0%,5 0,0,0%,9": ["low-data", 5] };
  for (const [parts, [action, position]] of Object.entries(judged)) withBundle(({ issue, made }) => {
    assert.deepEqual(only(made).map((page) => [page.action, page.position]), [[action, position]], parts);
    const answer = issue();
    assert.equal(answer.status, 0, parts + answer.stderr);
  }, { lines: parts.split(" ").map((numbers, index) => `${GUIDE}#${index},${numbers}`) });
});

test("a title test on a page without clicks opens under its plain address", () => withBundle(({ issue, made }) => {
  assert.deepEqual(only(made).map(({ url, action, impressions }) => [url, action, impressions]), [[GUIDE, "review-title", 70]]);
  assert.equal(issue("--target", GUIDE).status, 0);
}, { lines: [`${GUIDE}#a,0,40,0%,5`, `${GUIDE},0,30,0%,8`, "https://site.example/other,9,800,1%,6"], target: GUIDE }));

test("the listed address is named when a title is asked for under another one", () => withBundle(({ made }) => {
  refused(made, 1, /Hold title experiment: https:\/\/site\.example\/guide\/#b is listed as https:\/\/site\.example\/guide\//);
}, { lines: [`${GUIDE},0,80,0%,5`, `${GUIDE}#b,0,10,0%,5`], target: `${GUIDE}#b` }));

const unjoined = {
  "an address left out": ["SEO-OPP-005", (page) => { page.addresses.pop(); }],
  "the clicks of the first address only": ["SEO-OPP-005", (page) => { page.clicks = 0; }],
  "the position of the first address": ["SEO-OPP-005", (page) => { page.position = 3; }],
  "the plain mean of the positions": ["SEO-OPP-005", (page) => { page.position = 6; }],
  "the class of the first address": ["SEO-OPP-003", (page) => { page.action = "review-title"; }],
  "the address of the jump link": ["SEO-OPP-005", (page) => { page.url = `${GUIDE}#prices`; }],
  "no word about the added addresses": ["SEO-OPP-005", (page) => { delete page.addresses; }],
};
for (const [name, [property, edit]] of Object.entries(unjoined)) test(`${name} is refused by ${property}`, () => withBundle(({ issue, made, change }) => {
  assert.deepEqual(only(made).find(({ url }) => url === GUIDE), { url: GUIDE, addresses: [GUIDE, `${GUIDE}#prices`], clicks: 4, impressions: 300, position: 7, action: "improve-existing" });
  assert.equal(issue().status, 0);
  change("opportunities.json", (r) => { edit(r.pages.find(({ url }) => url === GUIDE)); });
  refused(issue(), 1, new RegExp(`FAIL ${property}`));
}, { lines: [`${GUIDE},0,100,0%,3`, `${GUIDE}#prices,4,200,0%,9`, "https://site.example/plan,0,50,0%,20"] }));

test("a list of an older release passes where each page had one address, and is refused where one was split", () => {
  withBundle(({ issue, change }) => {
    change("opportunities.json", (r) => { r.pages = r.pages.map(({ addresses, ...page }) => page); });
    assert.equal(issue().status, 0);
  });
  withBundle(({ issue, change }) => {
    change("opportunities.json", (r) => { r.pages = [{ url: `${GUIDE}#prices`, clicks: 0, impressions: 120, position: 5, action: "review-title" }, { url: GUIDE, clicks: 900, impressions: 20000, position: 3.1, action: "inspect-intent" }]; });
    refused(issue(), 1, /FAIL SEO-OPP-005[^]*rows of one page are added up[^]*opportunities\.py/);
  }, { lines: [`${GUIDE},900,20000,0%,3.1`, `${GUIDE}#prices,0,120,0%,5.0`] });
});

test("www beside the bare host is refused with both rows named", () => withBundle(({ issue, made, at }) => {
  const pattern = /Data rows 1 and 2 mix site\.example and www\.site\.example, which are two properties/;
  refused(made, 2, pattern);
  writeFileSync(at("opportunities.json"), JSON.stringify({ start: days[0], end: days[27], pages: [] }));
  const answer = issue();
  refused(answer, 1, /FAIL SEO-OPP-010/);
  assert.match(answer.stderr, pattern);
}, { lines: [`${GUIDE},900,20000,0%,3.1`, "https://www.site.example/plan,0,120,0%,5.0"] }));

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

test("random exports with split pages are all certified, and no row, click or impression is lost", () => {
  let seed = 20270101;
  const pick = (limit) => (seed = (seed * 48271) % 2147483647) % limit;
  const total = (list, at) => list.reduce((sum, one) => sum + one[at], 0);
  for (let round = 0; round < 12; round += 1) {
    const rows = Array.from({ length: 1 + pick(60) }, (_, index) => {
      const impressions = [0, 1, 49, 50, 51, pick(5000)][pick(6)];
      const clicks = pick(2) ? 0 : pick(impressions + 1);
      const place = ["1", "3.99", "4", "4.01", "19.99", "20", "20.01", (1 + pick(9000) / 100).toFixed(2)][pick(8)];
      const page = pick(2) ? index : pick(index + 1), spelled = ["", "/", "?"][pick(3)];
      return { page, clicks, impressions, line: `https://site.example/p${page}${page === index ? "" : `${spelled}#part${index}`},${clicks},${impressions},0%,${place}` };
    });
    withBundle(({ issue, made }) => {
      const answer = issue(), pages = only(made);
      assert.equal(answer.status, 0, answer.stderr + made.stderr + rows.map(({ line }) => line).join("\n"));
      assert.deepEqual([pages.length, pages.flatMap(({ addresses }) => addresses).length], [new Set(rows.map(({ page }) => page)).size, rows.length]);
      for (const sum of ["clicks", "impressions"]) assert.equal(total(pages, sum), total(rows, sum));
    }, { lines: rows.map(({ line }) => line) });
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
