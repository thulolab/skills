import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { CONFIG, envName, siteEnv } from "../../site/lib/site-config.ts";

export const INPUT_DIRS = ["site", "src", "public", "content", "integrations", "patches", "tools/data", "scripts/lib", ...CONFIG.build.inputDirs];
export const INPUT_FILES = ["site.config.json", "astro.config.mjs", "tsconfig.json", ".env", ".env.local", ".env.production", ".env.production.local", "package.json", "bun.lock", "tools/postbuild.mjs", "scripts/build.mjs", ...CONFIG.wrangler, ...CONFIG.postbuild, ...(CONFIG.release.reviews ? [CONFIG.release.reviews] : []), ...CONFIG.build.inputFiles];
const ENV_INPUTS = [envName("DRAFTS"), ...CONFIG.build.envInputs];
export const SKIP = new Set(["node_modules", "dist", ".astro", ".git", ".wrangler", ".logs", ".DS_Store"]);

function collect(dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const path = join(dir, entry.name);
    const kind = entry.isSymbolicLink() && existsSync(path) ? statSync(path) : entry;
    if (kind.isDirectory()) collect(path, out);
    else if (kind.isFile()) out.push(path);
  }
}

const releaseDay = () => siteEnv("TODAY") ?? new Date().toISOString().slice(0, 10) + "/" + new Date().toLocaleDateString("en-CA");

export const envInputs = () => [...new Set([...ENV_INPUTS, "NODE_ENV", "TZ", envName("STATE_READONLY"), ...Object.keys(process.env).filter((name) => name.startsWith("PUBLIC_"))])].sort();

function installedPackages(modules, out = []) {
  if (!existsSync(modules)) return out;
  for (const entry of readdirSync(modules, { withFileTypes: true })) {
    const path = join(modules, entry.name);
    if (entry.name === ".bun" || entry.name === ".pnpm") {
      for (const store of readdirSync(path)) installedPackages(join(path, store, "node_modules"), out);
    } else if (entry.name.startsWith(".") || !(entry.isDirectory() || entry.isSymbolicLink())) continue;
    else if (entry.name.startsWith("@")) installedPackages(path, out);
    else {
      if (existsSync(join(path, "package.json"))) out.push(join(path, "package.json"));
      if (entry.isDirectory()) installedPackages(join(path, "node_modules"), out);
    }
  }
  return out;
}

export function buildKey(web, repo, skip = []) {
  const files = [];
  for (const dir of INPUT_DIRS) if (existsSync(join(web, dir))) collect(join(web, dir), files);
  files.push(...INPUT_FILES.map((file) => join(web, file)));
  for (const path of CONFIG.build.repoFiles.map((name) => join(repo, name))) {
    if (existsSync(path) && statSync(path).isDirectory()) collect(path, files);
    else files.push(path);
  }
  const inputs = [...new Set(files)].filter((file) => !skip.includes(file) && existsSync(file)).sort();
  const hash = createHash("sha256").update("v2|" + process.version + "|" + releaseDay());
  for (const name of envInputs()) hash.update("\0" + name + "=" + (process.env[name] ?? ""));
  const add = (name, path) => {
    const bytes = readFileSync(path);
    hash.update("\0" + name + "\0" + bytes.length + "\0").update(bytes);
  };
  for (const file of [...inputs, ...installedPackages(join(web, "node_modules")).sort()]) add(relative(repo, file).split(sep).join("/"), file);
  const stateFile = siteEnv("STATE_FILE");
  if (stateFile && !skip.includes(stateFile)) {
    if (existsSync(stateFile)) add("STATE_FILE", stateFile);
    else hash.update("\0STATE_FILE missing");
  }
  if (process.env.SITE_CONFIG_FILE) add("SITE_CONFIG_FILE", process.env.SITE_CONFIG_FILE);
  return hash.digest("hex");
}
