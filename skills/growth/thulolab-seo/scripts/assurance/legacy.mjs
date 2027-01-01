import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { KINDS } from "./kinds.mjs";

export const PLACES = { site: "seo/assurance", state: "assurance" };
export const RECORD = "upgrade.json";
const OUTPUTS = new Set(Object.values(KINDS).map(({ output }) => output));

export const sha = (data) => createHash("sha256").update(data).digest("hex");
export const shaOf = (path) => (existsSync(path) ? sha(readFileSync(path)) : null);

export function readRecord(path) {
  if (!existsSync(path)) return null;
  const record = JSON.parse(readFileSync(path, "utf8"));
  if (record?.version !== 1 || !Object.values(PLACES).includes(record.place) || !Array.isArray(record.legacy)) throw new Error(`${path} was written by another version of the skill.`);
  return record;
}

const recordAbove = (folder) => {
  for (let root = folder; ; root = dirname(root)) {
    for (const place of Object.values(PLACES)) {
      let record = null;
      try { record = readRecord(join(root, place, RECORD)); } catch { return null; }
      if (record?.place === place) return { root, record };
    }
    if (dirname(root) === root) return null;
  }
};

export const pinned = (root, record, folder, output) => record.legacy.find((entry) => entry.output === output && resolve(root, entry.path) === folder && entry.digest === shaOf(join(folder, output))) ?? null;

export function legacyOf(dir, from = dir) {
  const folder = realpathSync(dir), above = recordAbove(realpathSync(from)), outputs = readdirSync(folder).filter((name) => OUTPUTS.has(name));
  if (!above || !outputs.length) return null;
  const entries = outputs.map((output) => pinned(above.root, above.record, folder, output));
  return entries.every(Boolean) ? entries.map(({ why }) => why).join(" ") : null;
}
