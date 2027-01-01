import { readFileSync } from "node:fs";
import { isOut, listArticles, type Listed } from "./release.ts";

export const ORIGIN = "https://example.test";
export const CODES: Record<string, string> = { en: "en", es: "es-419" };
const at = (path: string) => ORIGIN + path;
const SHARE = ["16x9", "4x3", "1x1"].map((cut) => at("/share/card-" + cut + ".png"));
const LEAD = "Two paragraphs about the room and the people who read in it, with the hours it opens and the door to use. Everyone may sit down without asking first. The lamps stay on until the last reader leaves, and the chairs are moved back at night.";
const ABOUT = "Ana Perez opened the first room with forty borrowed chairs, and she still holds the keys. Three neighbours help her on the long evenings. They share the cleaning, the lamps and the tea, and each of them can tell you which window stays cool in July. Write to them before you bring a group.";
const LEAD_ES = "Dos parrafos sobre la sala y las personas que leen en ella, con las horas en que abre y la puerta que se usa. Cualquiera puede sentarse sin pedir permiso. Las luces siguen encendidas hasta que sale la ultima persona, y las sillas vuelven a su sitio.";

export type Page = { url: string; lang: string; h1: string; kind: "home" | "plain" | "article"; text: string; published: string; updated: string; alts: Record<string, string>; hidden: boolean; body: string };

const plain = (url: string, h1: string, more: Partial<Page> = {}): Page => ({ url, h1, lang: "en", kind: "plain", text: LEAD, published: "", updated: "", alts: {}, hidden: false, body: "", ...more });
const homes = { en: "/", "es-419": "/es/", "x-default": "/" };

const inline = (text: string) => text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
const blocks = (markdown: string) => markdown.trim().split(/\n\n+/).map((block) => (block.startsWith("## ") ? '<h2 id="' + block.slice(3).toLowerCase().replace(/[^a-z]+/g, "-") + '">' + block.slice(3) + "</h2>" : "<p>" + inline(block) + "</p>")).join("");

const articleOf = (article: Listed): Page => {
  const { meta } = article;
  const pairs = Object.fromEntries((meta.alternates ?? "").split(/\s+/).filter(Boolean).map((pair) => pair.split("=")));
  const alts = Object.keys(pairs).length ? { ...Object.fromEntries(Object.entries(pairs).map(([lang, path]) => [CODES[lang], path])), "x-default": pairs.en } : {};
  return { url: article.path, lang: article.lang, h1: meta.h1, kind: "article", text: meta.lede, published: article.published, updated: article.updated, alts, hidden: false, body: blocks(readFileSync(article.file, "utf8").split("\n---\n").slice(1).join("\n---\n")) };
};

const named: Page[] = [
  plain("/", "Quiet rooms for reading", { kind: "home", alts: homes }),
  plain("/es/", "Salas tranquilas para leer", { kind: "home", lang: "es", alts: homes, text: LEAD_ES }),
  plain("/about/", "Who runs this site", { text: ABOUT }),
  plain("/thanks/", "Thanks for writing to us", { hidden: true }),
];
export const missing = plain("/404", "This page is not here", { hidden: true });
export const articles = () => listArticles().filter((one) => one.published !== "queue" && one.meta.draft !== "yes");
export const pages = () => [...named, ...articles().filter((one) => isOut(one)).map(articleOf)];
export const stories = (lang: string) => pages().filter((page) => page.kind === "article" && page.lang === lang);

