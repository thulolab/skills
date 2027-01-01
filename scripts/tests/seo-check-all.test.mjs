import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, realpathSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { inFolder, source } from "./seo-bundles.mjs";
import { issuer, quote, save } from "./seo-keyword-bundles.mjs";

const passed = (answer, pattern = /^/) => { assert.equal(answer.status, 0, answer.stdout + answer.stderr); assert.match(answer.stdout + answer.stderr, pattern); };
const refused = (answer, pattern, code) => {
  assert.ok(code ? answer.status === code : answer.status > 0, answer.status + answer.stdout + answer.stderr);
  assert.match(answer.stdout + answer.stderr, pattern);
};
const site = (work) => inFolder((folder) => {
  const top = realpathSync(folder), web = join(top, "site"), at = (...path) => join(web, "seo", ...path), env = { ...process.env, SCORECARD_HOME: join(top, "state") };
  const certified = (dir, edit) => { save(join(dir, "quote.json"), quote(edit)); passed(issuer("quote", dir)()); return dir; };
  const ask = (command, ...more) => spawnSync(process.execPath, [join(source, "certify.mjs"), command, "--site", web, ...more], { encoding: "utf8", env });
  const under = (root) => spawnSync(process.execPath, [join(source, "certify.mjs"), "check-all", "--root", root], { encoding: "utf8", env });
  certified(at("quotes/june"));
  return work({ top, web, at, certified, ask, under });
});
const link = (from, to) => { mkdirSync(join(to, ".."), { recursive: true }); symlinkSync(from, to); };

test("a linked folder or file under seo is named by check-all, doctor and migrate, and nothing passes over it", () => site(({ top, web, at, certified, ask, under }) => {
  passed(ask("check-all"), /CERTIFIED seo\.quote/);
  const away = certified(join(top, "away"), (q) => { q.approval.by = "Another"; });
  for (const [from, to] of [[away, at("quotes/july")], [join(away, "quote.json"), at("july/quote.json")], [join(top, "gone"), at("quotes/gone")]]) {
    link(from, to);
    const named = new RegExp(`${to.replaceAll(".", "\\.")}`);
    for (const answer of [ask("check-all"), under(at())]) refused(answer, new RegExp(`FAIL link\n${named.source} is a link`), 2);
    for (const command of ["doctor", "migrate"]) refused(ask(command), new RegExp(`These are links[^]*Nothing was changed\\.\n${named.source}\n`), 1);
    rmSync(to);
  }
  passed(ask("check-all"));
  renameSync(at(), join(web, "data"));
  link(join(web, "data"), at());
  refused(ask("check-all"), /FAIL link\n.*\/site\/seo is a link/, 2);
}));

test("a linked folder elsewhere in the site is said to be unchecked", () => site(({ top, web, certified, ask }) => {
  link(certified(join(top, "away"), (q) => { q.approval.by = "Another"; }), join(web, "work/july"));
  link(join(top, "nowhere"), join(web, "work/gone"));
  const swept = ask("check-all");
  passed(swept, /NOT CHECKED, it is a link: .*\/work\/july\n/);
  assert.doesNotMatch(swept.stdout, /work\/gone/);
  assert.match(ask("doctor").stdout, /UNKNOWN[^]*\/work\/july\n {4}it is a link, and nothing behind it was looked at/);
}));

test("a linked folder in the scorecard state or among the answer audits is named", () => site(({ top, web, ask }) => {
  save(join(web, "aeo/prompts.md"), "# prompts\n");
  link(join(top, "away"), join(web, "aeo/answers-2026-12-20"));
  refused(ask("doctor"), /These are links[^]*aeo\/answers-2026-12-20/, 1);
  rmSync(join(web, "aeo"), { recursive: true });
  const state = join(top, "state", `site-${createHash("sha256").update(web).digest("hex").slice(0, 12)}`);
  save(join(state, "audits/2026-12-19.json"), { version: 2, calls: {} });
  link(join(top, "away"), join(state, "reports/one"));
  for (const command of ["doctor", "migrate"]) refused(ask(command), /These are links[^]*reports\/one/, 1);
  refused(ask("check-all"), /FAIL link\n.*\/reports\/one is a link/, 2);
}));
