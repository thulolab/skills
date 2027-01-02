import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import { cacheDir, envName } from "../../site/lib/site-config.ts";

export interface CachedResult { stdout: string; code: number }

const ROOT = resolve(cacheDir(), "checks-v1");

function cachePath(name: string, key: string): string {
  return resolve(ROOT, name, key.slice(0, 2), key + ".json");
}

export function readCached(name: string, key: string): CachedResult | null {
  const path = cachePath(name, key);
  try {
    const value = JSON.parse(readFileSync(path, "utf8"));
    if (typeof value?.stdout === "string" && typeof value?.code === "number") return value;
  } catch { /* miss */ }
  return null;
}

export function writeCached(name: string, key: string, result: CachedResult): void {
  try {
    const path = cachePath(name, key);
    if (existsSync(path)) return;
    mkdirSync(resolve(path, ".."), { recursive: true });
    const tmp = path + "." + process.pid + "." + Math.random().toString(36).slice(2) + ".tmp";
    writeFileSync(tmp, JSON.stringify(result));
    renameSync(tmp, path);
  } catch { /* cache failure never fails the check */ }
}

const relPath = (base: string, path: string) => relative(base, path).split(sep).join("/");

export function statFiles(hash: ReturnType<typeof createHash>, base: string, paths: string[]): void {
  for (const path of paths) {
    try {
      const st = statSync(path);
      hash.update(relPath(base, path)).update("\0").update(String(st.size)).update("\0").update(String(st.mtimeMs)).update("\0");
    } catch {
      hash.update(relPath(base, path)).update("\0missing\0");
    }
  }
}

const LEFT_OUT = new Set(["node_modules", ".astro", ".git", ".wrangler", ".logs", ".DS_Store"]);

export function filesIn(dir: string, above: string[] = []): string[] {
  if (!existsSync(dir)) return [];
  const real = realpathSync(dir);
  if (above.includes(real)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((e) => !LEFT_OUT.has(e.name)).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => {
    const path = resolve(dir, e.name);
    const folder = e.isDirectory() || (e.isSymbolicLink() && existsSync(path) && statSync(path).isDirectory());
    return folder ? filesIn(path, [...above, real]) : [path];
  });
}

export function siteState(hash: ReturnType<typeof createHash>, site: string): void {
  for (const name of Object.keys(process.env).filter((n) => n.startsWith(envName("")) && n !== envName("CACHE")).sort()) hash.update("\0" + name + "=" + process.env[name]);
  const own = process.env.SITE_CONFIG_FILE;
  if (own) hash.update("\0config\0").update(readFileSync(own));
  statFiles(hash, site, filesIn(site));
}

export function parseArgsEcho(original: typeof console.log): { lines: string[]; restore: () => string } {
  const lines: string[] = [];
  console.log = (...args: unknown[]) => lines.push(args.map((a) => typeof a === "string" ? a : String(a)).join(" "));
  return { lines, restore: () => { console.log = original; return lines.length ? lines.join("\n") + "\n" : ""; } };
}
