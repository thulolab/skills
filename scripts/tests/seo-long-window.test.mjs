import test from "node:test";
import assert from "node:assert/strict";
import { inFolder } from "./seo-bundles.mjs";
import { issuer, window, writeKeywords } from "./seo-keyword-bundles.mjs";

const market = { country: "us", language: "en" };
const MONTHS = [["2026-02-01", "2026-02-28"], ["2026-03-01", "2026-03-31"], ["2026-04-01", "2026-04-30"], ["2026-05-01", "2026-05-31"]];

const record = ({ months = MONTHS, edit = () => {}, values = [40, 55, 60, 70], recurring = true, served = { none: "site" } }) => {
  const sources = { quotes: [], results: [], sources: months.map(([start, end], index) => ({ id: `m${index}`, kind: "search-console", ref: `${start}.csv`, ...market, on: "2026-06-10", rows: values[index] === undefined ? 0 : 1, quote: null, charged: 0, window: window(start, end) })) };
  const unsure = served === "unknown";
  const group = { id: "g", ...market, need: "How do I freeze soup?", fit: "yes", served, missing: "", needs: "unknown", results: null, considered: [], page: "", decision: "unknown", reason: "the results page was not read yet", action: unsure ? "build the site and match the phrase" : "read the results page", measure: "", review: "2026-07-01" };
  const found = { sources, phrases: "phrase,country,language,source,value,position,page\n" + values.map((value, index) => `freeze soup,us,en,m${index},${value},,\n`).join(""), record: { judge: { by: "Reviewer", on: "2026-06-14" }, groups: [group], phrases: [{ phrase: "freeze soup", ...market, group: "g", demand: { observed: Math.max(...values) }, recurring }] } };
  edit(found.sources.sources, found);
  return found;
};

const decide = (options, code, pattern) => inFolder((dir) => {
  writeKeywords(dir, record(options));
  const answer = issuer("keywords", dir)();
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  if (pattern) assert.match(answer.stderr, pattern);
});

test("readings in separate whole months make a phrase recurring", () => decide({}, 0));
test("the recent 28 days and a twelve month window are both taken", () => {
  decide({ months: [["2026-05-10", "2026-06-06"], ["2025-06-01", "2026-05-31"]], values: [40, 400], recurring: false }, 0);
});
test("two months are not recurring", () => decide({ values: [40, 55] }, 1, /FAIL SEO-KEY-010[\s\S]*three separate whole months/));
test("the same month exported three times is not recurring", () => decide({ months: [MONTHS[0], MONTHS[0], MONTHS[0]], values: [40, 40, 40] }, 1, /FAIL SEO-KEY-010/));
test("28 days do not count as a month", () => decide({ months: [MONTHS[1], MONTHS[2], ["2026-05-10", "2026-06-06"]], values: [1, 2, 3] }, 1, /FAIL SEO-KEY-010/));
test("February counts as a whole month", () => decide({ months: MONTHS.slice(0, 3), values: [1, 2, 3] }, 0));
test("image search does not compare with web search", () => decide({ values: [1, 2, 3], edit: ([, second]) => { second.window.search = "image"; } }, 1, /FAIL SEO-KEY-010/));
test("a window of 13 months, of odd days or still open is refused", () => {
  for (const window of [["2025-05-01", "2026-05-31"], ["2026-03-05", "2026-04-20"], ["2026-06-01", "2026-06-30"]]) decide({ months: [window], values: [9], recurring: false }, 1, /FAIL SEO-KEY-010/);
});

const gap = (more) => ({ served: { none: "m0" }, recurring: false, edit: (sources) => { Object.assign(sources[0].window, { hidden: "none", pages: true }, more); } });
test("an export shows a gap only when it is whole and links queries to pages", () => {
  decide(gap({}), 0);
  for (const more of [{ hidden: "unknown" }, { hidden: "some" }, { limit: 1 }, { filters: ["country: us"] }, { pages: false }]) decide(gap(more), 1, /FAIL SEO-KEY-006[\s\S]*Otherwise write unknown/);
});
test("the same gap is accepted as unknown", () => decide({ served: "unknown" }, 0));
test("a gap claimed from a source that does not exist is refused", () => decide({ served: { none: "m9" }, recurring: false }, 1, /FAIL SEO-KEY-006/));
test("a window that does not say what it leaves out cannot be read", () => {
  decide({ edit: ([first]) => { delete first.window.limits; } }, 2, /window needs exactly/);
  decide({ edit: ([first]) => { first.window.limits = ""; } }, 2, /what it leaves out/);
});
