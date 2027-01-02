import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { inside, makeSite, put, urlFile } from "./gate-fixture.mjs";

export const ORIGIN = "https://example.test";
const DAY = "2026-12-01";
const DISPATCHERS = resolve(import.meta.dirname, "../../../engineering/thulolab-setup/assets/githooks");
const KEY = "0".repeat(32);
const at = (path) => ORIGIN + path;
const CODES = { en: "en", es: "es-419" };

export const CONFIG = { languages: CODES, feeds: ["en", "es"], indexNowKey: KEY, knownRoutes: ["/"], noindexPages: { "/thanks/": "the page after a sign-up has nothing to rank for" }, homeTypes: { "/": ["Organization", "WebSite"], "/es/": ["Organization", "WebSite"] } };

const org = { "@type": "Organization", "@id": at("/#org"), name: "Example", url: at("/"), logo: at("/logo.png") };
const ld = (node) => '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", ...node }) + "</script>";
const crumbs = (p) => ld({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Example home", item: at("/") }, { "@type": "ListItem", position: 2, name: p.h1, item: at(p.url) }] });
const home = (p) => ld(org) + ld({ "@type": "WebSite", name: "Example", url: at(p.url) });
const article = (p) => ld({ "@type": "Article", headline: p.h1, description: p.description, image: ["16x9", "4x3", "1x1"].map((cut) => at("/share/card-" + cut + ".png")), author: { "@type": "Person", name: "Ana Perez" }, publisher: org, datePublished: p.published, dateModified: p.published, mainEntityOfPage: at(p.url) }) + crumbs(p);

export const pagesOf = () => [
  { url: "/", lang: "en", h1: "Quiet rooms for reading", alts: { en: "/", "es-419": "/es/", "x-default": "/" }, ld: home },
  { url: "/es/", lang: "es", h1: "Salas tranquilas para leer", alts: { en: "/", "es-419": "/es/", "x-default": "/" }, ld: home },
  { url: "/about/", lang: "en", h1: "Who runs this site", ld: crumbs },
  { url: "/calm/", lang: "en", h1: "How to keep a room calm", article: true, published: DAY, alts: { en: "/calm/", "es-419": "/es/calma/", "x-default": "/calm/" }, ld: article },
  { url: "/es/calma/", lang: "es", h1: "Como mantener la calma en una sala", article: true, published: DAY, alts: { en: "/calm/", "es-419": "/es/calma/", "x-default": "/calm/" }, ld: article },
  { url: "/thanks/", lang: "en", h1: "Thanks for writing to us", robots: "noindex, follow", canonical: null, ld: crumbs },
  { url: "/404", lang: "en", h1: "This page is not here", robots: "noindex, follow", canonical: null, ld: () => "" },
];

export function html(p, all) {
  const description = p.h1 + ": what it says, who wrote it, when it changed and where to read more about the subject on this site.";
  const named = { ...p, description };
  const canonical = p.canonical === undefined ? at(p.url) : p.canonical;
  const meta = (key, name, content) => "<meta " + key + '="' + name + '" content="' + content + '">';
  const title = p.h1 + " | Example";
  const og = [["og:type", p.article ? "article" : "website"], ["og:locale", p.lang], ["og:url", at(p.url)], ["og:title", title], ["og:description", description], ["og:site_name", "Example"], ["og:image", at("/share/card-og.png")], ["og:image:width", "1200"], ["og:image:height", "630"], ["og:image:alt", "A reading room"], ...(p.article ? [["article:published_time", p.published], ["article:modified_time", p.published], ["article:author", "Ana Perez"]] : [])];
  const twitter = [["twitter:card", "summary_large_image"], ["twitter:site", "@example"], ["twitter:creator", "@example"], ["twitter:title", title], ["twitter:description", description], ["twitter:image", at("/share/card-og.png")], ["twitter:image:alt", "A reading room"]];
  const names = [["viewport", "width=device-width, initial-scale=1"], ["description", description], ["robots", p.robots ?? "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"], ["theme-color", "#ffffff"], ["color-scheme", "light"], ["referrer", "strict-origin-when-cross-origin"], ["format-detection", "telephone=no"]];
  const feed = p.lang === "en" ? "/" : "/" + p.lang + "/";
  const links = [...(canonical ? ['rel="canonical" href="' + canonical + '"'] : []), ...Object.entries(p.alts ?? {}).map(([code, path]) => 'rel="alternate" hreflang="' + code + '" href="' + at(path) + '"'), 'rel="manifest" href="/site.webmanifest"', 'rel="icon" href="/favicon.ico"', 'rel="apple-touch-icon" href="/apple-touch-icon.png"', 'rel="alternate" type="application/rss+xml" href="' + feed + 'rss.xml"', 'rel="alternate" type="application/atom+xml" href="' + feed + 'atom.xml"'];
  const menu = all.filter((o) => !o.robots && !o.unlinked && o.url !== p.url).map((o) => '<li><a href="' + o.url + '">' + o.h1 + "</a></li>").join("");
  return '<!doctype html><html lang="' + CODES[p.lang] + '"><head><meta charset="utf-8"><title>' + title + "</title>" + [...names.map(([n, c]) => meta("name", n, c)), ...og.map(([n, c]) => meta("property", n, c)), ...twitter.map(([n, c]) => meta("name", n, c))].join("") + links.map((l) => "<link " + l + ">").join("") + p.ld(named)
    + '</head><body><a href="#main">Skip to the text</a><header></header><nav aria-label="Main"><ul>' + menu + '</ul></nav><main id="main" tabindex="-1"><h1>' + p.h1 + "</h1><p>" + (p.published ? '<time datetime="' + p.published + '">' + p.published + "</time> " : "") + (p.text ?? "Two paragraphs about the room and the people who read in it.") + '</p></main><footer><a href="/">Example home</a></footer></body></html>';
}

const rss = (pages) => '<?xml version="1.0"?><rss version="2.0"><channel>' + pages.map((p) => "<item><title>" + p.h1 + "</title><link>" + at(p.url) + "</link><pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate></item>").join("") + "</channel></rss>";
const atom = (pages) => '<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">' + pages.map((p) => "<entry><title>" + p.h1 + '</title><link href="' + at(p.url) + '"/><updated>' + p.published + "T00:00:00Z</updated></entry>").join("") + "</feed>";
const markdown = (p, alternates) => "---\ntitle: " + p.h1 + "\nh1: " + p.h1 + "\npath: " + p.url + "\nlang: " + p.lang + "\npublished: " + p.published + "\nupdated: " + p.published + (alternates ? "\nalternates: " + alternates : "") + "\n---\n\nA short article.\n";

const HEADERS = ["/*", "X-Content-Type-Options: nosniff", "Referrer-Policy: strict-origin-when-cross-origin", "Permissions-Policy: camera=()", "Strict-Transport-Security: max-age=31536000", "Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'self'", "X-Frame-Options: DENY"].join("\n  ") + "\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n";

export function filesOf(pages = pagesOf()) {
  const stories = (lang) => pages.filter((p) => p.article && p.lang === lang);
  const assets = ["favicon.ico", "apple-touch-icon.png", "logo.png", "icon-192.png", "icon-512.png", ...["og", "16x9", "4x3", "1x1"].map((cut) => "share/card-" + cut + ".png")];
  return {
    ...Object.fromEntries(pages.map((p) => [urlFile(p.url), html(p, pages)])),
    ...Object.fromEntries(assets.map((name) => ["dist/" + name, name])),
    "dist/rss.xml": rss(stories("en")), "dist/atom.xml": atom(stories("en")), "dist/es/rss.xml": rss(stories("es")), "dist/es/atom.xml": atom(stories("es")),
    "dist/robots.txt": "User-agent: *\nAllow: /\n\nSitemap: " + at("/sitemap.xml") + "\n",
    "dist/llms.txt": "# Example\n\n> Quiet rooms for reading.\n\n- [Keep a room calm](" + at("/calm/") + ")\n- [Feed](" + at("/rss.xml") + ")\n",
    "dist/_headers": HEADERS, "public/_headers": HEADERS, ["dist/" + KEY + ".txt"]: KEY,
    "dist/site.webmanifest": JSON.stringify({ name: "Example", short_name: "Example", start_url: "/", display: "standalone", icons: [192, 512].map((n) => ({ src: "/icon-" + n + ".png", sizes: n + "x" + n })) }),
    "content/calm.md": markdown(pages.find((p) => p.url === "/calm/") ?? { h1: "Calm", url: "/calm/", lang: "en", published: DAY }, "en=/calm/ es=/es/calma/"),
    "content/calma.md": markdown(pages.find((p) => p.url === "/es/calma/") ?? { h1: "Calma", url: "/es/calma/", lang: "es", published: DAY }, "en=/calm/ es=/es/calma/"),
    "content/later.md": markdown({ h1: "A room for later", url: "/later/", lang: "en", published: "2999-01-01" }),
    "site/styles/global.css": '@import "tailwindcss" source(none);\n',
    "seo/published-urls.txt": ["/", "/about/", "/calm/", "/es/", "/es/calma/", "/old/"].join("\n") + "\n",
    "seo/retired-urls.json": JSON.stringify({ "/old/": "/about/" }),
  };
}

const STAND_IN = {
  "node_modules/pdf-lib/package.json": '{"name":"pdf-lib","version":"0.0.0","type":"module","main":"index.js"}',
  "node_modules/pdf-lib/index.js": 'export const PDFName = { of: (name) => name };\nexport class PDFDocument {\n  constructor(said) { this.said = said; this.catalog = { get: (k) => this.said.catalog[k], set: (k, v) => { this.said.catalog[k] = v; } }; }\n  static async create() { return new PDFDocument({ pages: 0, catalog: {} }); }\n  static async load(bytes) { return new PDFDocument(JSON.parse(Buffer.from(bytes).toString("utf8"))); }\n  addPage() { this.said.pages++; }\n  getPageCount() { return this.said.pages; }\n  setTitle(v) { this.said.title = v; }\n  getTitle() { return this.said.title; }\n  setAuthor(v) { this.said.author = v; }\n  getAuthor() { return this.said.author; }\n  setLanguage(v) { this.said.catalog.Lang = v; }\n  async save() { return Buffer.from(JSON.stringify(this.said)); }\n}\n',
};

export function sampleSite(change = (files) => files) {
  const { repo, site } = makeSite([{ url: "/" }], { config: CONFIG });
  for (const name of readdirSync(DISPATCHERS)) { copyFileSync(join(DISPATCHERS, name), join(repo, ".githooks", name)); chmodSync(join(repo, ".githooks", name), 0o755); }
  for (const [path, text] of Object.entries({ ...STAND_IN, ...filesOf() })) put(site, path, text);
  inside(site, 'import { resolve } from "node:path"; import { writeSitemap } from "./integrations/sitemap.ts"; console.log(JSON.stringify(writeSitemap(resolve("dist"))));');
  put(repo, ".gitignore", "node_modules/\n");
  change((path, next) => put(site, path, typeof next === "function" ? next(readFileSync(join(site, path), "utf8")) : next), site);
  execFileSync("git", ["add", "-A"], { cwd: repo });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=/dev/null", "commit", "-qm", "sample"], { cwd: repo });
  return { repo, site };
}

export function run(site, ...args) {
  const env = { ...process.env, SITE_CACHE: join(site, "..", "cache") };
  for (const name of ["SITE_CONFIG_FILE", "NODE_TEST_CONTEXT", "CI", "WORKERS_CI"]) delete env[name];
  return spawnSync(process.execPath, args, { cwd: site, encoding: "utf8", env, maxBuffer: 1 << 28 });
}
