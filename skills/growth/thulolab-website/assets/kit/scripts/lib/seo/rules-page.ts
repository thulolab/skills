import { type Doc } from "./doc.ts";
import { pathLang, sitePath, type SiteCtx } from "./context.ts";
import { ALLOWED_HOSTS, CONFIG } from "../../../site/lib/site-config.ts";
import type { Severity } from "./types.ts";
import { fold, words, significant, BARE, isArticle } from "./rules-page-helpers.ts";
import { HEAD_RULES } from "./rules-page-head.ts";
import { SOCIAL_RULES } from "./rules-page-social.ts";
import { ACCESSIBILITY_RULES } from "./rules-page-accessibility.ts";
import { LINKS_RULES } from "./rules-page-links.ts";
import { MEDIA_RULES } from "./rules-page-media.ts";

export type PageRule = { id: string; severity: Severity; summary: string; run(d: Doc, c: SiteCtx): string[] };

export const PAGE_RULES: PageRule[] = [
  ...HEAD_RULES,
  ...SOCIAL_RULES,
  ...ACCESSIBILITY_RULES,
  ...LINKS_RULES,
  ...MEDIA_RULES,
  {
    id: "content.structure", severity: "error", summary: "exactly one H1, inside main; articles have a 25-word intro before the first H2 and at least 2 H2s",
    run(d) {
      const out: string[] = [];
      const h1 = d.all("h1");
      if (h1.length !== 1) out.push(`has ${h1.length} <h1> elements, needs exactly one.`);
      else if (!h1[0].path.includes("main")) out.push("the <h1> is outside <main>.");
      if (!isArticle(d)) return out;

      const h2 = d.els.filter((e) => e.name === "h2" && d.inMain(e) && !e.path.includes("nav") && !e.path.includes("aside"));
      if (h2.length < 2) out.push(`${h2.length} H2 sections, an article needs at least 2.`);
      const firstH2 = h2[0]?.index ?? Infinity;
      const intro = d.els.filter((e) => e.name === "p" && d.inMain(e) && e.index > (h1[0]?.index ?? 0) && e.index < firstH2 && !/\b(byline|reference)\b/.test(e.attrs.get("class") ?? ""));
      if (!intro.some((p) => words(p.text).length >= 25)) out.push("no introduction paragraph of 25+ words between the H1 and the first H2.");
      const seen = new Map<string, number>();
      for (const h of h2) seen.set(fold(h.text), (seen.get(fold(h.text)) ?? 0) + 1);
      for (const [t, n] of seen) if (n > 1) out.push(`H2 "${t}" appears ${n} times.`);
      return out;
    },
  },
  {
    id: "content.keywords", severity: "error", summary: "the title's keyword is in the H1 and the first 150 words; no word dominates the page",
    run(d) {
      if (BARE(d) || d.metaContent("name", "robots")?.includes("noindex")) return [];
      const out: string[] = [];
      const first = new Set(words(d.mainText).slice(0, 150));
      const tw = significant(d.all("title")[0]?.text ?? "");
      if (isArticle(d) && tw.length && !tw.some((w) => first.has(w))) out.push(`none of the title's keywords (${tw.slice(0, 4).join(", ")}) appear in the first 150 words.`);

      const stem = (w: string) => w.slice(0, 5);
      const heads = d.els.filter((e) => (e.name === "h2" || e.name === "h3") && d.inMain(e)).map((e) => new Set(words(e.text).map(stem)));
      if (isArticle(d) && tw.length && heads.length && !heads.some((h) => tw.some((w) => h.has(stem(w))))) out.push(`no H2 or H3 contains one of the title's keywords (${tw.slice(0, 4).join(", ")}).`);
      const all = words(d.mainText).filter((w) => w.length >= 6);
      if (all.length >= 300) {
        const freq = new Map<string, number>();
        for (const w of all) freq.set(w, (freq.get(w) ?? 0) + 1);
        const [top, n] = [...freq].sort((a, b) => b[1] - a[1])[0];
        if (n / words(d.mainText).length > 0.05) out.push(`"${top}" is ${((n / words(d.mainText).length) * 100).toFixed(1)}% of the words (${n}); the ceiling is 5%. Vary the wording.`);
      }
      return out;
    },
  },
  {
    id: "content.readability", severity: "error", summary: "articles keep sentences and paragraphs readable",
    run(d) {
      if (!isArticle(d)) return [];
      const out: string[] = [];
      const ps = d.els.filter((e) => e.name === "p" && d.inMain(e));
      for (const p of ps) if (words(p.text).length > 160) out.push(`a paragraph is ${words(p.text).length} words: "${p.text.slice(0, 50)}...". Split it.`);
      const text = ps.map((p) => p.text).join(" ");
      const sentences = text.split(/(?<=[.!?。])\s+/).filter((s) => words(s).length > 2);
      const avg = sentences.length ? words(text).length / sentences.length : 0;
      if (avg > 28) out.push(`sentences average ${avg.toFixed(1)} words, the ceiling is 28.`);
      return out;
    },
  },
  {
    id: "i18n.pages", severity: "error", summary: "translated pages translate their title and description and stay in their language folder",
    run(d, c) {
      const out: string[] = [];
      const lang = pathLang(d.url);
      const t = d.all("title")[0]?.text, desc = d.metaContent("name", "description");
      for (const l of d.links("alternate")) {
        const code = l.attrs.get("hreflang") ?? "";
        const path = sitePath(l.attrs.get("href") ?? "");
        if (!path || code === "x-default" || code === lang || path === d.url) continue;
        const other = c.docs.get(path);
        if (!other) continue;
        if (pathLang(path) !== lang && other.all("title")[0]?.text === t && t) out.push(`title is identical to the ${code} page ${path}; translate it.`);
        if (pathLang(path) !== lang && other.metaContent("name", "description") === desc && desc) out.push(`description is identical to the ${code} page ${path}; translate it.`);
      }
      return out;
    },
  },
  {
    id: "analytics.tags", severity: "error", summary: "every indexable page loads the analytics scripts",
    run(d) {
      if (BARE(d)) return [];
      const srcs = d.all("script").map((s) => s.attrs.get("src") ?? "");
      const out: string[] = [];
      for (const [src, label] of Object.entries(CONFIG.analytics)) if (!srcs.some((s) => s.endsWith(src))) out.push(`${src} (${label}) is not loaded.`);
      return out;
    },
  },
  {
    id: "trust.footer", severity: "error", summary: "every indexable page links to Privacy and Support in the footer",
    run(d) {
      if (BARE(d)) return [];
      const links = d.all("a").filter((a) => a.path.includes("footer")).map((a) => a.attrs.get("href") ?? "").filter((href) => sitePath(href) || ALLOWED_HOSTS.test(href));
      const out: string[] = [];
      for (const [label, re] of [["Privacy", /\/privacy\/?$/], ["Support", /\/support\/?$/]] as const) if (!links.some((l) => re.test(l))) out.push(`footer has no link to ${label}.`);
      return out;
    },
  },
];
