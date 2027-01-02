import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { folder } from "./with-config.mjs";
import { addDays } from "../../site/lib/calendar.ts";
import { updatedText } from "../../scripts/lib/release-dates.ts";
import { shiftSchedule } from "../../scripts/shift-release.ts";

const post = (path, day, { updated = day, lang = "en", alternates = "" } = {}) => "---\ntitle: T\npath: " + path + "\nlang: " + lang + "\npublished: " + day + "\nupdated: " + updated + "\nupdated_text: " + updatedText(updated, lang) + "\n" + (alternates ? "alternates: " + alternates + "\n" : "") + "---\n\nBody\n";
const site = (pages) => folder(Object.fromEntries(Object.entries(pages).map(([name, page]) => ["content/" + name + ".md", page])));
const read = (root, name) => readFileSync(join(root, "content", name + ".md"), "utf8");
const options = (more = {}) => ({ now: "2026-12-15", accept: () => {}, ...more });

test("shift-release: addDays handles month and year boundaries", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2027-01-02", -3), "2026-12-30");
  for (const day of ["December", "2026-02-30", "2027-02-29"]) assert.throws(() => addDays(day, 1), /not a date/);
  assert.equal(addDays("2028-02-29", 365), "2029-02-28");
});

test("shift-release: formats updated_text in both languages", () => {
  assert.equal(updatedText("2027-01-05", "en"), "5 January 2027");
  assert.equal(updatedText("2027-01-05", "es"), "5 de enero de 2027");
});

test("shift-release: moves published, updated and updated_text from the cutoff", () => {
  const root = site({ en: post("/en/", "2026-12-20"), es: post("/es/es/", "2026-12-25", { lang: "es" }), old: post("/old/", "2026-12-19") });
  assert.deepEqual(shiftSchedule(root, "2026-12-20", 3, options()), [["/en/", "2026-12-23"], ["/es/es/", "2026-12-28"]]);
  assert.match(read(root, "en"), /published: 2026-12-23\nupdated: 2026-12-23\nupdated_text: 23 December 2026/);
  assert.match(read(root, "es"), /published: 2026-12-28\nupdated: 2026-12-28\nupdated_text: 28 de diciembre de 2026/);
  assert.match(read(root, "old"), /published: 2026-12-19/);
});

test("shift-release: dry-run reports without writing", () => {
  const root = site({ en: post("/en/", "2026-12-20") }), before = read(root, "en");
  assert.equal(shiftSchedule(root, "2026-12-20", 2, options({ dry: true })).length, 1);
  assert.equal(read(root, "en"), before);
});

const refusals = {
  "a week that fills up": [{ a: "2027-01-04", b: "2027-01-04", c: "2027-01-12", d: "2027-01-13" }, "2027-01-12", -7, /The week of 2027-01-04 would hold 4 articles, and the limit is 2/],
  "a page that overtakes one that stays": [{ a: "2027-01-06", b: "2027-01-12" }, "2027-01-12", -7, /\/b\/ would go out before \/a\/, which stays on 2027-01-06/],
  "a day that does not exist": [{ a: "2027-03-05" }, "2027-02-31", 7, /not a date/],
  "a move into the past": [{ a: "2026-12-20" }, "2026-12-20", -6, /No date may be set before 2026-12-16/],
  "a page that is already out": [{ a: "2026-12-10" }, "2026-12-10", 30, /No date may be set before 2026-12-16/],
};
for (const [name, [days, from, by, message]] of Object.entries(refusals)) {
  test("shift-release: refused, with nothing written: " + name, () => {
    const root = site(Object.fromEntries(Object.entries(days).map(([slug, day]) => [slug, post("/" + slug + "/", day)])));
    const all = () => Object.keys(days).map((slug) => read(root, slug)).join("");
    const before = all();
    assert.throws(() => shiftSchedule(root, from, by, options()), message);
    assert.equal(all(), before);
  });
}

test("shift-release: translations that shared a day still share it", () => {
  const alternates = "en=/b/ es=/es/b/";
  const root = site({ b: post("/b/", "2027-01-12", { alternates }), "es-b": post("/es/b/", "2027-01-12", { lang: "es", alternates }) });
  assert.deepEqual(shiftSchedule(root, "2027-01-12", 7, options()).map(([, day]) => day), ["2027-01-19", "2027-01-19"]);
});
