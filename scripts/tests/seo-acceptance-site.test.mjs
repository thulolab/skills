import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { edit, plant } from "./seo-acceptance.mjs";
import { put } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";
import { run, sampleSite } from "../../skills/growth/thulolab-website/tests/sample-site.mjs";

process.env.THULOLAB_SEO_DIR = join(import.meta.dirname, "../../skills/growth/thulolab-seo");
const ASTRO = 'import { appendFileSync, cpSync } from "node:fs"; import { resolve } from "node:path"; import { writeSitemap } from "../../../integrations/sitemap.ts"; cpSync("built", "dist", { recursive: true }); writeSitemap(resolve("dist")); if (process.env.BUILD_READS_FILE) appendFileSync(process.env.BUILD_READS_FILE, '+ JSON.stringify('"bundle"\n') +');';
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const git = (repo, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=/dev/null", ...args], { cwd: repo });

function site(external = []) {
  const { repo, site } = sampleSite();
  for (const [name, code] of external) put(site, `scripts/${name}.mjs`, code);
  edit(join(site, "site.config.json"), (config) => { config.gate = { external: external.map(([name]) => [name, `${name}.mjs`, []]) }; });
  edit(join(site, "seo/attestations.json"), (tasks) => Object.fromEntries(Object.keys(tasks).filter((name) => !name.startsWith("_")).map((name) => [name, { checked: yesterday, by: "Ana", note: "read every page of the report" }])));
  for (const args of [["scripts/page-groups.ts", "migrate"], ["scripts/check-seo.ts", "--write-baseline", "--by", "Ana"], ["scripts/check-content.ts", "--write-baseline", "--by", "Ana"]]) {
    const { status, stdout, stderr } = run(site, ...args);
    assert.equal(status, 0, stdout + stderr);
  }
  git(repo, "add", "-A");
  git(repo, "commit", "-qm", "sound");
  return { repo, site };
}
const again = (path, change) => writeFileSync(path, change(readFileSync(path, "utf8")));

plant("website.gate-report", "a page that lost its title", () => {
  const { site: at } = site();
  return { site: at, spoil: () => again(join(at, "dist/about/index.html"), (html) => html.replace(/<title>[^<]+/, "<title>")), says: /\/about\/: [^\n]*title[^]*FAIL: \d+ errors/ };
});
plant("website.external-checks", "a check of the site that stops with an error", () => {
  const { site: at } = site([["own", "console.log('fine');"]]);
  return { site: at, spoil: () => put(at, "scripts/own.mjs", "throw new Error('boom');"), says: /ext:own/ };
});
plant("website.checklist-ids", "an id that points at another item", () => {
  const { site: at } = site();
  return { site: at, spoil: () => again(join(at, "seo/checklist-ids.txt"), (text) => text.replace(/^(\S+)\t.+$/m, "$1\tAnother item")), says: /the snapshot says "Another item"/ };
});
plant("website.manual-dates", "a task done on a day that does not exist", () => {
  const { site: at } = site();
  return { site: at, spoil: () => edit(join(at, "seo/attestations.json"), (tasks) => { Object.values(tasks)[0].checked = "2026-11-31"; }), says: /2026-11-31" is not a real YYYY-MM-DD day/ };
});
plant("website.content-report", "an article without a title", () => {
  const { site: at } = site();
  return { site: at, spoil: () => again(join(at, "content/calm.md"), (text) => text.replace(/^title: .+\n/m, "")), says: /content\/calm\.md: front matter lacks title/ };
});
plant("publishing.build", "a released page that the build lost", () => {
  const { site: at } = site();
  return { site: at, spoil: () => rmSync(join(at, "dist/about"), { recursive: true }), says: /\/about\/: was published and is gone/ };
});
plant("publishing.postbuild", "a headers file without its rules", () => {
  const { site: at } = site();
  return { site: at, spoil: () => writeFileSync(join(at, "dist/_headers"), "/*\n  X-Robots-Tag: noindex\n"), says: /\/_headers: \/\* has no X-Content-Type-Options/ };
});

function buildable() {
  const made = site();
  renameSync(join(made.site, "dist"), join(made.site, "built"));
  edit(join(made.site, "site.config.json"), (config) => { config.build = { ...config.build, inputDirs: [...(config.build?.inputDirs ?? []), "built"] }; });
  put(made.site, "node_modules/astro/bin/astro.mjs", ASTRO);
  put(made.site, "node_modules/astro/package.json", '{"type":"module","version":"1.0.0"}');
  git(made.repo, "add", "-A");
  return made;
}
plant("website.staged-report", "a staged fault that the file on disk no longer has", () => {
  const { repo, site: at } = buildable(), path = join(at, "content/calm.md"), before = readFileSync(path, "utf8");
  return { site: at, spoil: () => { writeFileSync(path, before.replace(/^title: .+\n/m, "")); git(repo, "add", "-A"); writeFileSync(path, before); }, says: /front matter lacks title[^]*Staged website check failed: check-content\.ts/ };
});
plant("publishing.lastmod-state", "words that changed and a date that did not move", () => {
  const { repo, site: at } = buildable();
  return { site: at, spoil: () => { again(join(at, "built/about/index.html"), (html) => html.replace("Two paragraphs", "Three paragraphs")); git(repo, "add", "-A"); }, says: /sitemap-lastmod\.json is stale/ };
});
