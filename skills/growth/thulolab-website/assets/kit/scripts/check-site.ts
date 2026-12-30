#!/usr/bin/env node

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { CONTENT, PUBLIC, ROOT, ORIGIN } from "../site/lib/paths.ts";
import { listArticles, isOut, today } from "../site/lib/release.ts";
import { unescapeHtml } from "../site/lib/py-text.ts";
import { htmlFile, loadDocs, indexable, type Doc } from "./lib/content-doc.ts";
import { discoveryErrors, headErrors, headerErrors, idErrors, linkErrors, manifestErrors, srcsetErrors } from "./lib/site-rules.ts";
import { definedClasses, htmlClasses, scriptClasses, scriptStyleErrors, sourceErrors, stylesheetErrors, unknownClasses, unsetDataVariantErrors } from "./lib/style-rules.ts";
import { builtRoot } from "./lib/site-checks.ts";
import { judge, pruneBaseline, readJson, type Baseline } from "./lib/content-state.ts";
import { dashErrors } from "./lib/site-copy.ts";
import { sitemapImages } from "../site/lib/sitemap-images.ts";
import { pathToFileURL } from "node:url";
import { CONFIG, ORIGIN_PATTERN } from "../site/lib/site-config.ts";

const PAGE_CHECKS: ((doc: Doc, raw: string) => string[])[] = await Promise.all(CONFIG.pageChecks.map(async (p) => (await import(pathToFileURL(resolve(ROOT, p)).href)).default));

export function feedMembers(path: string, listed: Set<string>, released: string[], lang: string, hidden: Record<string, string> = CONFIG.noindexPages): string[] {
  const own = new Set(released);
  return [
    ...released.filter((p) => !listed.has(p) && !Object.hasOwn(hidden, p)).map((p) => path + ": misses released page " + p),
    ...[...listed].filter((p) => !own.has(p)).map((p) => path + ": lists " + p + ", which is not a released " + lang + " article."),
    ...[...listed].filter((p) => own.has(p) && Object.hasOwn(hidden, p)).map((p) => path + ": lists " + p + ", which is hidden from search."),
  ];
}

type DocMap = Record<string, Doc>;

function sitemapsByLanguage(root: string, errors: string[]): string {
  const index = readFileSync(join(root, "sitemap.xml"), "utf8");
  if (!index.includes("<sitemapindex")) errors.push("sitemap.xml is not a sitemap index.");
  return [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => {
    const child = join(root, pathOf(loc));
    if (loc.startsWith(ORIGIN + "/") && existsSync(child)) return readFileSync(child, "utf8");
    errors.push("sitemap.xml lists " + loc + ", which is not built.");
    return "";
  }).join("\n");
}

function parseSitemap(root: string): { locs: Set<string>; images: Map<string, Set<string>>; errors: string[] } {
  const file = join(root, "sitemap.xml");
  const errors: string[] = [];
  const locs = new Set<string>();
  const images = new Map<string, Set<string>>();
  if (!existsSync(file)) return { locs, images, errors: [CONFIG.paths.built + "/sitemap.xml is missing."] };
  const xml = CONFIG.sitemap.layout === "single" ? readFileSync(file, "utf8") : sitemapsByLanguage(root, errors);
  if (!xml.includes("<urlset") || !xml.includes("</urlset>")) errors.push("sitemap.xml is not a urlset document.");
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const entry = m[1];
    const loc = /<loc>([^<]+)<\/loc>/.exec(entry)?.[1];
    const lastmod = /<lastmod>([^<]+)<\/lastmod>/.exec(entry)?.[1];
    if (!loc) { errors.push("a sitemap entry has no <loc>."); continue; }
    let path = "";
    try {
      const url = new URL(loc);
      if (url.origin !== ORIGIN) errors.push("sitemap lists " + loc + " from another host.");
      path = url.pathname;
    } catch { errors.push("sitemap <loc> is not a URL: " + loc); continue; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod ?? "")) errors.push("sitemap entry " + path + " has no ISO lastmod.");
    if (locs.has(path)) errors.push("sitemap lists " + path + " more than once.");
    locs.add(path);
    const set = new Set<string>();
    for (const im of entry.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
      try { set.add(new URL(im[1]).pathname); } catch { errors.push("sitemap image for " + path + " is not a URL: " + im[1]); }
    }
    if (set.size) images.set(path, set);
  }
  return { locs, images, errors };
}

