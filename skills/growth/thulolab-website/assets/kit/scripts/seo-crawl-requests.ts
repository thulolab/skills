import { urljoin } from "./seo-crawl-urls.ts";

export const UA = "ThuloLabSEOCrawl/1.0 (+https://thulolab.com)";
export const REDIRECTS = [301, 302, 303, 307, 308];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Limiter {
  gap: number;
  next = 0;
  constructor(rate: number) { this.gap = 1000 / rate; }
  async wait() {
    const now = performance.now();
    const at = Math.max(now, this.next);
    this.next = at + this.gap;
    if (at > now) await sleep(at - now);
  }
}

let LIMIT: Limiter;

export function setRate(rate: number): void {
  LIMIT = new Limiter(rate);
}

type Headers = Record<string, string>;
type Reply = [status: number, headers: Headers, text: string];

export async function fetchUrl(url: string, ua = UA, readBody = true): Promise<Reply> {
  await LIMIT.wait();
  let err = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, {
        method: "GET", redirect: "manual", signal: AbortSignal.timeout(25000),
        headers: { "User-Agent": ua, Accept: "text/html,*/*", "Accept-Language": "en" },
      });
      let data = "";
      if (readBody) data = new TextDecoder("utf-8").decode(await response.arrayBuffer());
      else await response.body?.cancel();
      const headers: Headers = {};
      response.headers.forEach((value, key) => { headers[key.toLowerCase()] = value; });
      return [response.status, headers, data];
    } catch (error) {
      const e = error as { message: string; cause?: { code?: string } };
      err = e.cause?.code ? e.message + " (" + e.cause.code + ")" : e.message;
      await sleep(1000 * (1 + attempt));
    }
  }
  return [0, { error: err }, ""];
}

export async function chain(url: string, ua = UA, maxHops = 6): Promise<[[number, string, string][], number | null, string]> {
  const hops: [number, string, string][] = [];
  let cur = url;
  for (let i = 0; i < maxHops; i++) {
    const [s, h] = await fetchUrl(cur, ua, false);
    if (REDIRECTS.includes(s)) {
      const nxt = urljoin(cur, h.location ?? "");
      hops.push([s, cur, nxt]);
      cur = nxt;
    } else {
      return [hops, s, cur];
    }
  }
  return [hops, null, cur];
}

const xmlText = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim();
const locsOf = (xml: string) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => xmlText(m[1]));

export type Sitemap = { status: number; urls: string[]; unread: string[] };

export async function parseSitemap(base: string): Promise<Sitemap> {
  const read = async (url: string): Promise<Sitemap & { index: boolean }> => {
    const [status, headers, text] = await fetchUrl(url);
    const index = /<sitemapindex[\s>]/.test(text);
    if (status === 200 && (index || /<urlset[\s>]/.test(text))) return { status, urls: locsOf(text), unread: [], index };
    return { status, urls: [], unread: [url + " " + (status === 200 ? "is not a sitemap" : status ? "answered " + status : "could not be reached: " + headers.error)], index: false };
  };
  const top = await read(base + "/sitemap.xml");
  if (!top.index) return top;
  const parts: Sitemap[] = [];
  for (const url of top.urls) parts.push(await read(url));
  return { status: top.status, urls: parts.flatMap((part) => part.urls), unread: parts.flatMap((part) => part.unread).concat(parts.length ? [] : [base + "/sitemap.xml names no sitemap"]) };
}
