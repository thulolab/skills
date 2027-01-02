import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { makeSite, page, put, urlFile } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";

export { page, put };
export const recordDay = () => [new Date().toISOString().slice(0, 10), new Date().toLocaleDateString("sv-SE")].sort()[0];
export const run = (site, ...args) => {
  const env = { ...process.env, SITE_CACHE: join(site, "..", "cache"), THULOLAB_SEO_DIR: join(import.meta.dirname, "../../skills/growth/thulolab-seo") };
  delete env.SITE_CONFIG_FILE;
  const out = spawnSync(process.execPath, args, { cwd: site, encoding: "utf8", env });
  return { status: out.status, text: out.stdout + out.stderr };
};
export const groups = (site, ...args) => run(site, "scripts/page-groups.ts", ...args);
export const write = (site) => run(site, "scripts/check-seo.ts", "--write-urls");
export const rule = (site) => run(site, "scripts/check-seo.ts", "--rule", "site.page-groups", "--skip-manual");
export const urls = (folder, from, to) => Array.from({ length: to - from }, (_, i) => folder + "p" + (from + i) + "/");
export const add = (site, list, head = () => "") => { for (const url of list) put(site, urlFile(url), page({ url }).replace("</head>", head(url) + "</head>")); };
export const drop = (site, folder) => rmSync(join(site, "dist" + folder), { recursive: true });
export const read = (site, file) => readFileSync(join(site, file), "utf8");
export const ok = (out, pattern = /./) => { assert.equal(out.status, 0, out.text); assert.match(out.text, pattern); };
export const refused = (out, pattern) => { assert.equal(out.status, 1, out.text); assert.match(out.text, pattern); };
export const commit = (site) => { execFileSync("git", ["add", "-A"], { cwd: join(site, "..") }); execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=/dev/null", "commit", "-qm", "x"], { cwd: join(site, "..") }); };

export const LANGUAGES = { en: "en", es: "es" };
export function site({ published = "", live = [] } = {}) {
  const made = makeSite([{ url: "/" }]).site;
  put(made, "site.config.json", JSON.stringify({ ...JSON.parse(read(made, "site.config.json")), languages: LANGUAGES }));
  if (published) put(made, "seo/published-urls.txt", published);
  add(made, live);
  return made;
}
export function started(folder = "/guides/") {
  const made = site({ published: "/\n", live: urls(folder, 0, 1) });
  ok(groups(made, "migrate"), /wrote seo\/page-groups\.json/);
  return made;
}
export const backdate = (site, day) => put(site, "seo/released-pages.txt", read(site, "seo/released-pages.txt").replace(/\t\d{4}-\d{2}-\d{2}(?=\t|$)/gm, "\t" + day));
export function full(folder = "/guides/", recorded = "2026-10-01") {
  const made = started(folder);
  add(made, urls(folder, 0, 10));
  ok(write(made), /wrote seo\/published-urls\.txt/);
  if (recorded) backdate(made, recorded);
  return made;
}
export const everywhere = (made, pattern) => {
  refused(groups(made, "check"), pattern);
  refused(rule(made), pattern);
  const before = [read(made, "seo/published-urls.txt"), read(made, "seo/released-pages.txt")];
  refused(write(made), pattern);
  assert.deepEqual([read(made, "seo/published-urls.txt"), read(made, "seo/released-pages.txt")], before);
};
export const approval = (size, more = {}) => ["approve", ...Object.entries({ group: "guides", size, by: "the owner", indexed: 8, "with-impressions": 6, from: "2026-11-01", to: "2026-11-28", source: "seo/evidence/guides.csv", ...more }).flatMap(([name, value]) => ["--" + name, String(value)])];
export const change = (site, edit) => { const file = JSON.parse(read(site, "seo/page-groups.json")); edit(file); put(site, "seo/page-groups.json", JSON.stringify(file)); };
export const against = (site, ref = "HEAD", ...more) => run(site, "scripts/check-seo.ts", "--baseline-vs", ref, ...more);
export const git = (site, ...args) => execFileSync("git", args, { cwd: site, encoding: "utf8" });
export const hooked = (site) => {
  const last = read(site, "../.githooks/pre-commit.d/website-content").trim().split("\n").at(-1);
  const out = spawnSync("sh", ["-c", last], { cwd: join(site, ".."), encoding: "utf8", env: { ...process.env, SITE_CACHE: join(site, "..", "cache") } });
  return { status: out.status, text: out.stdout + out.stderr };
};
export const open = (site, name, folder, ...more) => groups(site, "open", "--group", name, "--folder", folder, "--by", "the owner", ...more);
