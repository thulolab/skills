import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const site = resolve(import.meta.dirname, "../..");
const places = [resolve(site, ".."), site, homedir()].flatMap((root) => [".agents/skills", ".claude/skills"].map((folder) => join(root, folder, "thulolab-seo")));

export function seoScript(name) {
  const chosen = process.env.THULOLAB_SEO_DIR ? [resolve(process.env.THULOLAB_SEO_DIR)] : places;
  const script = chosen.map((path) => join(path, "scripts", name)).find(existsSync);
  if (!script) throw new Error("thulolab-seo with scripts/" + name + " is not in " + chosen.join(", ") + ". Install or update the skill, or set THULOLAB_SEO_DIR to its folder.");
  return script;
}