const pageImages = (raw: string): Set<string> => new Set(sitemapImages(raw).map(pathOf));

function feedLinks(xml: string, atom: boolean): string[] {
  const out: string[] = [];
  if (atom) {
    for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
      const link = /<link\b[^>]*href="([^"]+)"/.exec(m[1])?.[1] ?? /<id>([^<]+)<\/id>/.exec(m[1])?.[1];
      if (link) out.push(link);
    }
  } else {
    for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const link = /<link>([^<]+)<\/link>/.exec(m[1])?.[1];
      if (link) out.push(unescapeHtml(link));
    }
  }
  return out;
}

function pathOf(url: string): string {
  try { return new URL(url).pathname; } catch { return url; }
}

function filesUnder(dir: string, extensions: string[]): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && extensions.some((ext) => entry.name.endsWith(ext)))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

function styleErrors(root: string): string[] {
  const rel = (file: string) => relative(ROOT, file).split(sep).join("/");
  const read = (file: string) => readFileSync(file, "utf8");
  const errors: string[] = [];
  const stylesheet = join(ROOT, "site/styles/global.css");
  if (!existsSync(stylesheet)) return ["site/styles/global.css is missing."];
  errors.push(...stylesheetErrors("site/styles/global.css", read(stylesheet)));
  const scripts = filesUnder(PUBLIC, [".js"]).filter((file) => dirname(file) === PUBLIC);
  const sources = [
    ...filesUnder(join(ROOT, "site"), [".astro", ".ts", ".css"]),
    ...filesUnder(CONTENT, [".md"]),
    ...filesUnder(join(ROOT, "src"), [".js"]),
    ...filesUnder(PUBLIC, [".css"]),
    ...scripts,
  ];
  for (const file of sources) if (!CONFIG.style.mailFiles.includes(rel(file))) errors.push(...sourceErrors(rel(file), read(file)));
  for (const file of scripts) errors.push(...scriptStyleErrors(rel(file), read(file)));
  const defined = definedClasses(filesUnder(root, [".css"]).map(read).join("\n"));
  for (const file of scripts) for (const name of new Set(unknownClasses(scriptClasses(read(file)), defined))) errors.push(rel(file) + ': class "' + name + '" has no Tailwind rule. Use Tailwind utilities, and a data- attribute for a script hook or state.');
  const pages = filesUnder(root, [".html"]).map((file) => ({ path: "/" + relative(root, file).split(sep).join("/"), html: read(file) }));
  const classes = pages.map((page) => htmlClasses(page.html));
  const seen = new Map<string, string>();
  for (let i = 0; i < pages.length; i++) for (const name of unknownClasses(classes[i], defined)) if (!seen.has(name)) seen.set(name, pages[i].path);
  for (const [name, where] of seen) errors.push(where + ': class "' + name + '" has no Tailwind rule. Use Tailwind utilities, and a data- attribute for a script hook or state.');
  errors.push(...unsetDataVariantErrors(pages, scripts.map(read), classes));
  return errors;
}

export function pruneSiteBaseline(path: string, dashes: [string, string, string][], held: Set<string>): number {
  const baseline = readJson<Baseline>(path, {});
  if (!baseline["copy.dashes"]) return 0;
  const { "copy.dashes": _own, ...elsewhere } = baseline;
  return pruneBaseline(path, baseline, dashes, elsewhere, held);
}

