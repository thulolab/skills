import { type Doc, type El } from "./doc.ts";
import { CONFIG } from "../../../site/lib/site-config.ts";

export const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const words = (s: string) => fold(s).match(/[\p{L}\p{N}]+/gu) ?? [];
export const significant = (s: string) => [...new Set(words(s).filter((w) => w.length >= 4 && !CONFIG.brandWords.includes(w)))];
export const ISO = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;
export const ABSOLUTE = /^https:\/\/[^\s/]+/;
export const BARE = (d: Doc) => !d.links("canonical").length;
export const isArticle = (d: Doc) => d.metaContent("property", "og:type") === "article";
export const wordCount = (d: Doc) => words(d.mainText).length;

export const show = (e: El) => "<" + e.name + (e.attrs.get("href") ? ' href="' + e.attrs.get("href") + '"' : e.attrs.get("src") ? ' src="' + e.attrs.get("src") + '"' : "") + ">";
