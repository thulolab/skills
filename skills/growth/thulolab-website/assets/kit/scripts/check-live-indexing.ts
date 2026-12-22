import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { pyStr } from "./lib/py-format.ts";
import { CONFIG, ORIGIN, OTHER_LANGS } from "../site/lib/site-config.ts";

type Reply = { status: number; headers: { get(name: string): string | null }; body: string };

let HOST = ORIGIN;

function fetchUrl(url: string): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const open = url.startsWith("https:") ? httpsRequest : httpRequest;
    const req = open(url, { method: "GET", headers: { "User-Agent": CONFIG.name + "-index-check" }, timeout: 30000 }, (res) => {
      const first = new Map<string, string>();
      for (let i = 0; i < res.rawHeaders.length; i += 2) {
        const key = res.rawHeaders[i].toLowerCase();
        if (!first.has(key)) first.set(key, res.rawHeaders[i + 1]);
      }
      const status = res.statusCode ?? 0;
      const chunks: Buffer[] = [];
      if (status !== 200) { res.resume(); res.on("end", () => resolve({ status, headers: { get: (n) => first.get(n.toLowerCase()) ?? null }, body: "" })); return; }
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => resolve({ status, headers: { get: (n) => first.get(n.toLowerCase()) ?? null }, body: new TextDecoder("utf-8").decode(Buffer.concat(chunks)) }));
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
  if ((headers.get("X-Robots-Tag") || "").toLowerCase().includes("noindex")) problems.push(url + ": X-Robots-Tag noindex");
  if (pdf) {
    if (!(headers.get("Link") || "").includes('rel="canonical"')) problems.push(url + ": PDF has no canonical Link header");
    if (!/max-age=\d+/.test(headers.get("Cache-Control") || "")) problems.push(url + ": PDF has no max-age in Cache-Control");
  } else {
    if (/<meta name="robots" content="[^"]*noindex/.test(body)) problems.push(url + ": meta noindex");
    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(body);
    if (!canonical || canonical[1] !== url) problems.push(url + ": canonical is " + pyStr(canonical ? canonical[1] : null));
  }
  return problems;
}

const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

async function main(argv: string[]): Promise<number> {
  const everyAt = argv.indexOf("--every");
  const every = everyAt >= 0 ? Number(argv[everyAt + 1]) : 15;
  const hostAt = argv.indexOf("--host");
  if (hostAt >= 0) HOST = argv[hostAt + 1].replace(/\/+$/, "");
  const problems: string[] = [];
  const index = await fetchUrl(HOST + "/sitemap.xml");

  const isIndex = index.status === 200 && index.body.includes("<sitemapindex");
  const children = index.status === 200 && isIndex ? locs(index.body) : [];
  if (index.status !== 200 || !locs(index.body).length) problems.push(HOST + "/sitemap.xml: status " + index.status + ", no URLs");
  let urls: string[] = index.status === 200 && !isIndex ? locs(index.body) : [];
  for (const child of children) {
    const reply = await fetchUrl(child);
    if (reply.status !== 200) { problems.push(child + ": status " + reply.status); continue; }
    urls = urls.concat(locs(reply.body));
  }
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
  console.log(sample.length + " of " + urls.length + " sitemap URLs checked, " + problems.length + " problems");
  return problems.length ? 1 : 0;
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));
