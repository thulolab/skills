import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { certifier, change, inFolder, source, writeOutlook } from "./seo-bundles.mjs";

const csv = "Category: All categories\n\nMonth,Spike,\"Routine, US\",Silent\n2023-12,20,20,0\n2024-01,20,30,80\n2024-12,20,20,<1\n2025-01,100,25,80\n2025-12,20,20,0\n2026-01,20,19,80\n2026-12,90,1,1\n";
const asOf = "2026-12-26";

const withOutlook = (work, { text = csv, day = asOf, scripts = source } = {}) => inFolder((dir) => {
  writeOutlook(dir, text, day, scripts);
  const certify = certifier(scripts);
  return work({
    dir, certify,
    at: (name) => join(dir, name),
    issue: (when = day) => certify("issue", "--kind", "outlook", "--bundle", dir, "--site", "site.example", "--run", "r1", "--as-of", when),
    check: () => certify("check", "--bundle", dir, "--kind", "outlook"),
  });
});

const refused = (answer, code, pattern) => {
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  assert.match(answer.stderr, pattern);
};

test("an outlook made by next-month.py is certified, rechecked and explained", () => withOutlook(({ dir, at, issue, check, certify }) => {
  const issued = issue();
  assert.equal(issued.status, 0, issued.stderr);
  assert.equal(check().status, 0);
  assert.match(certify("explain", "--bundle", dir).stdout, /3 series for 2027-01[\s\S]*Not claimed: how many people will search/);
  const certificate = JSON.parse(readFileSync(at("certificate.json"), "utf8"));
  assert.deepEqual([certificate.kind, certificate.properties.length], ["seo.outlook", 10]);
}));

const named = (outlook, name) => outlook.results.find((row) => row.series === name);
const corruptions = {
  "a one-off spike called a candidate": ["SEO-FC-006", (o) => { named(o, "Spike").status = "candidate"; }],
  "a silent month called a candidate": ["SEO-FC-006", (o) => { named(o, "Silent").status = "candidate"; }],
  "a candidate called hold": ["SEO-FC-006", (o) => { named(o, "Routine, US").status = "hold"; }],
  "one more rise": ["SEO-FC-006", (o) => { named(o, "Routine, US").hits = 3; }],
  "another target month": ["SEO-FC-001", (o) => { o.target = "2027-02"; }],
  "another as-of date": ["SEO-FC-001", (o) => { o.as_of = "2026-12-25"; }],
  "a changed reading": ["SEO-FC-005", (o) => { named(o, "Spike").history[0].after = 30; }],
  "a changed lift": ["SEO-FC-005", (o) => { named(o, "Spike").history[0].lift_points = 0.5; }],
  "a history from another year": ["SEO-FC-005", (o) => { named(o, "Spike").history[0].year = 2023; }],
  "a missing year hidden": ["SEO-FC-005", (o) => { named(o, "Silent").missing_years.pop(); }],
  "a changed median lift": ["SEO-FC-010", (o) => { named(o, "Spike").median_lift = 0.5; }],
  "a dropped series": ["SEO-FC-007", (o) => { o.results.pop(); }],
  "a repeated series": ["SEO-FC-007", (o) => { o.results.push(o.results[0]); }],
  "an invented series": ["SEO-FC-007", (o) => { o.results[0].series = "Other"; }],
  "a hold listed first": ["SEO-FC-009", (o) => { o.results.reverse(); }],
};

for (const [name, [property, edit]] of Object.entries(corruptions)) {
  test(`${name} is refused by ${property}, before and after certification`, () => withOutlook(({ at, issue, check }) => {
    assert.equal(issue().status, 0);
    change(at("outlook.json"), edit);
    refused(check(), 1, new RegExp(`FAIL ${property}`));
    refused(issue(), 1, new RegExp(`FAIL ${property}`));
  }));
}

