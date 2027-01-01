import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { install } from "../scripts/install.mjs";

const SKILL = resolve(import.meta.dirname, "..");
const SEO = resolve(SKILL, "../thulolab-seo");
const example = JSON.parse(readFileSync(join(SKILL, "assets/site.config.example.json"), "utf8"));
const ORIGIN = "https://example.test";

export const page = ({ url, title = "A calm guide to example pages", description = "d".repeat(130), h1 = title, robots = "", canonical = ORIGIN + url, body = "", type = "website" }) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><meta name="description" content="${description}">${robots ? `<meta name="robots" content="${robots}">` : ""}<meta property="og:type" content="${type}">${canonical ? `<link rel="canonical" href="${canonical}">` : ""}</head><body><a href="#main">Skip</a><header></header><nav aria-label="Main"><a href="/">Home page</a></nav><main id="main" tabindex="-1"><h1>${h1}</h1>${body}</main><footer></footer></body></html>`;

export const put = (root, path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};

export const urlFile = (url) => `dist${url === "/" ? "/index.html" : url.endsWith("/") ? url + "index.html" : url + ".html"}`;

export function makeSite(pages, { external = [], baseline = {}, config: own = {} } = {}) {
  const repo = mkdtempSync(join(tmpdir(), "kit-gate-"));
  const site = join(repo, "website");
  const config = { ...example, languages: { en: "en" }, knownRoutes: ["/"], noindexPages: {}, gate: { external: external.map(([name]) => [name, `${name}.mjs`, []]) }, ...own };
  put(site, "site.config.json", JSON.stringify(config));
  put(site, "package.json", '{"name":"x","type":"module"}');
  put(site, "content/.keep", "");
  put(site, "seo/baseline.json", JSON.stringify(baseline));
  for (const hook of ["pre-commit", "pre-push"]) put(repo, ".githooks/" + hook, "#!/bin/sh\n");
  for (const [name, code] of external) put(site, `scripts/${name}.mjs`, code);
  for (const p of pages) put(site, urlFile(p.url), page(p));
  execFileSync("git", ["init", "-q"], { cwd: repo });
  const { code, log } = install(site);
  if (code !== 0) throw new Error(log.join("\n"));
  execFileSync("git", ["add", "-A"], { cwd: repo });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=/dev/null", "commit", "-qm", "site"], { cwd: repo });
  return { repo, site };
}

export function gate(site, ...args) {
  const out = join(site, "..", `gate-${process.hrtime.bigint()}.json`);
  const env = { ...process.env, SITE_CACHE: join(site, "..", "cache"), THULOLAB_SEO_DIR: SEO };
  delete env.SITE_CONFIG_FILE;
  const run = spawnSync(process.execPath, ["scripts/check-seo.ts", "--json", out, "--run-id", "r1", ...args], { cwd: site, encoding: "utf8", env });
  return { ...run, json: existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : null };
}

export const unit = (json, id) => json.evidence.units.find((u) => u.id === id);
export const routesOf = (json, list) => list.map((i) => json.evidence.routes[i].route);

export function inside(site, code) {
  const env = { ...process.env, SITE_CACHE: join(site, "..", "cache"), THULOLAB_SEO_DIR: SEO };
  delete env.SITE_CONFIG_FILE;
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", code], { cwd: site, encoding: "utf8", env });
  if (run.status !== 0) throw new Error(run.stderr);
  return JSON.parse(run.stdout);
}
