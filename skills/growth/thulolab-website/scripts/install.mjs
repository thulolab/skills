import "../assets/kit/scripts/lib/node-version.mjs";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KIT = join(SKILL, "assets", "kit");
const HOOKS = join(SKILL, "assets", "hooks");
const SEO_ASSETS = join(SKILL, "..", "thulolab-seo", "assets");
const LOCK = "kit.lock.json";
const CONFIG = "site.config.json";

const NODE = "node scripts/lib/node-version.mjs && ";
export const SCRIPTS = {
  "build:site": NODE + "node scripts/build.mjs",
  build: NODE + "node scripts/build.mjs && node scripts/check-site.ts && node scripts/check-schema.ts && node scripts/check-content.ts && node scripts/page-groups.ts check && node scripts/public-pages.ts",
  test: NODE + "node scripts/run-tests.mjs",
  "check:kit": "node scripts/check-kit.mjs",
  "check:pages": NODE + "node scripts/check-schema.ts && node scripts/check-site.ts && node scripts/check-content.ts",
  "check:content": NODE + "node scripts/check-content.ts --verbose",
  "check:seo": NODE + "node scripts/check-seo.ts --with-ext",
  "check:seo:staged": NODE + "node scripts/check-seo.ts --staged",
  "check:seo:coverage": NODE + "node scripts/check-seo.ts --coverage",
  "check:seo:baseline": NODE + "node scripts/check-seo.ts --baseline-vs HEAD",
  "verify:release": NODE + "node scripts/verify-release.mjs",
  "seo:crawl": NODE + "node scripts/seo-crawl.ts",
  "seo:live-indexing": NODE + "node scripts/check-live-indexing.ts",
  scorecard: NODE + "node scripts/scorecard.mjs run",
  schedule: NODE + "node scripts/schedule.ts",
  "certify:pages": NODE + "node scripts/public-pages.ts --certify && node scripts/page-groups.ts check --certify",
  verify: "bun run check:kit && bun run build && bun run check:seo:coverage && bun run check:seo && bun run test && bun run verify:release && bun run certify:pages",
};

const stepsOf = (cmd) => (cmd ?? "").split("&&").map((s) => s.trim()).filter(Boolean);
const siteStep = (step) => {
  const name = /^bun run ([\w:.-]+)$/.exec(step)?.[1];
  return name !== undefined && !Object.hasOwn(SCRIPTS, name);
};
const scriptsFor = (have) => ({ ...SCRIPTS, verify: [SCRIPTS.verify, ...stepsOf(have.verify).filter(siteStep)].join(" && ") });

const SEEDS = {
  "seo/baseline.json": "{}\n",
  "seo/content-baseline.json": "{}\n",
  "seo/overlap-reviewed.json": "[]\n",
  "seo/coverage-overrides.json": "[]\n",
  "seo/published-urls.txt": "",
  "tools/data/sitemap-lastmod.json": "{}\n",
};

const MERGE_HOOK = ".githooks/pre-merge-commit";
const MERGE_HOOK_TEXT = '#!/bin/sh\nexec "$(dirname "$0")/pre-commit" "$@"\n';

function seedMergeHook(repo) {
  const path = join(repo, MERGE_HOOK);
  if (existsSync(path) || !existsSync(join(repo, ".githooks/pre-commit"))) return [];
  writeFileSync(path, MERGE_HOOK_TEXT);
  chmodSync(path, 0o755);
  return ["added " + MERGE_HOOK + ", which runs the commit hooks on a merge. Commit it."];
}

