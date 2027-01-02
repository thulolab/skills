import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { pyCounts, pyJson, pyList, pyStr } from "./lib/py-format.ts";
import { closes } from "./lib/html-reader.ts";
import { split, urljoin, norm } from "./seo-crawl-urls.ts";
import { Robots } from "./seo-crawl-robots.ts";
import { CrawlPage, flat, jsonldProblems } from "./seo-crawl-page.ts";
import { UA, REDIRECTS, fetchUrl, chain, parseSitemap, setRate } from "./seo-crawl-requests.ts";
import { KNOWN, policyFaults, REFUSED, TRAINING, WELCOME } from "./lib/seo/crawlers.ts";
import { CONFIG, HOST, OTHER_LANGS } from "../site/lib/site-config.ts";

const MOBILE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1 ThuloLabSEOCrawl/1.0";
const SKIP_EXT = [".pdf", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico", ".css", ".js", ".woff2", ".txt", ".xml", ".json", ".mp4", ".zip"];
const md5 = (text: string) => createHash("md5").update(text).digest("hex");

const REFUSED_US = [403, 429], DOWN = [0, 502, 503, 504];
const notRead = (status: number): boolean => [...REFUSED_US, ...DOWN].includes(status);

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type Rec = Record<string, any>;
type Fail = { host: string; check: string; detail: string };

const USAGE = "Usage: node scripts/seo-crawl.ts [--rate 5] [--out seo-crawl.json] [--limit N] [--workers-dev <account>] [--scheme https] [--hosts <host>...] [--training declined] [--blocked <crawler>]...";

function options(argv: string[]) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: {
    rate: { type: "string", default: "5" }, out: { type: "string", default: "seo-crawl.json" }, limit: { type: "string", default: "0" }, "workers-dev": { type: "string", default: "" },
    scheme: { type: "string", default: "https" }, hosts: { type: "string", multiple: true }, training: { type: "string" }, blocked: { type: "string", multiple: true, default: [] },
  } });
  const rate = Number(values.rate), limit = Number(values.limit);
  if (!(rate > 0 && Number.isFinite(rate))) throw new Error("--rate must be a number above 0");
  if (!/^[0-9]+$/.test(values.limit)) throw new Error("--limit must be a whole number, and 0 means no limit");
  if (!["http", "https"].includes(values.scheme)) throw new Error("--scheme must be http or https");
  if (values.training !== undefined && values.training !== "declined") throw new Error("--training must be declined, or left out when training crawlers are welcome");
  if (positionals.length && !values.hosts) throw new Error("unexpected " + positionals.join(" "));
  const unknown = values.blocked.find((name) => !KNOWN.includes(name));
  if (policyFaults.length) throw new Error("site.config.json: " + policyFaults.join(" "));
  if (unknown !== undefined) throw new Error("--blocked " + unknown + " is not one of " + KNOWN.join(", "));
  const refused = new Set([...REFUSED, ...values.blocked, ...(values.training ? TRAINING : [])]);
  return { rate, limit, out: values.out, scheme: values.scheme, workersDev: values["workers-dev"], hosts: values.hosts ? [...values.hosts, ...positionals] : [HOST], refused };
}

