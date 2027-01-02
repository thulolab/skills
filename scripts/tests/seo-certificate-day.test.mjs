import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { add, approval, groups, ok, open, put, read, run, site, urls, write } from "./page-groups-site.mjs";
import { sampleSite } from "../../skills/growth/thulolab-website/tests/sample-site.mjs";

const SKILL = join(import.meta.dirname, "../../skills/growth/thulolab-seo"), DAY = "2027-01-01";
process.env.THULOLAB_SEO_DIR = SKILL;
const places = { "America/Los_Angeles": "2027-01-02T03:00:00Z", "Pacific/Auckland": "2027-01-01T13:00:00Z", UTC: "2027-01-01T13:00:00Z" };
const clock = (moment) => "data:text/javascript," + encodeURIComponent(`const Real = Date, at = Real.parse("${moment}"); globalThis.Date = class extends Real { constructor(...given) { super(...(given.length ? given : [at])); } static now() { return at; } };`);
const article = (made, slug, published) => put(made, "content/" + slug + ".md", "---\ntitle: " + slug + "\npath: /" + slug + "/\npublished: " + published + "\n---\nText about " + slug + ".\n");
const asOf = (made, folder) => JSON.parse(readFileSync(join(made, folder, "certificate.json"), "utf8")).asOf;
const checked = (made, kind, folder) => { ok(run(made, join(SKILL, "scripts/certify.mjs"), "check", "--kind", kind, "--bundle", join(made, folder)), /CERTIFIED/); assert.equal(asOf(made, folder), DAY); };

for (const [place, moment] of Object.entries(places)) {
  const there = (work) => {
    const { NODE_OPTIONS, TZ } = process.env;
    Object.assign(process.env, { NODE_OPTIONS: "--import=" + clock(moment), TZ: place });
    try { work(); } finally {
      for (const [name, was] of Object.entries({ NODE_OPTIONS, TZ })) if (was === undefined) delete process.env[name]; else process.env[name] = was;
    }
  };

  test(place + ": page groups started, filled, opened and approved on one day are certified on it", () => there(() => {
    const made = site({ published: "/\n", live: urls("/guides/", 0, 1) });
    ok(groups(made, "migrate"));
    add(made, urls("/guides/", 1, 10));
    ok(open(made, "cities", "/cities/"));
    add(made, urls("/cities/", 0, 1));
    ok(write(made));
    put(made, "seo/evidence/guides.csv", "Top pages,Impressions\n/guides/p1/,9\n");
    ok(groups(made, ...approval(12, { from: DAY, to: DAY })));
    ok(groups(made, "check", "--certify"), /CERTIFIED seo\.page-groups/);
    checked(made, "page-groups", "seo/page-groups");
  }));

  test(place + ": the record of a build is certified, and its check agrees", () => there(() => {
    const { site: made } = sampleSite();
    ok(run(made, "scripts/public-pages.ts", "--certify"), /CERTIFIED seo\.public-pages/);
    ok(run(made, "scripts/public-pages.ts", "--check"), /CERTIFIED seo\.public-pages/);
    checked(made, "public-pages", "seo/public-pages");
  }));

  test(place + ": the list of releases and a plan of dates are certified", () => there(() => {
    const made = site();
    put(made, "site.config.json", JSON.stringify({ ...JSON.parse(read(made, "site.config.json")), knownRoutes: ["/"] }));
    article(made, "a", "queue");
    ok(run(made, "scripts/schedule.ts"), /The plan is certified/);
    checked(made, "schedule", "seo/schedules/" + readdirSync(join(made, "seo/schedules"))[0]);
    ok(run(made, "scripts/last-release.ts", "--certify"));
    checked(made, "release", "seo/release");
  }));
}
