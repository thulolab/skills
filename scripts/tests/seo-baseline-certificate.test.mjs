import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { makeSite, page, put, urlFile } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";

const SEO = join(import.meta.dirname, "../../skills/growth/thulolab-seo");
const go = (cwd, args, skill = SEO) => {
  const env = { ...process.env, SITE_CACHE: join(cwd, "..", "cache"), THULOLAB_SEO_DIR: skill };
  delete env.SITE_CONFIG_FILE;
  const out = spawnSync(process.execPath, args, { cwd, encoding: "utf8", env });
  return { status: out.status, text: out.stdout + out.stderr };
};
const SCRIPT = { baseline: "scripts/check-seo.ts", "content-baseline": "scripts/check-content.ts" };
const folder = (name) => "seo/baselines/" + name;
const adopt = (site, name = "baseline", skill) => go(site, [SCRIPT[name], "--write-baseline", "--by", "Ana"], skill);
const check = (site, name = "baseline") => go(site, [join(SEO, "scripts/certify.mjs"), "check", "--kind", "baseline", "--bundle", folder(name)]);
const again = (site, asOf, name = "baseline") => go(site, [join(SEO, "scripts/certify.mjs"), "issue", "--kind", "baseline", "--bundle", folder(name), "--site", "example.test", "--run", "again", "--as-of", asOf]);
const read = (site, file) => JSON.parse(readFileSync(join(site, file), "utf8"));
const change = (site, file, edit) => { const held = read(site, file); edit(held); put(site, file, JSON.stringify(held)); };
const expect = (out, status, pattern = /./) => { assert.equal(out.status, status, out.text); assert.match(out.text, pattern); };
const short = (n, description = "short") => ({ url: "/p" + n + "/", title: "Page number " + n, description, body: "<p>" + "plain words here ".repeat(60) + "</p>" });
const made = (...pages) => makeSite(pages).site;
const OLDER = { "meta.description": { "meta description is {} characters. Aim for 110 to 160.": "*" } };
const dayOf = (site, name = "baseline") => read(site, folder(name) + "/baseline-change.json").on;
const anyFault = (site) => { const held = read(site, "seo/baseline.json")["meta.description"]; return [held, Object.keys(held)[0]]; };

test("an adopted baseline has a certificate, and a line typed in later ends it and cannot get another", () => {
  const site = made(short(1));
  expect(adopt(site), 0, /rules adopted/);
  expect(check(site), 0);
  change(site, "seo/baseline.json", (held) => { const [fault] = Object.keys(held["meta.description"]); held["meta.description"][fault].push("/p2/"); });
  expect(check(site), 1, /BAS-11/);
  expect(again(site, dayOf(site)), 1, /BAS-11[\s\S]*typed in/);
});

test("a fault taken out by hand, an edited run and a later day get no certificate", () => {
  const edits = [
    ["seo/baseline.json", (held) => { delete held["meta.description"]; }, 1, /BAS-11/],
    [folder("baseline") + "/baseline-change.json", (held) => { held.run.complete = false; }, 1, /BAS-11/],
    [folder("baseline") + "/baseline-change.json", (held) => { held.by = "Bo"; }, 2, /by the name and on the day/],
    [folder("baseline") + "/baseline-change.json", (held) => { held.file = "seo/other.json"; }, 2, /must name/],
  ];
  for (const [file, edit, status, pattern] of edits) {
    const site = made(short(1));
    expect(adopt(site), 0);
    change(site, file, edit);
    expect(again(site, dayOf(site)), status, pattern);
  }
  const site = made(short(1));
  expect(adopt(site), 0);
  expect(go(site, [join(SEO, "scripts/certify.mjs"), "explain", "--bundle", folder("baseline")]), 0, /seo\/baseline\.json, adopted by Ana on/);
  expect(again(site, "2026-01-01"), 1, /BAS-11[\s\S]*is after 2026-01-01/);
});

test("a prune gets its own certificate and a fault added with it gets none", () => {
  const site = made(short(1), short(2));
  expect(adopt(site), 0);
  const [, fault] = anyFault(site);
  put(site, urlFile("/p1/"), page(short(1, "d".repeat(130))));
  expect(go(site, [SCRIPT.baseline, "--prune-baseline"]), 0, /pruned/);
  assert.deepEqual(anyFault(site)[0][fault], ["/p2/"]);
  expect(check(site), 0);
  change(site, "seo/baseline.json", (held) => { held["meta.description"][fault].push("/p1/"); });
  expect(again(site, dayOf(site)), 1, /BAS-11/);
});

test("the editorial baseline and an older file both end with a certificate", () => {
  const { site } = makeSite([{ ...short(1), url: "/" }], { baseline: OLDER });
  put(site, "content/a.md", "---\ntitle: A\n---\n\nShort.\n");
  expect(adopt(site, "content-baseline"), 0);
  expect(check(site, "content-baseline"), 0);
  expect(adopt(site), 0, /only those the older file allowed/);
  expect(check(site), 0);
});

test("without the skill nothing is written, and the file before stays", () => {
  const site = made(short(1)), before = readFileSync(join(site, "seo/baseline.json"), "utf8");
  expect(adopt(site, "baseline", "/nowhere"), 1, /has no certificate for this change[\s\S]*thulolab-seo/);
  assert.equal(readFileSync(join(site, "seo/baseline.json"), "utf8"), before);
  assert.equal(existsSync(join(site, folder("baseline"), "baseline-change.json")), false);
});