async function main(argv: string[]): Promise<number> {
  let chosen: ReturnType<typeof options>;
  try {
    chosen = options(argv);
  } catch (error) {
    console.error("seo-crawl.ts: " + (error as Error).message + "\n" + USAGE);
    return 2;
  }
  const { rate, limit, out, scheme, workersDev, hosts, refused } = chosen;
  setRate(rate);
  const now = new Date();
  const date = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  const res: { date: string; hosts: Record<string, Rec>; fails: Fail[]; preview_hosts?: Record<string, number> | string } = { date, hosts: {}, fails: [] };
  const fail = (host: string, check: string, detail: string) => res.fails.push({ host, check, detail });

  for (const host of hosts) {
    const H: Rec = (res.hosts[host] = {});
    const base = scheme + "://" + host;

    const [rs, , rt] = await fetchUrl(base + "/robots.txt");
    H.robots_status = rs;
    if (rs !== 200) fail(host, "robots", "robots.txt answered " + rs + ", so no crawler rule was read");
    const robots = new Robots(rt.split(/\r\n|\n|\r/));
    H.robots_allowed = Object.fromEntries([...new Set([...WELCOME, ...refused])].map((b) => [b, robots.canFetch(b, base + "/")]));
    for (const [b, ok] of Object.entries(H.robots_allowed)) {
      if (!ok && !refused.has(b)) fail(host, "robots", b + " is blocked. When the owner refuses it, record that in crawlers in site.config.json, or pass --blocked " + b + (TRAINING.includes(b) ? " or --training declined" : ""));
      if (ok && refused.has(b)) fail(host, "robots", b + " is allowed, and the owner's policy refuses it");
    }
    if (!new RegExp("^sitemap:\\s*" + escapeRegex(base) + "/sitemap.xml", "im").test(rt)) fail(host, "robots", "no Sitemap line for this host");

    const probes: Rec = {};
    const labelled: [string, string][] = [["http apex", "http://" + host + "/"], ["https index.html", base + "/index.html"]];
    if (host.split(".").length - 1 === 1) labelled.push(["http www", "http://www." + host + "/"], ["https www", "https://www." + host + "/"]);
    for (const [label, u] of labelled) {
      const [hops, final, last] = await chain(u);
      probes[label] = { hops: hops.length, final_status: final, final: last, chain: hops.map(([a, b]) => a + " " + b) };
      if (["http apex", "http www", "https www"].includes(label)) {
        if (!(final === 200 && last === base + "/" && hops.length <= 1)) fail(host, "redirect", label + ": " + hops.length + " hops, ends " + pyStr(final) + " at " + last);
      } else if (hops.length > 1 || final !== 200) {
        fail(host, "redirect", label + ": " + hops.length + " hops, ends " + pyStr(final) + " at " + last);
      }
    }
    H.redirect_probes = probes;

    const nf: Rec = {};
    for (const p of ["/this-page-does-not-exist-xyz", CONFIG.crawlProbe + "nope-" + md5(host).slice(0, 6), ...OTHER_LANGS.map((l) => "/" + l + "/no-such-page/"), "/privacy/extra/segments"]) {
      const [s] = await fetchUrl(base + p, UA, false);
      nf[p] = s;
      if (s !== 404) fail(host, "404", p + " returned " + s);
    }
    H.unknown_urls = nf;

    const { status: ss, urls: locs, unread } = await parseSitemap(base);
    H.sitemap_status = ss;
    H.sitemap_urls = locs.length;
    H.sitemap_unread = unread;
    for (const part of unread) fail(host, "sitemap", part + ", so its pages are not in this crawl");
    const counted = new Map<string, number>();
    for (const u of locs) counted.set(u, (counted.get(u) ?? 0) + 1);
    const dupes = [...counted].filter(([, n]) => n > 1);
    if (dupes.length) fail(host, "sitemap", dupes.length + " duplicate urls");

    const queue: string[] = [base + "/", ...locs];
    let head = 0;
    const seen = new Set<string>();
    const pages = new Map<string, Rec>();
    const inbound = new Map<string, Set<string>>();
    const linkStatus = new Map<string, null>();
    while (head < queue.length) {
      if (limit && pages.size >= limit) break;
      const u = norm(queue[head++]);
      if (seen.has(u)) continue;
      seen.add(u);
      const [s, h, t] = await fetchUrl(u);
      const rec: Rec = { status: s, ctype: h["content-type"] ?? "", xrobots: h["x-robots-tag"] ?? "" };
      if (REDIRECTS.includes(s)) {
        rec.location = urljoin(u, h.location ?? "");
        pages.set(u, rec);
        continue;
      }
      pages.set(u, rec);
      if (s !== 200 || !rec.ctype.includes("html")) continue;
      const p = new CrawlPage(t);
      const vis = flat(p.text);
      Object.assign(rec, {
        title: flat([p.title]), h1: p.h1, canon: p.canon, robots: p.robots, desc: p.metaDesc.length,
        words: vis ? vis.split(" ").length : 0, html_bytes: t.length, hreflang: p.hreflang, lang: p.lang,
      });
      rec.text_hash = md5(vis);
      const noindex = [...p.robots, rec.xrobots].some(closes);
      rec.noindex = noindex;
      rec.problems = [];
      if (!noindex) {
        if (p.canon.length !== 1) rec.problems.push(p.canon.length + " canonical tags");
        else if (norm(urljoin(u, p.canon[0])) !== u) rec.canon_other = p.canon[0];
        if (rec.h1 !== 1) rec.problems.push(rec.h1 + " h1");
        if (!rec.title) rec.problems.push("no title");
        if (rec.words < 80) rec.problems.push("thin HTML: " + rec.words + " words");
      }
      const imgs = p.imgs;
      const nodim = imgs.filter((i) => !(i.get("width") && i.get("height"))).map((i) => i.get("src") ?? null);
      if (nodim.length) rec.problems.push(nodim.length + " img without width/height, e.g. " + pyStr(nodim[0]));
      if (imgs.length && (imgs[0].get("loading") ?? "").toLowerCase() === "lazy") rec.problems.push("first img is lazy loaded: " + pyStr(imgs[0].get("src") ?? null));
      rec.problems.push(...jsonldProblems(p, vis));
      for (const lk of p.links) {
        if (["mailto:", "tel:", "javascript:", "#", "data:"].some((x) => lk.startsWith(x))) continue;
        const full = norm(urljoin(u, lk));
        const [, netloc, path] = split(full);
        if (netloc === host) {
          if (!inbound.has(full)) inbound.set(full, new Set());
          inbound.get(full)!.add(u);
          if (!SKIP_EXT.some((e) => path.toLowerCase().endsWith(e)) && !seen.has(full)) queue.push(full);
          else if (!seen.has(full) && !linkStatus.has(full)) linkStatus.set(full, null);
        }
      }
    }

    const left = new Set(queue.slice(head).map(norm).filter((u) => !seen.has(u)));
    H.not_crawled = left.size;
    if (left.size) fail(host, "partial", "stopped at --limit " + limit + " with " + left.size + " known addresses unread, so this is a sample and not a crawl");

    for (const full of [...inbound.keys()]) {
      if (!pages.has(full) && !left.has(full)) {
        const [s, h] = await fetchUrl(full, UA, false);
        pages.set(full, { status: s, ctype: h["content-type"] ?? "", xrobots: h["x-robots-tag"] ?? "", asset: true, ...(REDIRECTS.includes(s) ? { location: urljoin(full, h.location ?? "") } : {}) });
      }
    }
    H.pages_crawled = pages.size;
    for (const [u, rec] of pages) {
      for (const pr of rec.problems ?? []) fail(host, "page", u + ": " + pr);
      const from = [...(inbound.get(u) ?? [])].sort();
      const linked = from.length ? ", linked from " + pyList(from.slice(0, 2)) : "";
      if (notRead(rec.status)) fail(host, "not-read", u + (REFUSED_US.includes(rec.status) ? " refused this crawler with " + rec.status : rec.status ? " was down with " + rec.status : " gave no answer") + linked + ". It was not read, so this is not a whole crawl. Run it again later or at a lower --rate");
      else if (rec.status !== 200 && !REDIRECTS.includes(rec.status) && linked) fail(host, "broken-link", u + " is " + rec.status + linked);
      if (REDIRECTS.includes(rec.status) && from.length) {
        const [hops, , last] = await chain(u);
        rec.internal_redirect_hops = hops.length;
        fail(host, "internal-redirect", u + " -> " + last + " (" + hops.length + " hop) linked from " + pyList(from.slice(0, 2)));
      }
    }
    const indexable = new Set([...pages].filter(([, r]) => r.status === 200 && r.ctype.includes("html") && !r.noindex && !r.canon_other).map(([u]) => u));
    for (const [u, r] of pages) if (r.canon_other) fail(host, "canonical", u + " canonical points elsewhere: " + r.canon_other);
    const sm = new Set(locs.map(norm));
    for (const u of [...sm].filter((x) => !indexable.has(x) && !left.has(x)).sort()) {
      const r = pages.get(u) ?? {};
      if (notRead(r.status)) continue;
      fail(host, "sitemap", "in sitemap but not indexable: " + u + " (status " + pyStr(r.status) + ", noindex " + pyStr(r.noindex) + ", canonical " + pyStr(r.canon_other) + ")");
    }
    if (!unread.length) for (const u of [...indexable].filter((x) => !sm.has(x)).sort()) fail(host, "sitemap", "indexable but missing from sitemap: " + u);
    if (!left.size && ![...pages.values()].some((r) => notRead(r.status))) for (const u of [...indexable].sort()) {
      const others = [...(inbound.get(u) ?? [])].filter((x) => x !== u);
      if (!others.length && u !== base + "/") fail(host, "orphan", "no internal link to " + u);
    }

    const crawled = [...indexable].filter((u) => "text_hash" in pages.get(u)!).sort();
    const step = Math.max(1, Math.floor(crawled.length / 25));
    const sample = crawled.filter((_, i) => i % step === 0).slice(0, 25);
    const diff: string[] = [];
    for (const u of sample) {
      const [, , t] = await fetchUrl(u, MOBILE_UA);
      if (md5(flat(new CrawlPage(t).text)) !== pages.get(u)!.text_hash) diff.push(u);
    }
    H.mobile_sample = sample.length;
    H.mobile_differs = diff;
    for (const u of diff) fail(host, "mobile", "mobile HTML text differs from desktop: " + u);
    H.indexable = indexable.size;
    H.pages = Object.fromEntries([...pages].map(([u, r]) => [u, Object.fromEntries(Object.entries(r).filter(([k]) => k !== "text_hash"))]));
  }

  const pv: Record<string, number> = {};
  const cands: string[] = [];
  if (workersDev) cands.push("https://" + CONFIG.worker + "." + workersDev + ".workers.dev/");
  for (const u of cands) {
    const [s] = await fetchUrl(u, UA, false);
    pv[u] = s;
    if (s === 200) fail("workers.dev", "preview", u + " answers 200 (open to crawlers)");
  }
  res.preview_hosts = workersDev ? pv : "not checked: no --workers-dev <account> was given";
  writeFileSync(out, pyJson(res));
  const by = new Map<string, number>();
  for (const f of res.fails) by.set(f.check, (by.get(f.check) ?? 0) + 1);
  const summary = Object.fromEntries(Object.entries(res.hosts).map(([h, d]) => [h, Object.fromEntries(Object.entries(d).filter(([k]) => k !== "pages"))]));
  console.log(pyJson(summary).slice(0, 6000));
  if (!workersDev) console.log("workers.dev NOT CHECKED: pass --workers-dev <account>, the name before .workers.dev in the Cloudflare dashboard");
  console.log("fails by check: " + pyCounts(by));
  for (const f of res.fails.slice(0, 80)) console.log("  [" + f.host + "] " + f.check + ": " + f.detail);
  if (res.fails.length > 80) console.log("  ... " + (res.fails.length - 80) + " more in " + out);
  return res.fails.length ? 1 : 0;
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));
