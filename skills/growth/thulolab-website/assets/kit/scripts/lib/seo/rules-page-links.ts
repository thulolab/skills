import { type El } from "./doc.ts";
import { pathLang, sitePath } from "./context.ts";
import { APPLIES } from "./applies.ts";
import { show } from "./rules-page-helpers.ts";
import { type PageRule } from "./rules-page.ts";
import { ALLOWED_HOSTS, CONFIG } from "../../../site/lib/site-config.ts";

export const LINKS_RULES: PageRule[] = [
  {
    id: "links.internal", severity: "error", summary: "internal links hit a page's exact URL, with no tracking parameters",
    run(d, c) {
      const out: string[] = [];
      for (const a of d.all("a")) {
        const raw = a.attrs.get("href") ?? "";
        const path = sitePath(raw);
        if (path === null || path === "") continue;
        const clean = path.split("#")[0].split("?")[0];
        if (/[?&](utm_|fbclid|gclid|ref=)/.test(path)) out.push(`${show(a)} carries a tracking parameter.`);
        if (!clean || c.pages.has(clean) || c.serves(clean)) {
          if ((a.attrs.get("rel") ?? "").includes("nofollow")) out.push(`${show(a)} is an internal link marked nofollow.`);
          continue;
        }

        const alt = clean.endsWith("/") ? clean.slice(0, -1) : clean + "/";
        if (c.pages.has(alt)) out.push(`${show(a)} points to ${clean}, whose page lives at ${alt} (a redirect).`);
      }
      return out;
    },
  },
  {
    id: "links.external", severity: "error", summary: "external links are https, never local or staging hosts",
    run(d) {
      const out: string[] = [];
      for (const a of d.all("a")) {
        const h = a.attrs.get("href") ?? "";
        if (/^http:\/\//i.test(h)) out.push(`${show(a)} is plain http.`);
        if (/^https?:\/\/(localhost|127\.|[^/]*\.(workers\.dev|pages\.dev|test|local)\b)/i.test(h)) out.push(`${show(a)} points at a local or staging host.`);
      }
      return out;
    },
  },
  {
    id: "links.articles", severity: "error", summary: "articles link to 4+ internal pages, to related articles and to the app; outside links only to our own hosts",
    run(d, c) {
      if (!APPLIES.article.test(d, c)) return [];
      const out: string[] = [];
      const inside = (a: El) => a.path.slice(a.path.indexOf("main"));
      const all = d.all("a").filter((a) => d.inMain(a) && !inside(a).includes("header") && !a.path.includes("footer"));

      const main = all.filter((a) => !inside(a).includes("nav") && !inside(a).includes("aside"));
      const internal = main.filter((a) => { const p = sitePath(a.attrs.get("href") ?? ""); return p !== null && !p.startsWith("#") && p !== ""; });

      const waiting = d.all("span").filter((x) => x.attrs.has("data-held-link") && d.inMain(x)).length;
      if (internal.length + waiting < 4) out.push(`${internal.length} contextual internal links in the article text, the floor is 4. ${CONFIG.messages.linkAdvice}`);
      if (internal.length > 100) out.push(`${internal.length} internal links in one article; trim to the useful ones.`);
      if (!all.some((a) => /apps\.apple\.com/.test(a.attrs.get("href") ?? ""))) out.push("no App Store link as a next step.");

      const related = all.filter((a) => { const p = (sitePath(a.attrs.get("href") ?? "") ?? "").split("#")[0]; return (inside(a).includes("nav") || inside(a).includes("aside")) && p !== d.url && pathLang(p) === pathLang(d.url) && c.docs.get(p)?.metaContent("property", "og:type") === "article"; });
      if (related.length < 2) out.push(`${related.length} links in a related-articles list, the floor is 2.`);
      for (const a of all) {
        const h = a.attrs.get("href") ?? "";
        if (/^https?:\/\//.test(h) && !ALLOWED_HOSTS.test(h)) out.push(`${show(a)} links outside ${CONFIG.messages.outsideLinks} (articles carry no other outside links).`);
      }
      return out;
    },
  },
];