const describe = (page: Page) => page.h1 + (page.lang === "es" ? ": lo que dice, quien lo escribe, cuando cambio y donde leer mas sobre el mismo tema en este sitio." : ": what it says, who wrote it, when it changed and where to read more about the subject on this site.");
const org = { "@type": "Organization", "@id": at("/#org"), name: "Example", url: at("/"), logo: at("/logo.png") };
const data = (node: object) => '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", ...node }) + "</script>";
const crumbs = (page: Page) => data({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Example home", item: at("/") }, { "@type": "ListItem", position: 2, name: page.h1, item: at(page.url) }] });
const facts = (page: Page) => {
  if (page.url === missing.url) return "";
  if (page.kind === "home") return data(org) + data({ "@type": "WebSite", name: "Example", url: at(page.url) });
  if (page.kind === "plain") return crumbs(page);
  return data({ "@type": "Article", headline: page.h1, description: describe(page), image: SHARE, author: { "@type": "Person", name: "Ana Perez" }, publisher: org, datePublished: page.published, dateModified: page.updated, mainEntityOfPage: at(page.url) }) + crumbs(page);
};

export function head(page: Page): string {
  const title = page.h1 + " | Example", said = describe(page), feed = page.lang === "en" ? "/" : "/" + page.lang + "/";
  const meta = (key: string, rows: string[][]) => rows.map(([name, content]) => "<meta " + key + '="' + name + '" content="' + content + '">').join("");
  const article = page.kind === "article" ? [["article:published_time", page.published], ["article:modified_time", page.updated], ["article:author", "Ana Perez"]] : [];
  const links = [
    ...(page.hidden ? [] : ['rel="canonical" href="' + at(page.url) + '"']), ...Object.entries(page.alts).map(([code, path]) => 'rel="alternate" hreflang="' + code + '" href="' + at(path) + '"'),
    'rel="manifest" href="/site.webmanifest"', 'rel="icon" href="/favicon.ico"', 'rel="apple-touch-icon" href="/apple-touch-icon.png"',
    'rel="alternate" type="application/rss+xml" href="' + feed + 'rss.xml"', 'rel="alternate" type="application/atom+xml" href="' + feed + 'atom.xml"',
  ];
  return '<meta charset="utf-8"><title>' + title + "</title>"
    + meta("name", [["viewport", "width=device-width, initial-scale=1"], ["description", said], ["robots", page.hidden ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"], ["theme-color", "#ffffff"], ["color-scheme", "light"], ["referrer", "strict-origin-when-cross-origin"], ["format-detection", "telephone=no"]])
    + meta("property", [["og:type", page.kind === "article" ? "article" : "website"], ["og:locale", page.lang === "es" ? "es_419" : "en_US"], ["og:url", at(page.url)], ["og:title", title], ["og:description", said], ["og:site_name", "Example"], ["og:image", at("/share/card-og.png")], ["og:image:width", "1200"], ["og:image:height", "630"], ["og:image:alt", "A reading room"], ...article])
    + meta("name", [["twitter:card", "summary_large_image"], ["twitter:site", "@example"], ["twitter:creator", "@example"], ["twitter:title", title], ["twitter:description", said], ["twitter:image", at("/share/card-og.png")], ["twitter:image:alt", "A reading room"]])
    + links.map((link) => "<link " + link + ">").join("") + facts(page);
}

export function body(page: Page): string {
  const menu = [...named.filter((one) => !one.hidden), ...articles().map(articleOf)].filter((one) => one.url !== page.url).map((one) => '<li><a href="' + one.url + '">' + one.h1 + "</a></li>").join("");
  const dated = page.published ? [...new Set([page.published, page.updated])].map((day) => '<time datetime="' + day + '">' + day + "</time> ").join("") : "";
  return '<a href="#main">Skip to the text</a><header></header><nav aria-label="Main"><ul>' + menu + '</ul></nav><main id="main" tabindex="-1"><h1>' + page.h1 + "</h1><p>" + dated + page.text + "</p>" + page.body + '</main><footer><a href="/">Example home</a></footer>';
}

const rows = (lang: string, row: (page: Page) => string) => stories(lang).map(row).join("");
export const rss = (lang: string) => '<?xml version="1.0"?><rss version="2.0"><channel><title>Example</title><link>' + at("/") + "</link><description>Quiet rooms</description>" + rows(lang, (page) => "<item><title>" + page.h1 + "</title><link>" + at(page.url) + "</link><guid>" + at(page.url) + "</guid><pubDate>" + new Date(page.published).toUTCString() + "</pubDate></item>") + "</channel></rss>\n";
export const atom = (lang: string) => '<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Example</title><id>' + at("/") + "</id>" + rows(lang, (page) => "<entry><title>" + page.h1 + '</title><link href="' + at(page.url) + '"/><id>' + at(page.url) + "</id><updated>" + page.updated + "T00:00:00Z</updated></entry>") + "</feed>\n";
export const llms = () => "# Example\n\n> Quiet rooms for reading.\n\n" + stories("en").map((page) => "- [" + page.h1 + "](" + at(page.url) + ")\n").join("") + "- [Feed](" + at("/rss.xml") + ")\n";
