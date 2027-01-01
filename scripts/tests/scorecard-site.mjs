import { spawnSync } from "node:child_process";
import { chmodSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { digest, stable } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { makeSite, put, urlFile, page } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";

export const CLI = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/scorecard.mjs");
export const HOME = { url: "/", body: '<a href="/a/">First example</a> <a href="/b/">Second example</a>' };
export const A = { url: "/a/", title: "First example page to read" }, B = { url: "/b/", title: "Second example page to read" };
export const GONE = '<a href="/gone/">Old guide</a>';

export function site(pages = [HOME, A, B], more = {}) {
  const made = makeSite(pages, more);
  put(made.site, "scripts/build.mjs", "");
  const path = join(made.site, "seo/scorecard.config.json");
  const set = (fn) => { const c = JSON.parse(readFileSync(path, "utf8")); fn(c); writeFileSync(path, JSON.stringify(c)); };
  set((c) => Object.assign(c, { search: null, brand: null, links: null, answers: null }));
  const env = { ...process.env, SITE_CACHE: join(made.repo, "cache"), SCORECARD_HOME: join(made.repo, "state") };
  delete env.SITE_CONFIG_FILE;
  const { site: id } = JSON.parse(readFileSync(path, "utf8"));
  const go = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args, "--site", made.site], { encoding: "utf8", env }); return { ...r, json: r.stdout.startsWith("{") ? JSON.parse(r.stdout) : null }; };
  return { ...made, go, set, env, state: join(made.repo, "state", id), draw: (p) => put(made.site, urlFile(p.url), page(p)) };
}
export const runsOf = (s) => readdirSync(join(s.state, "runs")).sort();
export const setHistory = (s, fn) => {
  const path = join(s.state, "history.json"), { seal: _seal, ...history } = JSON.parse(readFileSync(path, "utf8"));
  fn(history);
  writeFileSync(path, JSON.stringify({ ...history, seal: digest(history) }));
};
export const shape = (s) => readdirSync(s.state, { recursive: true }).sort().map((f) => { try { return [f, digest(readFileSync(join(s.state, f), "latin1"))]; } catch { return [f, "folder"]; } });
export const rewrite = (s, fn, seal = true) => {
  const name = runsOf(s).filter((f) => f.endsWith(".json.gz")).at(-1), path = join(s.state, "runs", name), stored = JSON.parse(gunzipSync(readFileSync(path)));
  fn(stored.snapshot);
  if (seal) stored.digest = digest(stored.snapshot);
  chmodSync(path, 0o600);
  writeFileSync(path, gzipSync(stable(stored)));
};
