import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CONFIG } from "../site/lib/site-config.ts";

const web = fileURLToPath(new URL("..", import.meta.url));
const dist = resolve(web, "dist");
const root = resolve(web, CONFIG.paths.built);
if (!existsSync(join(root, "index.html"))) {
  console.error(CONFIG.paths.built + "/index.html is not in the build. paths.built in site.config.json must name the folder Astro writes (outDir).");
  process.exit(1);
}
const plugins = await Promise.all(CONFIG.postbuild.map((p) => import(pathToFileURL(resolve(web, p)).href)));
copyFileSync(resolve(web, "public/_headers"), join(dist, "_headers"));

const code = readdirSync(root).filter((n) => n.endsWith(".js"));
const { transformSync } = code.length ? await import("esbuild") : {};
for (const name of code) {
  const path = join(root, name);
  writeFileSync(path, transformSync(readFileSync(path, "utf8"), { minify: true, target: "es2022", legalComments: "none" }).code);
}
for (const plugin of plugins) await plugin.default?.({ root, dist });
const rewrites = plugins.map((plugin) => plugin.page).filter(Boolean);

const problems = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith(".html")) {
      const before = readFileSync(path, "utf8");
      const html = rewrites.reduce((text, rewrite) => rewrite(text), before);
      if (html !== before) writeFileSync(path, html);
      for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) {
        if (!/\ssrc=/.test(tag) && !/type="application\/ld\+json"/.test(tag)) problems.push(path + ": inline " + tag + ". The Content-Security-Policy blocks inline code: move it to a file under " + CONFIG.paths.public + "/ and load it with src.");
      }
      for (const [tag] of html.matchAll(/<style\b[^>]*>/g)) problems.push(path + ": inline " + tag + ". The Content-Security-Policy blocks inline styles.");
      if (/\sstyle="/.test(html)) problems.push(path + ": style attribute. The Content-Security-Policy blocks inline styles.");
    }
  }
};
walk(root);
if (problems.length) {
  console.error(problems.slice(0, 20).join("\n") + (problems.length > 20 ? "\n... and " + (problems.length - 20) + " more" : ""));
  process.exit(1);
}