function main(): number {
  const { values } = parseArgs({ options: { root: { type: "string" }, headers: { type: "string" }, quiet: { type: "boolean" }, "prune-baseline": { type: "boolean" } } });
  const root = resolve(values.root ?? builtRoot());
  if (!existsSync(join(root, "index.html"))) {
    console.error("FAIL: " + CONFIG.paths.built + " is not built. Run node scripts/build.mjs first.");
    return 1;
  }
  const problems: string[] = [];
  const docs = loadDocs(root);
  const pages = Object.entries(docs);
  const day = today();
  const articles = listArticles();
  const held = articles.filter((a) => a.meta.draft !== "yes" && !isOut(a, day));
  const released = articles.filter((a) => a.meta.draft !== "yes" && isOut(a, day));
  const heldPaths = new Set(held.map((a) => a.path));

  for (const a of held) {
    if (existsSync(htmlFile(root, a.path))) problems.push(a.path + (a.reviewed ? ": held page (published " + a.published + ") was built before its date." : ": was built, and " + CONFIG.release.reviews + " has no review of it."));
  }
  for (const a of released) {
    if (!existsSync(htmlFile(root, a.path))) problems.push(a.path + ": released page (published " + a.published + ") is not built.");
  }

  const dashes: [string, string, string][] = [];
  const sitemap = parseSitemap(root);
  problems.push(...sitemap.errors);

  for (const [url, doc] of pages) {
    const file = htmlFile(root, url);
    const raw = existsSync(file) ? readFileSync(file, "utf8") : "";
    const isIndex = indexable(doc);
    if (!doc.title.trim()) problems.push(url + ": no title");
    if (isIndex && !doc.meta.description) problems.push(url + ": no meta description");
    if (isIndex && !doc.canonical) problems.push(url + ": no canonical link");
    else if (isIndex && doc.canonical !== ORIGIN + url) problems.push(url + ": canonical is " + doc.canonical + ", expected " + ORIGIN + url);
    if (isIndex && raw.includes("[CHECK:")) problems.push(url + ": indexable page still carries a [CHECK: ...] marker");
    for (const img of doc.images) {
      if (!Object.hasOwn(img, "alt")) problems.push(url + ": image without alt " + (img.src ?? ""));
    }
    problems.push(...linkErrors(url, raw, root));
    problems.push(...idErrors(url, raw));
    problems.push(...srcsetErrors(url, raw, root));
    problems.push(...headErrors(url, raw));
    dashes.push(...dashErrors(doc, raw).map((message): [string, string, string] => ["copy.dashes", url, message]));
    for (const check of PAGE_CHECKS) problems.push(...check(doc, raw));
    for (const link of doc.links) {
      if (link.href.startsWith("/") && !link.href.startsWith("//")) {
        const path = pathOf(link.href.split("#")[0].split("?")[0]);
        if (heldPaths.has(path)) problems.push(url + ": links to held page " + path);
      }
    }
    for (const m of raw.matchAll(new RegExp('(?:content|href|src)="(?:' + ORIGIN_PATTERN + ')?(/share/[^"]+)"', "g"))) {
      const target = join(root, m[1].replace(/^\/+/, ""));
      if (!existsSync(target)) problems.push(url + ": share image " + m[1] + " is missing from the build");
    }
    for (const m of raw.matchAll(new RegExp('<meta\\b[^>]*\\b(?:property|name)="(?:og:image|twitter:image)"[^>]*\\bcontent="' + ORIGIN_PATTERN + '(/share/[^"]+)"', "g"))) {
      if (!existsSync(join(root, m[1].replace(/^\/+/, "")))) problems.push(url + ": social image " + m[1] + " is missing from the build");
    }
    if (isIndex) {
      const lang = Object.keys(CONFIG.languages).find((l) => l !== "en" && url.startsWith("/" + l + "/")) ?? "en";
      const prefix = lang === "en" ? "/" : "/" + lang + "/";
      for (const kind of CONFIG.feeds.includes(lang) ? ["rss.xml", "atom.xml"] : []) {
        const href = prefix + kind;
        if (!raw.includes('href="' + href + '"')) problems.push(url + ": does not advertise " + href);
        if (!existsSync(join(root, href.replace(/^\/+/, "")))) problems.push(href + ": feed file is missing from the build");
      }
    }
  }

  const indexableUrls = new Set(pages.filter(([, d]) => indexable(d)).map(([u]) => u));
  for (const loc of sitemap.locs) {
    if (loc.endsWith(".pdf") ? !existsSync(join(root, decodeURIComponent(loc))) : !indexableUrls.has(loc)) problems.push("sitemap lists " + loc + ", which is not an indexable built page.");
  }
  if (CONFIG.sitemap.layout === "by-language") {
    for (const file of filesUnder(root, [".pdf"])) {
      const url = "/" + relative(root, file).split(sep).join("/");
      if (!sitemap.locs.has(url)) problems.push(url + ": PDF missing from the sitemap.");
    }
  }
  for (const url of indexableUrls) {
    if (!sitemap.locs.has(url)) problems.push(url + ": indexable but missing from sitemap.xml");
    const file = htmlFile(root, url);
    const raw = existsSync(file) ? readFileSync(file, "utf8") : "";
    const expected = pageImages(raw);
    const listed = sitemap.images.get(url) ?? new Set<string>();
    for (const image of expected) if (!listed.has(image)) problems.push(url + ": image " + image + " is missing from sitemap.xml");
    for (const image of listed) if (!expected.has(image)) problems.push(url + ": sitemap lists image " + image + " that the page does not hold");
  }
  for (const url of heldPaths) {
    if (sitemap.locs.has(url)) problems.push("sitemap lists held page " + url);
  }

  for (const [lang, feed] of CONFIG.feeds.map((l) => [l, l === "en" ? ["/rss.xml", "/atom.xml"] : ["/" + l + "/rss.xml", "/" + l + "/atom.xml"]]) as [string, string[]][]) {
    const own = released.filter((a) => (a.lang ?? "en") === lang).map((a) => a.path);
    for (const kind of ["rss", "atom"]) {
      const path = feed[kind === "rss" ? 0 : 1];
      const file = join(root, path.replace(/^\/+/, ""));
      if (!existsSync(file)) { problems.push(path + ": feed is missing."); continue; }
      const xml = readFileSync(file, "utf8");
      if (!xml.startsWith("<?xml")) problems.push(path + ": is not XML.");
      if (kind === "rss" && (!xml.includes("<rss") || !xml.includes("</rss>"))) problems.push(path + ": is not an RSS feed.");
      if (kind === "atom" && (!xml.includes("<feed") || !xml.includes("</feed>"))) problems.push(path + ": is not an Atom feed.");
      const urls = feedLinks(xml, kind === "atom").map(pathOf);
      const listed = new Set(urls);
      for (const heldPath of heldPaths) if (listed.has(heldPath)) problems.push(path + ": lists held page " + heldPath);
      problems.push(...feedMembers(path, listed, own, lang));
      for (const p of listed) if (own.includes(p) && !existsSync(htmlFile(root, p))) problems.push(path + ": lists " + p + ", which is not built.");
    }
  }

  const robotsFile = join(root, "robots.txt");
  if (!existsSync(robotsFile)) problems.push("robots.txt is missing.");
  else {
    const robots = readFileSync(robotsFile, "utf8");
    if (!/^User-agent:\s*\*/m.test(robots)) problems.push("robots.txt has no User-agent: * rule.");
    if (!/^Allow:\s*\/\s*$/m.test(robots)) problems.push("robots.txt does not allow crawling.");
    if (!robots.includes("Sitemap: " + ORIGIN + "/sitemap.xml")) problems.push("robots.txt does not point at the sitemap.");
  }
  const baselineFile = join(ROOT, "seo/content-baseline.json");
  if (values["prune-baseline"]) console.log("pruned seo/content-baseline.json: " + pruneSiteBaseline(baselineFile, dashes, new Set(heldPaths)) + " violations removed");
  const recorded = judge(dashes, readJson<Baseline>(baselineFile, {}), new Set(["copy.dashes"]), null, new Set(heldPaths));
  problems.push(...[...recorded.errors, ...recorded.stale].map(([, , message]) => message));
  problems.push(...styleErrors(root));
  problems.push(...headerErrors(root));
  problems.push(...manifestErrors(root));
  problems.push(...discoveryErrors(root));

  for (const problem of problems) console.log(problem);
  if (!values.quiet) console.log("checked " + pages.length + " pages, " + problems.length + " problems");
  return problems.length ? 1 : 0;
}

if (import.meta.main) process.exitCode = main();
