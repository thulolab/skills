import { ldNodes, typesOf, type Doc, type El } from "./doc.ts";
import { pathLang, sitePath, type SiteCtx } from "./context.ts";
import { hides } from "../html-reader.ts";
import { BARE, isArticle, wordCount, words } from "./rules-page-helpers.ts";
import { CONFIG, OTHER_LANGS } from "../../../site/lib/site-config.ts";

export const NOINDEX_OK: Record<string, string> = { "/404": "the error page", ...CONFIG.noindexPages };

export type Applies = { name: string; test(d: Doc, c: SiteCtx): boolean };

const named = (name: string, test: Applies["test"]): Applies => ({ name, test });

export const saysNoindex = (d: Doc): boolean => d.all("meta").some((m) => hides(m.attrs.get("name") ?? "", m.attrs.get("content") ?? ""));
export const isHome = (d: Doc): boolean => ["/", ...OTHER_LANGS.map((l) => "/" + l + "/")].includes(d.url);
export const isLongArticle = (d: Doc): boolean => isArticle(d) && wordCount(d) > 1500;
export const longWords = (d: Doc): string[] => words(d.mainText).filter((w) => w.length >= 6);
export const languageLinks = (d: Doc): El[] => d.links("alternate").filter((l) => l.attrs.has("hreflang"));
export const contentImages = (d: Doc): El[] => d.all("img").filter((i) => d.inMain(i) && !/^(https?:)?\/\//.test(i.attrs.get("src") ?? "") && !(Number(i.attrs.get("width")) > 0 && Number(i.attrs.get("width")) < 200) && !(i.attrs.get("src") ?? "").endsWith(".svg"));
export const localImages = (d: Doc): El[] => d.all("img").filter((i) => !/^(https?:)?\/\/|^data:/.test(i.attrs.get("src") ?? ""));
export const jumpLinks = (d: Doc): El[] => d.all("a").filter((a) => (a.attrs.get("href") ?? "").startsWith("#") && (a.attrs.get("href") ?? "").length > 1);
export const internalLinks = (d: Doc): El[] => d.all("a").filter((a) => !!sitePath(a.attrs.get("href") ?? ""));

export function translations(d: Doc, c: SiteCtx): [code: string, path: string, other: Doc][] {
  const lang = pathLang(d.url);
  return d.links("alternate").flatMap((l): [string, string, Doc][] => {
    const code = l.attrs.get("hreflang") ?? "";
    const path = sitePath(l.attrs.get("href") ?? "");
    if (!path || code === "x-default" || code === lang || path === d.url) return [];
    const other = c.docs.get(path);
    return other && pathLang(path) !== lang ? [[code, path, other]] : [];
  });
}

const hasSchema = (d: Doc, type: RegExp): boolean => ldNodes(d).some((n) => typesOf(n).some((t) => type.test(t)));

export const APPLIES = {
  every: named("every built page", () => true),
  canonical: named("pages with a canonical link", (d) => !BARE(d)),
  indexed: named("pages with a canonical link and no noindex", (d) => !BARE(d) && !saysNoindex(d)),
  needsCanonical: named("every page except a noindex page with no canonical", (d) => !(BARE(d) && saysNoindex(d))),
  article: named("article pages", (d) => isArticle(d)),
  indexedArticle: named("article pages with a canonical link and no noindex", (d) => isArticle(d) && !BARE(d) && !saysNoindex(d)),
  longArticle: named("articles over 1500 words", (d) => isLongArticle(d)),
  longText: named("indexed pages with 300 or more long words", (d) => !BARE(d) && !saysNoindex(d) && longWords(d).length >= 300),
  indexedHome: named("home pages with a canonical link and no noindex", (d) => isHome(d) && !BARE(d) && !saysNoindex(d)),
  languages: named("pages with hreflang links", (d) => languageLinks(d).length > 0),
  translated: named("pages with a translation in the build", (d, c) => translations(d, c).length > 0),
  jsonLd: named("pages with a canonical link or a JSON-LD block", (d) => !BARE(d) || /<script type="application\/ld\+json"/.test(d.html)),
  ratings: named("pages with rating or review schema", (d) => hasSchema(d, /^(AggregateRating|Review)$/)),
  breadcrumbs: named("pages with breadcrumb schema", (d) => hasSchema(d, /^BreadcrumbList$/)),
  images: named("pages with an image", (d) => d.all("img").length > 0),
  contentImages: named("pages with an image in the main text", (d) => contentImages(d).length > 0),
  localImages: named("pages with an image of their own", (d) => localImages(d).length > 0),
  videos: named("pages with a video", (d) => d.all("video").length > 0),
  links: named("pages with a link", (d) => d.all("a").length > 0),
  internalLinks: named("pages with an internal link", (d) => internalLinks(d).length > 0),
  outsideLinks: named("pages with an http or https link", (d) => d.all("a").some((a) => /^https?:\/\//i.test(a.attrs.get("href") ?? ""))),
  jumpLinks: named("pages with a jump link", (d) => jumpLinks(d).length > 0),
} satisfies Record<string, Applies>;
