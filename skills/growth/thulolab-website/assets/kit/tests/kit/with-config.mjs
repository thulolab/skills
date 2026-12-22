import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const WEB = resolve(import.meta.dirname, "../..");
const BASE = JSON.parse(readFileSync(join(import.meta.dirname, "site.config.json"), "utf8"));

const merge = (base, over) => Object.fromEntries(Object.entries({ ...base, ...over }).map(([key, value]) => {
  const isShape = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  return [key, isShape(base[key]) && isShape(over[key]) ? { ...base[key], ...over[key] } : value];
}));

export function folder(files) {
  const root = mkdtempSync(join(tmpdir(), "kit-config-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

export function withConfig(over, code, env = {}) {
  const file = join(folder({ "site.config.json": JSON.stringify(merge(BASE, over)) }), "site.config.json");
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", code], { cwd: WEB, encoding: "utf8", env: { ...process.env, SITE_CONFIG_FILE: file, ...env } });
  if (run.status !== 0) throw new Error(run.stdout + run.stderr);
  return JSON.parse(run.stdout);
}
