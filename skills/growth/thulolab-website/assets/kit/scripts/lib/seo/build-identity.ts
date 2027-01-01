import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { buildKey } from "../build-cache-key.mjs";
import { builtRoot } from "../site-checks.ts";
import { git, web } from "./gate-files.ts";
import { CONFIG, ORIGIN, siteEnv } from "../../../site/lib/site-config.ts";

export type BuildIdentity = { site: string; origin: string; commit: string | null; dirty: boolean; inputs: string; output: string | null; files: number };

const rewritten = (): string[] => [siteEnv("STATE_FILE") ?? join(web, "tools/data/sitemap-lastmod.json"), ...CONFIG.build.rewritten.map((path) => join(web, path))];
const attempt = <T,>(fn: () => T): T | null => { try { return fn(); } catch { return null; } };

export type BuiltFile = { path: string; sha256: string };

export const deployedRoot = (built: string): string => resolve(built, ...CONFIG.paths.built.split("/").filter(Boolean).slice(1).map(() => ".."));

export function builtFiles(root = deployedRoot(builtRoot())): BuiltFile[] {
  const walk = (dir: string, above: string[]): string[] => {
    const real = realpathSync(dir);
    if (above.includes(real)) throw new Error(dir + " links back to a folder it is in, so the build has no end.");
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path, [...above, real]) : [path];
    });
  };
  return walk(root, []).map((path) => ({ path: relative(root, path).split(sep).join("/"), sha256: createHash("sha256").update(readFileSync(path)).digest("hex") }))
    .sort((a, b) => (a.path < b.path ? -1 : 1));
}

export const digestOf = (files: BuiltFile[]): string => createHash("sha256").update(files.map((f) => f.path + "\0" + f.sha256 + "\n").join("")).digest("hex");

export function outputDigest(root = deployedRoot(builtRoot())): { digest: string | null; files: number } {
  if (!existsSync(root)) return { digest: null, files: 0 };
  const all = builtFiles(root);
  return { digest: digestOf(all), files: all.length };
}

export function buildIdentity(): BuildIdentity {
  const output = outputDigest();
  return {
    site: CONFIG.name, origin: ORIGIN,
    commit: attempt(() => git("rev-parse", "HEAD").trim()),
    dirty: (attempt(() => git("status", "--porcelain", "--", ".").trim()) ?? "") !== "",
    inputs: buildKey(web, resolve(web, ".."), rewritten()),
    output: output.digest, files: output.files,
  };
}