const MAKE_INCLUDE = "include scorecard.mk";
const IGNORED = ["/seo/scorecard/", "/seo/scorecard.local.json", "/seo/public-pages/", "/seo/page-groups/", "/seo/release/"];
const linesOf = (path) => (existsSync(path) ? readFileSync(path, "utf8").split("\n") : []);
const targetsOf = (lines) => new Set(lines.flatMap((line) => /^([\w./ -]+?)\s*::?(?![=:])/.exec(line)?.[1].split(/\s+/) ?? []));
const makefileOf = (site) => ["GNUmakefile", "makefile", "Makefile"].map((name) => join(site, name)).find((path) => existsSync(path) && readdirSync(site).includes(basename(path))) ?? join(site, "Makefile");
const includesScorecard = (lines) => lines.some((line) => /^-?include\s+(\S+\s+)*scorecard\.mk(\s|$)/.test(line));

export function makeProblems(site) {
  const path = makefileOf(site), lines = linesOf(path);
  const own = targetsOf(lines), ours = targetsOf(linesOf(join(KIT, "scorecard.mk")).filter((line) => !line.startsWith(".")));
  const clash = [...ours].filter((name) => own.has(name));
  if (clash.length) return [basename(path) + " already has the target " + clash.join(", ") + ". Rename it, then run install.mjs again. Until then use node scripts/scorecard.mjs."];
  return includesScorecard(lines) ? [] : [basename(path) + " does not include scorecard.mk. Run install.mjs again."];
}

const appendLines = (path, wanted) => {
  const have = linesOf(path), add = wanted.filter((line) => !have.includes(line));
  if (!add.length) return false;
  const text = existsSync(path) ? readFileSync(path, "utf8") : "";
  writeFileSync(path, text + (text && !text.endsWith("\n") ? "\n" : "") + add.join("\n") + "\n");
  return true;
};

function wireScorecard(site, config) {
  const log = [];
  if (appendLines(join(site, ".gitignore"), IGNORED)) log.push("added the private folders of seo/ to .gitignore");
  const own = join(site, "seo/scorecard.config.json");
  if (!existsSync(own)) {
    const starter = readJson(join(SEO_ASSETS, "scorecard.config.example.json"));
    writeJson(own, { ...starter, site: config.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[^a-z0-9]+/, ""), origins: [config.origin], owned: [{ host: new URL(config.origin).host }], property: "sc-domain:" + new URL(config.origin).host.replace(/^www\./, "") });
    log.push("seeded seo/scorecard.config.json. Fill in the property, brand names and page types.");
  }
  const path = makefileOf(site);
  if (!includesScorecard(linesOf(path)) && !makeProblems(site)[0]?.includes("already has the target")) { appendLines(path, [MAKE_INCLUDE]); log.push("added the scorecard targets to " + basename(path)); }
  return { log, problems: makeProblems(site) };
}

const sha = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const walk = (root, dir = root) => readdirSync(dir).filter((n) => n !== ".DS_Store").flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(root, p) : [relative(root, p)];
}).sort();
const hashes = (root) => Object.fromEntries(walk(root).map((f) => [f, sha(join(root, f))]));
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
const put = (from, to, mode) => {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
  if (mode) chmodSync(to, mode);
};

export function repoOf(site) {
  const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd: site, encoding: "utf8" });
  if (top.status !== 0) throw new Error(site + " is not inside a git checkout. The hooks go in the repository's .githooks.");
  return top.stdout.trim();
}

const MAPS = new Set(["languages", "homeTypes", "analytics", "noindexPages", "rulesOff", "frontMatter.fields", "schema.required", "editorial.from", "editorial.referenceMatch"]);
const missing = (want, have, prefix) => Object.entries(want).flatMap(([k, v]) => {
  const name = prefix + k;
  if (have === null || typeof have !== "object" || !(k in have)) return [name];
  const isShape = v !== null && typeof v === "object" && !Array.isArray(v) && !MAPS.has(name);
  return isShape ? missing(v, have[k], name + ".") : [];
});

export function configProblems(config) {
  const example = readJson(join(SKILL, "assets", "site.config.example.json"));
  return missing(example, config, "").map((k) => CONFIG + " has no " + k + ". Copy it from assets/site.config.example.json and fill it in.");
}

