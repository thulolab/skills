import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildKey } from "../build-cache-key.mjs";
import { builtRoot } from "../site-checks.ts";
import { git, web } from "./gate-files.ts";
import { CONFIG, ORIGIN, siteEnv } from "../../../site/lib/site-config.ts";

export type BuildIdentity = { site: string; origin: string; commit: string | null; dirty: boolean; inputs: string; output: string | null; files: number };

const rewritten = (): string[] => [siteEnv("STATE_FILE") ?? join(web, "tools/data/sitemap-lastmod.json"), ...CONFIG.build.rewritten.map((path) => join(web, path))];
const attempt = <T,>(fn: () => T): T | null => { try { return fn(); } catch { return null; } };

export function outputDigest(root = builtRoot()): { digest: string | null; files: number } {
  if (!existsSync(root)) return { digest: null, files: 0 };
  const all = readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => !e.isDirectory()).map((e) => join(e.parentPath, e.name)).sort();
  const hash = createHash("sha256");
  for (const file of all) hash.update(file.slice(root.length)).update("\0").update(createHash("sha256").update(readFileSync(file)).digest()).update("\0");
  return { digest: hash.digest("hex"), files: all.length };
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