test("a changed export, an old date and a borrowed certificate do not pass", () => withOutlook(({ dir, at, issue, check, certify }) => {
  assert.equal(issue().status, 0);
  writeFileSync(at("multiTimeline.csv"), csv + "2027-01,1,99,20\n");
  refused(check(), 3, /FAIL certificate of SEO-FC\n.*inputs/);
  writeFileSync(at("multiTimeline.csv"), csv.replace("2025-01,100,25", "2025-01,100,24"));
  refused(check(), 1, /SEO-FC-00[56]/);
  writeFileSync(at("multiTimeline.csv"), csv);
  refused(issue("2026-12-27"), 1, /SEO-FC-001[\s\S]*outlook's own date/);
  refused(issue("2999-01-01"), 1, /SEO-FC-001[\s\S]*in the future/);
  assert.equal(issue().status, 0);
  refused(certify("check", "--bundle", dir, "--kind", "opportunities"), 3, /certificate is for seo\.outlook/);
  refused(certify("issue", "--kind", "outlook", "--bundle", dir, "--site", "site.example", "--run", "r1", "--as-of", asOf, "--target", "x"), 2, /takes no --target/);
}));

test("exports the rule cannot use are refused, whatever the outlook says", () => withOutlook(({ at, issue }) => {
  const broken = { "2024-01,20": "2024-01,120", "2024-01,": "2023-12,", "Spike,": '"Routine, US",' };
  for (const [find, replace] of Object.entries(broken)) {
    writeFileSync(at("multiTimeline.csv"), csv.replace(find, replace));
    refused(issue(), 1, /SEO-FC-008/);
  }
  const daily = ["Week,a", ...["01", "02", "03", "04"].map((day) => `2026-01-${day},50`)].join("\n");
  writeFileSync(at("multiTimeline.csv"), daily);
  refused(issue(), 1, /SEO-FC-008/);
  for (const text of [csv.replace("2024-01,20", "2024-01,many"), csv.replace("2024-01", "2024-13"), csv + "2027-02,1\n", "Day,a\n"]) {
    writeFileSync(at("multiTimeline.csv"), text);
    refused(issue(), 2, /FAIL record/);
  }
}));

test("an outlook the checker cannot read is refused, never guessed", () => withOutlook(({ at, issue }) => {
  const text = readFileSync(at("outlook.json"), "utf8");
  for (const [find, replace] of [['"hits": 2', '"hits": 2.0'], ['"hits": 2', '"hits": true'], ['"before": 20', '"before": NaN'], ['"before": 20', '"before": "20"'], ['"target"', '"target": "2027-01", "target"'], ['"source": "Google Trends CSV"', '"source": "a guess"'], ['"as_of"', '"note": 1, "as_of"']]) {
    assert.ok(text.includes(find));
    writeFileSync(at("outlook.json"), text.replace(find, () => replace));
    refused(issue(), 2, /FAIL record/);
  }
}));

const faults = {
  "no change": ["", "", 0],
  "this month instead of next": ["days=32)", "days=0)", "SEO-FC-001"],
  "two years enough": ["len(pairs) < 3 else", "len(pairs) < 2 else", "SEO-FC-006"],
  "one rise enough": ["hits >= 2 else", "hits >= 1 else", "SEO-FC-006"],
  "a rise of 4 points": ["b-a >= 5", "b-a >= 4", "SEO-FC-006"],
  "a rise of any size": ["b >= 1.2*a", "True", "SEO-FC-006"],
  "zeros read as numbers": ['("", "<1", "0")', '("", "<1")', "SEO-FC-006", ["[1-9][0-9]?|100", "[0-9]+"]],
  "the year before last twice": ["(3, 2, 1)", "(3, 2, 2)", "SEO-FC-005"],
  "means instead of medians": ["a, b = statistics.median(before), statistics.median(after)", "a, b = statistics.mean(before), statistics.median(after)", "SEO-FC-005"],
  "series without enough history left out": ["for label, data in series.items()]", 'for label, data in series.items() if label != "Silent"]', "SEO-FC-007"],
  "holds first": ['row["status"] != "candidate"', 'row["status"] == "candidate"', "SEO-FC-009"],
};

const weekly = () => {
  const weeks = Array.from({ length: 165 }, (_, index) => new Date(Date.UTC(2023, 10, 5 + 7 * index)).toISOString().slice(0, 10));
  const values = { 12: [20, 20, 21, 60, 20], "01": [30, 30, 31, 90, 30] };
  const silent = { 12: [0, 0, 0, 0, 0], "01": [80, 80, 80, 80, 80] };
  const edge = { 12: [20, 20, 20, 20, 20], "01": [24, 24, 24, 24, 24] };
  const wide = { 12: [50, 50, 50, 50, 50], "01": [56, 56, 56, 56, 56] };
  const gappy = (day) => (day.startsWith("2024-12") ? 0 : at(values, day));
  const once = (day) => (day.startsWith("2025-01") ? 90 : 20);
  const at = (table, day) => table[day.slice(5, 7)]?.[Math.floor((day.slice(8) - 1) / 7)] ?? 10;
  return ["Week,Yearly,Silent,Edge,Wide,Gappy,Once", ...weeks.map((day) => [day, at(values, day), at(silent, day), at(edge, day), at(wide, day), gappy(day), once(day)].join(","))].join("\n") + "\n";
};

for (const [name, [find, replace, property, more]] of Object.entries(faults)) {
  test(`next-month.py with ${name}: ${property || "certified"}`, () => inFolder((home) => {
    const scripts = join(home, "scripts"), producer = join(scripts, "next-month.py");
    cpSync(source, scripts, { recursive: true });
    let text = readFileSync(producer, "utf8");
    for (const [from, to] of [[find, replace], ...(more ? [more] : [])].filter(([from]) => from)) {
      assert.equal(text.split(from).length, 2, "the planted fault must fit exactly one place");
      text = text.replace(from, () => to);
    }
    writeFileSync(producer, text);
    withOutlook(({ issue }) => {
      const answer = issue();
      assert.equal(answer.status, property ? 1 : 0, answer.stderr);
      if (property) assert.match(answer.stderr, new RegExp(`FAIL ${property}`));
    }, { text: weekly(), scripts });
  }));
}

test("random exports from the real producer are all certified", () => {
  let seed = 20270113;
  const pick = (limit) => (seed = (seed * 48271) % 2147483647) % limit;
  for (let round = 0; round < 16; round += 1) {
    const isWeekly = pick(2) === 1, names = Array.from({ length: 1 + pick(5) }, (_, index) => `term ${index}`);
    const dates = isWeekly
      ? Array.from({ length: 262 }, (_, index) => new Date(Date.UTC(2021, 11, 5 + 7 * index)).toISOString().slice(0, 10))
      : Array.from({ length: 60 }, (_, index) => new Date(Date.UTC(2022, index, 1)).toISOString().slice(0, 7));
    const level = names.map(() => pick(3) ? 20 : 2);
    const lines = dates.filter(() => pick(40)).map((date) => [date, ...names.map((_, index) => pick(25) ? 1 + level[index] + pick(level[index]) + (date.slice(5, 7) === "06" ? pick(30) : 0) : ["0", "<1", ""][pick(3)])].join(","));
    const day = `2026-${String(1 + pick(12)).padStart(2, "0")}-${String(1 + pick(28)).padStart(2, "0")}`;
    withOutlook(({ issue, at }) => {
      const answer = issue();
      assert.equal(answer.status, 0, answer.stderr + readFileSync(at("outlook.json"), "utf8"));
    }, { text: [[isWeekly ? "Week" : "Month", ...names].join(","), ...lines].join("\n") + "\n", day: round % 2 ? day : "2026-05-20" });
  }
});
