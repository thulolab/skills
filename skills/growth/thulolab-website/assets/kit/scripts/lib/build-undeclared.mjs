import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { CONFIG } from "../../site/lib/site-config.ts";
import { envInputs, INPUT_DIRS, INPUT_FILES, SKIP } from "./build-cache-key.mjs";

const parts = (path) => path.split(sep);
const inside = (dir, path) => path === dir || path.startsWith(dir + sep);

function tailwindSources(css, web) {
  const text = readFileSync(css, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const named = [...text.matchAll(/(?:@source\s+|\bsource\(\s*)(["'])(.+?)\1/g)].map((m) => m[2]);
  const wholeSite = [...text.matchAll(/@import\s+["']tailwindcss["']([^;]*)/g)].some((m) => !/\bsource\(/.test(m[1]));
  const folders = named.map((source) => {
    const fixed = source.split(/[*?{[]/)[0];
    return resolve(dirname(css), fixed === source ? source : fixed.replace(/[^/]*$/, ""));
  });
  return wholeSite ? [...folders, web] : folders;
}

const CODE = /\.(?:astro|[cm]?[jt]sx?)$/;
const ENV_READ = /\b(?:process\.env|import\.meta\.env)(?:\?\.|\.)?(?:\[\s*["'`](\w+)["'`]\s*\]|(?<=\.)(\w+))/g;
const SET_BY_THE_BUILD = new Set(["CI", "WORKERS_CI", "SITE_CONFIG_FILE", "BUILD_READS_FILE", "MODE", "PROD", "DEV", "SSR", "BASE_URL", "SITE", "ASSETS_PREFIX"]);

function undeclaredVariables(paths) {
  const known = new Set(envInputs());
  const read = paths.filter((path) => CODE.test(path) && statSync(path).isFile()).flatMap((path) => [...readFileSync(path, "utf8").matchAll(ENV_READ)].map((m) => m[1] ?? m[2]));
  return [...new Set(read)].filter((name) => !known.has(name) && !SET_BY_THE_BUILD.has(name) && !name.startsWith("PUBLIC_")).sort();
}

export function undeclaredInputs(webPath, repoPath, readsFile) {
  const web = realpathSync(webPath), repo = realpathSync(repoPath);
  const lines = existsSync(readsFile) ? readFileSync(readsFile, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  if (!lines.includes("bundle")) return ["The build did not record the files it bundled. Add the kit's integrations/sitemap.ts to integrations in astro.config.mjs."];
  const real = (path) => (existsSync(path) ? [realpathSync(path)] : []);
  const dirs = [...INPUT_DIRS.map((dir) => join(web, dir)), ...CONFIG.build.repoFiles.map((path) => join(repo, path))].flatMap(real);
  const files = new Set(INPUT_FILES.map((file) => join(web, file)).flatMap(real));
  const own = [...new Set(lines.flatMap(real))].filter((path) => inside(repo, path) && !parts(path).includes("node_modules"));
  const scanned = own.filter((path) => path.endsWith(".css") && statSync(path).isFile()).flatMap((css) => tailwindSources(css, web)).flatMap(real);
  const declared = (path) => files.has(path) || dirs.some((dir) => inside(dir, path) && !parts(relative(dir, path)).some((name) => SKIP.has(name)));
  const made = [join(web, "dist"), join(web, ".astro")];
  const variables = undeclaredVariables(own).map((name) => "The build read the environment variable " + name + ", which the build cache leaves out, so a changed value would reuse the old build. Add \"" + name + "\" to build.envInputs in site.config.json.");
  const undeclared = [...new Set([...own, ...scanned])]
    .filter((path) => !declared(path) && !made.some((dir) => inside(dir, path)) && !path.endsWith(sep + ".DS_Store")).sort()
    .map((path) => {
      if (path === web) return "The build reads the whole website folder. Name the folders it needs: in CSS, @import \"tailwindcss\" source(none) with an @source for each.";
      const site = inside(web, path);
      const key = !site ? "repoFiles" : statSync(path).isDirectory() ? "inputDirs" : "inputFiles";
      const name = parts(relative(site ? web : repo, path)).join("/");
      return "The build read " + parts(relative(repo, path)).join("/") + ", which is not a declared input. Add \"" + name + "\" to build." + key + " in site.config.json.";
    });
  return [...undeclared, ...variables];
}