const missingDispatchers = (repo) => ["pre-commit", "pre-push"].filter((h) => !existsSync(join(repo, ".githooks", h)))
  .map((h) => ".githooks/" + h + " is missing, so git runs none of the hooks beside it. Copy it from thulolab-setup, assets/githooks/, then run install.mjs again.");

export function check(dir) {
  const site = realpathSync(dir);
  const out = [];
  const lockPath = join(site, LOCK);
  if (!existsSync(lockPath)) return [LOCK + " is missing, so the kit was never installed here. Run node <thulolab-website>/scripts/install.mjs " + site + "."];
  const lock = readJson(lockPath);
  const repo = repoOf(site);
  const sides = [["kit", KIT, site, lock.files ?? {}], ["hooks", HOOKS, join(repo, ".githooks"), lock.hooks ?? {}]];
  for (const [label, from, to, locked] of sides) {
    const want = hashes(from);
    for (const [f, h] of Object.entries(want)) {
      const target = join(to, f), shown = relative(repo, target);
      if (!existsSync(target)) { out.push(shown + " is missing. Run install.mjs again."); continue; }
      const have = sha(target);
      if (have === h) continue;
      if (locked[f] && have !== locked[f]) out.push(shown + " was edited in this repo. Move the change into the kit in thulolab/skills, or into a site plug-in named in " + CONFIG + ", then run install.mjs.");
      else out.push(shown + " is older than the " + label + " in thulolab-website. Run install.mjs again.");
    }
    for (const f of Object.keys(locked)) if (!(f in want) && existsSync(join(to, f))) out.push(relative(repo, join(to, f)) + " is no longer in the " + label + ". Delete it.");
  }
  out.push(...missingDispatchers(repo), ...makeProblems(site));
  for (const f of lock.stale ?? []) if (existsSync(join(repo, f))) out.push(f + " is no longer in the kit. Delete it.");
  const pkgPath = join(site, "package.json");
  const scripts = existsSync(pkgPath) ? readJson(pkgPath).scripts ?? {} : {};
  for (const [name, cmd] of Object.entries(scriptsFor(scripts))) if (scripts[name] !== cmd) out.push("package.json script " + name + " is not " + JSON.stringify(cmd) + ". Run install.mjs again.");
  if (existsSync(join(site, CONFIG))) out.push(...configProblems(readJson(join(site, CONFIG))));
  return out;
}

