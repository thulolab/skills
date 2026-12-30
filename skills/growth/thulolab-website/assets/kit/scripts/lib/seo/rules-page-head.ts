import { ldNodes, typesOf } from "./doc.ts";
import { diskPath, imageInfo } from "./assets.ts";
import { pathLang, SITE, sitePath } from "./context.ts";
import { APPLIES, languageLinks } from "./applies.ts";
import { significant, ABSOLUTE } from "./rules-page-helpers.ts";
import { type PageRule } from "./rules-page.ts";

const ROBOTS_TOKENS = /^(index|noindex|follow|nofollow|all|none|noarchive|nosnippet|noimageindex|notranslate|unavailable_after:.*|max-snippet:-?\d+|max-image-preview:(none|standard|large)|max-video-preview:-?\d+)$/i;

export const HEAD_RULES: PageRule[] = [
  {
    id: "html.structure", severity: "error", summary: "doctype, one html/head/body/title, charset first in head, responsive viewport",
    run(d) {
      const out: string[] = [];
      if (d.doctype !== "html") out.push(`document starts with ${d.doctype ? "<!DOCTYPE " + d.doctype + ">" : "no doctype"}. Start the layout with <!doctype html> (site/layouts/Base.astro).`);
      for (const n of ["html", "head", "body"]) if (d.all(n).length !== 1) out.push(`has ${d.all(n).length} <${n}> elements, needs exactly one.`);
      if (d.all("title").filter((t) => t.path.includes("head")).length !== 1) out.push(`has ${d.all("title").filter((t) => t.path.includes("head")).length} <title> elements in <head>, needs exactly one.`);
      const first = d.headChildren[0];
      const cs = d.all("meta").find((m) => m.attrs.has("charset"));
      if (!cs || first !== "meta" || d.els.find((e) => e.path.at(-1) === "head") !== cs) out.push("<meta charset> is not the first element in <head>. Put it first in site/layouts/Base.astro.");
      else if (cs.attrs.get("charset")!.toLowerCase() !== "utf-8") out.push(`charset is ${cs.attrs.get("charset")}, needs utf-8.`);
      const vp = d.metaContent("name", "viewport") ?? "";
      if (!/width=device-width/.test(vp) || !/initial-scale=1/.test(vp)) out.push(`viewport "${vp}" needs width=device-width, initial-scale=1.`);
      if (/user-scalable=no|maximum-scale=1(\.0)?\b/.test(vp)) out.push(`viewport "${vp}" blocks zoom. Remove user-scalable=no and maximum-scale.`);
      return out;
    },
  },
  {
    id: "html.lang", severity: "error", summary: "html lang is a valid code, matches the URL's language, og:locale and JSON-LD inLanguage",
    run(d) {
      const out: string[] = [];
      const want = pathLang(d.url);
      if (!/^[a-z]{2,3}(-([A-Z]{2}|\d{3}))?$/.test(d.lang)) out.push(`<html lang="${d.lang}"> is not a language code like en or es-419.`);
      else if (d.lang.split("-")[0] !== want) out.push(`<html lang="${d.lang}"> but the URL is in ${want}. Pass the right lang to the layout.`);
      const loc = d.metaContent("property", "og:locale");
      if (loc && !loc.toLowerCase().startsWith(want)) out.push(`og:locale ${loc} does not match the page language ${want}.`);
      for (const n of ldNodes(d)) {
        if (typeof n.inLanguage === "string" && n.inLanguage.split("-")[0] !== want && typesOf(n).some((t) => /Page|Posting|Article|Blog|Collection/.test(t))) out.push(`JSON-LD inLanguage "${n.inLanguage}" but the page is in ${want}.`);
      }
      return out;
    },
  },
  {
    id: "meta.title", severity: "error", summary: "title 10 to 60 characters, trimmed, shares a keyword with the H1",
    run(d, c) {
      if (!APPLIES.canonical.test(d, c)) return [];
      const t = d.all("title")[0]?.text ?? "";
      const out: string[] = [];
      if ([...t].length > 60) out.push(`title is ${[...t].length} characters, the limit is 60.`);
      if ([...t].length < 10) out.push(`title "${t}" is ${[...t].length} characters, the floor is 10. Write a descriptive title.`);
      if (/\s{2,}/.test(t)) out.push("title has a run of spaces.");
      const stem = (w: string) => w.slice(0, 5);
      const h = significant(d.h1).map(stem), tw = new Set(significant(t).map(stem));
      if (h.length && tw.size && !h.some((w) => tw.has(w))) out.push(`title "${t}" and H1 "${d.h1}" share no keyword. Put the page's main keyword in both.`);
      return out;
    },
  },
  {
    id: "meta.description", severity: "error", summary: "description 120 to 155 characters, differs from the title",
    run(d, c) {
      if (!APPLIES.canonical.test(d, c)) return [];
      const m = d.meta("name", "description");
      if (m.length !== 1) return [`has ${m.length} meta descriptions, needs exactly one.`];
      const text = m[0].attrs.get("content") ?? "";
      const out: string[] = [];
      const n = [...text].length;
      if (n < 120 || n > 155) out.push(`meta description is ${n} characters; write 120 to 155 so Google shows it whole and it says what the page offers.`);
      if (text.trim() === (d.all("title")[0]?.text ?? "")) out.push("meta description repeats the title.");
      if (/(\.{3}|…|\[…\])$/.test(text.trim())) out.push("meta description ends in an ellipsis, so it was cut from longer text. Write a whole sentence.");
      return out;
    },
  },
  {
    id: "meta.canonical", severity: "error", summary: "one absolute self-referencing canonical, no tracking parameters",
    run(d, c) {
      if (!APPLIES.needsCanonical.test(d, c)) return [];
      const tags = d.links("canonical");
      if (tags.length !== 1) return [`has ${tags.length} canonical links, needs exactly one.`];
      const href = tags[0].attrs.get("href") ?? "";
      const out: string[] = [];
      if (!ABSOLUTE.test(href)) out.push(`canonical ${href} is not an absolute https URL.`);
      if (/[?#]|utm_|fbclid|gclid/.test(href)) out.push(`canonical ${href} carries a query, fragment or tracking parameter.`);
      if (href !== SITE + d.url) out.push(`canonical ${href} is not the page's own URL ${SITE + d.url}.`);
      return out;
    },
  },
  {
    id: "meta.robots", severity: "error", summary: "robots meta uses valid directives; indexable pages never nofollow or none",
    run(d) {
      const out: string[] = [];
      for (const m of d.meta("name", "robots")) {
        const tokens = (m.attrs.get("content") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
        for (const t of tokens) if (!ROBOTS_TOKENS.test(t)) out.push(`robots directive "${t}" is not one search engines read.`);
        if (!tokens.includes("noindex") && tokens.some((t) => /^(nofollow|none)$/i.test(t))) out.push(`indexable page says "${tokens.join(", ")}", which stops link discovery.`);
      }
      if (d.meta("name", "robots").length > 1) out.push("more than one robots meta tag.");
      for (const bot of ["googlebot", "bingbot"]) for (const m of d.meta("name", bot)) {
        if (/noindex|nofollow|none/i.test(m.attrs.get("content") ?? "") && !d.metaContent("name", "robots")?.includes("noindex")) out.push(`<meta name="${bot}"> says "${m.attrs.get("content")}" on a page that robots allows.`);
      }
      return out;
    },
  },
  {
    id: "meta.robots-limits", severity: "error", summary: "indexable pages allow large image previews and full snippets",
    run(d, c) {
      if (!APPLIES.indexed.test(d, c)) return [];
      const r = (d.metaContent("name", "robots") ?? "").toLowerCase();
      const need = ["max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"].filter((t) => !r.includes(t));
      return need.length ? [`robots meta lacks ${need.join(", ")}. Add <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"> in site/layouts/Base.astro.`] : [];
    },
  },
  {
    id: "meta.hreflang", severity: "error", summary: "hreflang has a self link, x-default, valid codes and absolute URLs",
    run(d, c) {
      const alts = languageLinks(d);
      if (!alts.length) return [];
      const out: string[] = [];
      const codes = alts.map((l) => l.attrs.get("hreflang")!);
      if (new Set(codes).size !== codes.length) out.push("duplicate hreflang codes.");
      for (const l of alts) {
        const code = l.attrs.get("hreflang")!, href = l.attrs.get("href") ?? "";
        if (code !== "x-default" && !/^[a-z]{2}(-([A-Z]{2}|\d{3}))?$/.test(code)) out.push(`hreflang "${code}" is not a valid language code.`);
        if (!ABSOLUTE.test(href)) out.push(`hreflang ${code} href ${href} is not absolute https.`);
        const target = sitePath(href);
        if (target && c.pages.has(target) && !c.indexable.has(target) && c.indexable.has(d.url)) out.push(`hreflang ${code} names ${target}, which is hidden from search.`);
      }
      if (!codes.includes("x-default")) out.push("no hreflang x-default link.");
      const self = alts.find((l) => l.attrs.get("href") === SITE + d.url);
      if (!self) out.push("no hreflang link to the page itself.");
      else if (self.attrs.get("hreflang")!.split("-")[0] !== pathLang(d.url) && self.attrs.get("hreflang") !== "x-default") out.push(`hreflang self link says ${self.attrs.get("hreflang")} but the page is ${pathLang(d.url)}.`);
      return out;
    },
  },
  {
    id: "meta.icons", severity: "error", summary: "icon, 180 x 180 apple-touch-icon and theme-color present and served",
    run(d, c) {
      if (!APPLIES.canonical.test(d, c)) return [];
      const out: string[] = [];
      const icons = d.links("icon");
      if (!icons.length) out.push("no <link rel=icon>.");
      for (const icon of icons) if (!c.serves(icon.attrs.get("href") ?? "")) out.push(`icon ${icon.attrs.get("href")} is not served.`);
      const touch = d.links("apple-touch-icon")[0];
      if (!touch) out.push("no apple-touch-icon.");
      else {
        const info = imageInfo(diskPath(c.root, touch.attrs.get("href") ?? ""));
        if (!info) out.push(`apple-touch-icon ${touch.attrs.get("href")} is missing or not a PNG, JPEG or WebP.`);
        else if (info.w !== 180 || info.h !== 180) out.push(`apple-touch-icon is ${info.w}x${info.h}, needs 180x180.`);
      }
      if (!d.meta("name", "theme-color").length) out.push("no theme-color meta.");
      return out;
    },
  },
  {
    id: "meta.svg-ico-icon", severity: "error", summary: "an SVG icon and an ICO favicon are declared",
    run(d, c) {
      if (!APPLIES.canonical.test(d, c)) return [];
      const icons = d.links("icon").concat(d.links("shortcut")).map((l) => ({ type: (l.attrs.get("type") ?? "").toLowerCase(), href: (l.attrs.get("href") ?? "").split("?")[0].toLowerCase() }));
      const out: string[] = [];
      if (!icons.some((i) => i.type.includes("svg") || i.href.endsWith(".svg"))) out.push('no SVG icon: add <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">.');
      if (!icons.some((i) => i.href.endsWith(".ico") || /image\/(x-icon|vnd\.microsoft\.icon)/.test(i.type))) out.push('no ICO fallback: add <link rel="icon" href="/favicon.ico" sizes="48x48">.');
      return out;
    },
  },
  {
    id: "meta.manifest", severity: "error", summary: "web app manifest linked and served",
    run(d, c) {
      if (!APPLIES.canonical.test(d, c)) return [];
      const m = d.links("manifest")[0];
      if (!m) return ['no <link rel="manifest">. Add site.webmanifest and link it in site/layouts/Base.astro.'];
      return c.serves(m.attrs.get("href") ?? "") ? [] : [`manifest ${m.attrs.get("href")} is not served.`];
    },
  },
  {
    id: "meta.feed-links", severity: "error", summary: "RSS and Atom feeds are advertised in the head",
    run(d, c) {
      if (!APPLIES.canonical.test(d, c)) return [];
      const alts = d.links("alternate").filter((l) => /rss|atom/.test(l.attrs.get("type") ?? ""));
      const out: string[] = [];
      for (const [label, type] of [["RSS", "application/rss+xml"], ["Atom", "application/atom+xml"]]) {
        const l = alts.find((a) => a.attrs.get("type") === type);
        if (!l) out.push(`no ${label} discovery link: <link rel="alternate" type="${type}" href="...">.`);
        else if (!c.serves(sitePath(l.attrs.get("href") ?? "") ?? "")) out.push(`${label} feed ${l.attrs.get("href")} is not served.`);
        else if (pathLang(l.attrs.get("href") ?? "") !== pathLang(d.url)) out.push(`${label} feed ${l.attrs.get("href")} is not in the page's language (${pathLang(d.url)}).`);
      }
      return out;
    },
  },
  {
    id: "meta.hints", severity: "error", summary: "color-scheme, referrer and format-detection hints in the head",
    run(d, c) {
      if (!APPLIES.canonical.test(d, c)) return [];
      const out: string[] = [];
      if (!d.meta("name", "color-scheme").length) out.push('no <meta name="color-scheme" content="light dark">.');
      if (!d.meta("name", "referrer").length) out.push('no <meta name="referrer" content="strict-origin-when-cross-origin">.');
      if (!d.meta("name", "format-detection").length) out.push('no <meta name="format-detection" content="telephone=no">.');
      return out;
    },
  },
  {
    id: "meta.no-duplicates", severity: "error", summary: "single-valued meta tags appear once",
    run(d) {
      const seen = new Map<string, number>();
      for (const m of d.all("meta")) {
        const key = m.attrs.get("property") ?? m.attrs.get("name");
        if (!key || (key === "theme-color" && m.attrs.has("media")) || key === "article:tag" || key === "og:image" || key === "og:locale:alternate") continue;
        seen.set(key, (seen.get(key) ?? 0) + 1);
      }
      return [...seen].filter(([, n]) => n > 1).map(([k, n]) => `meta ${k} appears ${n} times.`);
    },
  },
];
