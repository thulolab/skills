import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { folder, withConfig } from "./with-config.mjs";

const page = (words) => "<html><head><title>T</title></head><body>" + words + "</body></html>";
const link = (href) => page('<a class="x" href="' + href + '">New</a>');
const article = (path, published) => "---\ntitle: N\npath: " + path + "\npublished: " + published + "\n---\nBody\n";
const many = (words) => Object.fromEntries(Array.from({ length: 21 }, (_, i) => ["p" + i + "/index.html", words(i)]));

for (const [layout, module, name, listing] of [
  ["by-language", "sitemap-by-language", "writeSitemapsByLanguage", "sitemap-en.xml"],
  ["single", "sitemap", "writeSitemap", "sitemap.xml"],
]) {
  const write = (pages, state, day, published = "2026-12-24") => {
    const root = folder(pages);
    const site = folder({ "content/new.md": article("/new/", published), "state.json": JSON.stringify(state) });
    const result = withConfig({ sitemap: { layout } },
      "import { " + name + ' } from "./integrations/' + module + '.ts"; process.stdout.write(JSON.stringify(await ' + name + "(" + JSON.stringify(root) + ", { ci: true, site: " + JSON.stringify(site) + " })));",
      { SITE_TODAY: day, SITE_STATE_FILE: join(site, "state.json"), SITE_STATE_READONLY: "1" });
    return { ...result, xml: readFileSync(join(root, listing), "utf8") };
  };
  const recorded = (lastmod) => ({ "/": { hash: "old", lastmod } });

  test(layout + ": pages that link to an article released since the last record do not stop the build", () => {
    const pages = { "new/index.html": page("New"), ...many((i) => link(i % 2 ? "/new/" : "https://example.test/new/#top")) };
    const { warnings, xml } = write(pages, recorded("2026-12-23"), "2026-12-26");
    assert.deepEqual(warnings, []);
    assert.deepEqual(new Set([...xml.matchAll(/<lastmod>([^<]+)/g)].map((m) => m[1])), new Set(["2026-12-24"]));
  });

  test(layout + ": on a release day, changed pages that do not link to the new article still stop the build", () => {
    const pages = { "new/index.html": page("New"), ...many((i) => page("edited " + i)) };
    assert.throws(() => write(pages, recorded("2026-12-23"), "2026-12-24"), /21 pages are not in tools\/data\/sitemap-lastmod\.json/);
  });

  test(layout + ": an article dated on or before the last record is a forgotten commit, so its pages still count", () => {
    assert.throws(() => write(many(() => link("/new/")), recorded("2026-12-24"), "2026-12-26"), /21 pages are not in/);
  });
}