export function install(dir) {
  const site = realpathSync(dir);
  const log = [];
  const configPath = join(site, CONFIG);
  if (!existsSync(configPath)) {
    put(join(SKILL, "assets", "site.config.example.json"), configPath);
    return { code: 1, log: ["wrote " + CONFIG + " from the example. Fill in every value for this site, then run install.mjs again."] };
  }
  const problems = configProblems(readJson(configPath));
  if (problems.length) return { code: 1, log: problems };
  const pkgPath = join(site, "package.json");
  if (!existsSync(pkgPath)) return { code: 1, log: ["package.json is missing. Create the Astro site first."] };
  const repo = repoOf(site);
  const old = existsSync(join(site, LOCK)) ? readJson(join(site, LOCK)) : { files: {}, hooks: {} };
  const files = hashes(KIT), hooks = hashes(HOOKS);
  for (const f of Object.keys(files)) put(join(KIT, f), join(site, f));
  for (const f of Object.keys(hooks)) put(join(HOOKS, f), join(repo, ".githooks", f), 0o755);
  log.push("copied " + Object.keys(files).length + " kit files and " + Object.keys(hooks).length + " hooks");
  const dropped = [
    ...(old.stale ?? []),
    ...Object.keys(old.files ?? {}).filter((f) => !(f in files)).map((f) => relative(repo, join(site, f))),
    ...Object.keys(old.hooks ?? {}).filter((f) => !(f in hooks)).map((f) => ".githooks/" + f),
  ];
  const back = new Set([...Object.keys(files).map((f) => relative(repo, join(site, f))), ...Object.keys(hooks).map((f) => ".githooks/" + f)]);
  const stale = [...new Set(dropped)].filter((f) => !back.has(f) && existsSync(join(repo, f))).sort();
  for (const f of stale) log.push("stale: " + f + " is no longer in the kit. Delete it.");
  const seeded = [];
  for (const [f, text] of Object.entries(SEEDS)) if (!existsSync(join(site, f))) { mkdirSync(dirname(join(site, f)), { recursive: true }); writeFileSync(join(site, f), text); seeded.push(f); }
  if (!existsSync(join(site, "seo/attestations.json"))) { put(join(SEO_ASSETS, "attestations.json"), join(site, "seo/attestations.json")); seeded.push("seo/attestations.json"); }
  if (!existsSync(join(site, "seo/checklist"))) for (const f of walk(join(SEO_ASSETS, "checklist"))) { put(join(SEO_ASSETS, "checklist", f), join(site, "seo/checklist", f)); seeded.push("seo/checklist/" + f); }
  if (!existsSync(join(site, "wrangler.jsonc"))) {
    const config = readJson(configPath);
    const text = readFileSync(join(SKILL, "assets", "wrangler.template.jsonc"), "utf8").replaceAll("__WORKER__", config.worker).replaceAll("__HOST__", new URL(config.origin).host);
    writeFileSync(join(site, "wrangler.jsonc"), text);
    seeded.push("wrangler.jsonc");
  }
  if (!existsSync(join(site, "seo/checklist-ids.txt"))) {
    execFileSync(process.execPath, ["scripts/check-seo.ts", "--write-ids"], { cwd: site, stdio: "pipe" });
    seeded.push("seo/checklist-ids.txt");
  }
  if (seeded.length) log.push("seeded " + seeded.join(", "));
  if (!existsSync(join(site, "seo/released-pages.txt"))) log.push("the site has no count of its released pages yet, and its build stops without one. Build it with node scripts/build.mjs, run node scripts/page-groups.ts migrate, then commit what it writes.");
  const pkg = readJson(pkgPath);
  const scripts = scriptsFor(pkg.scripts ?? {});
  const kept = stepsOf(scripts.verify);
  for (const step of stepsOf(pkg.scripts?.verify).filter((s) => !kept.includes(s))) log.push("dropped from verify: " + step + ". A site's own step is kept when it reads bun run <script> and the script is not the kit's.");
  pkg.scripts = { ...(pkg.scripts ?? {}), ...scripts };
  writeJson(pkgPath, pkg);
  writeJson(join(site, LOCK), stale.length ? { files, hooks, stale } : { files, hooks });
  const perWorktree = spawnSync("git", ["config", "--type=bool", "--get", "extensions.worktreeConfig"], { cwd: repo, encoding: "utf8" }).stdout.trim() === "true";
  spawnSync("git", ["config", ...(perWorktree ? ["--worktree"] : []), "core.hooksPath", ".githooks"], { cwd: repo });
  log.push(...seedMergeHook(repo));
  const scorecard = wireScorecard(site, readJson(configPath));
  log.push(...scorecard.log);
  const blocked = [...missingDispatchers(repo), ...scorecard.problems];
  if (blocked.length) return { code: 1, log: [...log, ...blocked] };
  return { code: 0, log };
}

const main = (argv) => {
  const checking = argv[0] === "--check";
  const target = checking ? argv[1] : argv[0];
  if (!target) {
    console.error("usage: node install.mjs <site dir> | node install.mjs --check <site dir>");
    return 2;
  }
  const site = resolve(target);
  if (checking) {
    const problems = check(site);
    for (const p of problems) console.log(p);
    console.log(problems.length ? "FAIL: " + problems.length + " drift problems" : "PASS: the site matches the kit");
    return problems.length ? 1 : 0;
  }
  const { code, log } = install(site);
  for (const line of log) console.log(line);
  return code;
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) process.exit(main(process.argv.slice(2)));
