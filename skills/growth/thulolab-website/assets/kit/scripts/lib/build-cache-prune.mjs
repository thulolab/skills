import { readdirSync, rmSync, statSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { stateSidecar } from "./build-cache-state.mjs";

export const KEEP_BUILDS = 10;
export const KEEP_HOURS = 6;

export function touchBuild(cached, now = new Date()) {
  utimesSync(cached, now, now);
}

export function pruneBuilds(cacheBase, now = Date.now()) {
  const builds = readdirSync(cacheBase, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const path = join(cacheBase, entry.name);
      return { path, used: statSync(path).mtimeMs };
    })
    .sort((a, b) => b.used - a.used);
  const old = builds.slice(KEEP_BUILDS).filter((build) => now - build.used > KEEP_HOURS * 3_600_000);
  for (const { path } of old) {
    rmSync(path, { recursive: true, force: true });
    rmSync(stateSidecar(path), { force: true });
  }
  return old.map((build) => build.path);
}
