import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { parseArgs } from "node:util";
import { closes, unescape } from "./lib/html-reader.ts";
import { pyStr } from "./lib/py-format.ts";
import { CrawlPage } from "./seo-crawl-page.ts";
import { CONFIG, ORIGIN, OTHER_LANGS } from "../site/lib/site-config.ts";

type Reply = { status: number; headers: { get(name: string): string | null }; body: string };

let HOST = ORIGIN;

function fetchUrl(url: string): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const open = url.startsWith("https:") ? httpsRequest : httpRequest;
    const req = open(url, { method: "GET", headers: { "User-Agent": CONFIG.name + "-index-check" }, timeout: 30000 }, (res) => {
      const get = (name: string) => res.headersDistinct[name.toLowerCase()]?.join(", ") ?? null;
      const status = res.statusCode ?? 0;
      const chunks: Buffer[] = [];
      if (status !== 200) { res.resume(); res.on("end", () => resolve({ status, headers: { get }, body: "" })); return; }
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => resolve({ status, headers: { get }, body: new TextDecoder("utf-8").decode(Buffer.concat(chunks)) }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", reject);
    req.end();
  });
}

async function check(url: string): Promise<string[]> {
  const problems: string[] = [];
  const pdf = url.endsWith(".pdf");
  const { status, headers, body } = await fetchUrl(url);
  if (status !== 200) return [url + ": status " + status];
  const header = headers.get("X-Robots-Tag") || "";
  if (closes(header)) problems.push(url + ": X-Robots-Tag " + header);
  if (pdf) {
    if (!(headers.get("Link") || "").includes('rel="canonical"')) problems.push(url + ": PDF has no canonical Link header");
    if (!/max-age=\d+/.test(headers.get("Cache-Control") || "")) problems.push(url + ": PDF has no max-age in Cache-Control");
  } else {
    const page = new CrawlPage(body);
    for (const value of page.robots.filter(closes)) problems.push(url + ": robots meta " + value);
    if (page.canon.length !== 1 || page.canon[0] !== url) problems.push(url + ": canonical is " + (page.canon.length ? page.canon.map(pyStr).join(" and ") : pyStr(null)));
  }
  return problems;
}

const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => unescape(m[1].trim()));

async function readSitemap(url: string, problems: string[]): Promise<{ urls: string[]; index: boolean }> {
  const { status, body } = await fetchUrl(url);
  const index = /<sitemapindex[\s>]/.test(body), urls = locs(body);
  if (status !== 200) problems.push(url + ": status " + status + ", so its pages were not checked");
  else if (!urls.length || !(index || /<urlset[\s>]/.test(body))) problems.push(url + ": lists no URLs");
  return { urls, index };
}

function onHost(urls: string[], problems: string[]): string[] {
  const here = (url: string) => URL.canParse(url) && new URL(url).origin === HOST, other = urls.filter((url) => !here(url));
  if (other.length) problems.push(other.length + " sitemap addresses are not on " + HOST + ", so they were not checked: the first is " + other[0]);
  return urls.filter(here);
}

const USAGE = "Usage: node scripts/check-live-indexing.ts [--every 15] [--host https://example.com]\n--every must be a whole number of 1 or more. 1 checks every URL.";

async function main(argv: string[]): Promise<number> {
  let every: number;
  try {
    const { values } = parseArgs({ args: argv, options: { every: { type: "string", default: "15" }, host: { type: "string", default: ORIGIN } } });
    if (!/^[1-9][0-9]*$/.test(values.every)) throw new Error("--every " + values.every + " takes no sample");
    HOST = new URL(values.host).origin;
    every = Number(values.every);
  } catch (error) {
    console.error((error as Error).message + "\n" + USAGE);
    return 2;
  }
  const problems: string[] = [];
  const top = await readSitemap(HOST + "/sitemap.xml", problems);
  const listed: string[] = top.index ? [] : top.urls;
  if (top.index) for (const child of onHost(top.urls, problems)) listed.push(...(await readSitemap(child, problems)).urls);
  const urls = onHost(listed, problems);
  const sample = urls.filter((_, i) => i % every === 0);
  for (const lang of OTHER_LANGS) {
    const { status, headers } = await fetchUrl(HOST + "/" + lang);
    if (status !== 301 || headers.get("Location") !== "/" + lang + "/") {
      problems.push(HOST + "/" + lang + ": status " + status + ", Location " + pyStr(headers.get("Location")));
    }
  }

  const results = new Array<string[]>(sample.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(8, sample.length) }, async () => {
    while (next < sample.length) { const i = next++; results[i] = await check(sample[i]); }
  }));
  for (const found of results) problems.push(...found);
  for (const p of problems) console.log(p);
  console.log(sample.length + " of " + listed.length + " sitemap URLs checked, " + problems.length + " problems");
  return problems.length ? 1 : 0;
}

if (import.meta.main) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    console.error("The live check stopped before it finished: " + ((error as Error).message || (error as { code?: string }).code));
    process.exitCode = 1;
  }
}
