import { copyFileSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
copyFileSync(fileURLToPath(new URL("../public/_headers", import.meta.url)), join(dist, "_headers"));

for (const name of readdirSync(dist).filter((n) => n.endsWith(".js"))) {
  const path = join(dist, name);
  writeFileSync(path, transformSync(readFileSync(path, "utf8"), { minify: true, target: "es2022", legalComments: "none" }).code);
}

const problems = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith(".html")) {
      const html = readFileSync(path, "utf8");
      for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) {
        if (!/\ssrc=/.test(tag) && !/type="application\/ld\+json"/.test(tag)) problems.push(path + ": inline " + tag + ". The Content-Security-Policy blocks inline code: move it to a file under public/ and load it with src.");
      }
      for (const [tag] of html.matchAll(/<style\b[^>]*>/g)) problems.push(path + ": inline " + tag + ". The Content-Security-Policy blocks inline styles.");
      if (/\sstyle="/.test(html)) problems.push(path + ": style attribute. The Content-Security-Policy blocks inline styles.");
    }
  }
};
walk(dist);
if (problems.length) {
  console.error(problems.slice(0, 20).join("\n") + (problems.length > 20 ? "\n... and " + (problems.length - 20) + " more" : ""));
  process.exit(1);
}
