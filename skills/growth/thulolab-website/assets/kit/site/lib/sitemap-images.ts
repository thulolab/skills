import { CONFIG, ORIGIN } from "./site-config.ts";
import { unescapeHtml } from "./py-text.ts";

const IMG = /<img\b[^>]*\bsrc="(\/[^"]+)"/g;
const ANY_IMG = /<img[^>]*\ssrc="([^"]+)"/g;
const PREVIEW = /<meta property="og:image" content="([^"]+)"/g;
const MOST = 1000;

export function sitemapImages(html: string): string[] {
  if (CONFIG.sitemap.layout === "single") return [...new Set([...html.matchAll(IMG)].map((m) => ORIGIN + m[1]))];
  const found = [...html.matchAll(PREVIEW), ...html.matchAll(ANY_IMG)].map((m) => unescapeHtml(m[1])).map((src) => (src.startsWith("/") ? ORIGIN + src : src));
  return [...new Set(found)].filter((url) => url.startsWith(ORIGIN) && !CONFIG.sitemap.skipImages.some((end) => url.endsWith(end))).slice(0, MOST);
}
