#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    path: { type: "string", multiple: true, default: [] },
    expect: { type: "string", multiple: true, default: [] },
    every: { type: "string", default: "15" },
    blocked: { type: "string", multiple: true, default: [] },
    also: { type: "string", multiple: true, default: [] },
    moved: { type: "string" },
  },
});

if (!positionals[0]) {
  console.error("usage: verify-live.mjs https://site [--path /changed]... [--expect '/changed=new sentence']... [--every 15] [--blocked GPTBot]... [--also https://other-address]... [--moved seo/retired-urls.json]");
  process.exit(2);
}

const refuse = (message) => {
  console.error(message);
  process.exit(2);
};
if (!/^[1-9]\d*$/.test(values.every)) refuse(`--every ${values.every} is not a whole number of 1 or more, so no sample could be taken`);

const site = new URL(positionals[0]).origin;
const agent = "Mozilla/5.0 (compatible; site-verify/1.0)";
const bots = ["Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot", "CCBot"];
const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);

const get = async (url) => {
  try {
    const response = await fetch(url, { redirect: "manual", headers: { "user-agent": agent }, signal: AbortSignal.timeout(20000) });
    return { status: response.status, headers: response.headers, body: await response.text() };
  } catch (error) {
    return { status: 0, headers: new Headers(), body: "", error: error.cause?.code ?? error.name };
  }
};

const decode = (text) =>
  text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const visibleText = (html) =>
  decode(html.replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const attribute = (tag, name) => decode(tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(1).find((v) => v !== undefined) ?? "");
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? [];

const robotsGroups = (text) => {
  const groups = [];
  let current = null;
  let readingAgents = false;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    const at = line.indexOf(":");
    if (at < 0) continue;
    const key = line.slice(0, at).trim().toLowerCase();
    const value = line.slice(at + 1).trim();
    if (key === "user-agent") {
      if (!readingAgents) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(value.toLowerCase());
      readingAgents = true;
    } else if (key === "allow" || key === "disallow") {
      readingAgents = false;
      if (current && value) current.rules.push({ allow: key === "allow", value });
    }
  }
  return groups;
};

const mayFetchHome = (groups, bot) => {
  const named = groups.filter((group) => group.agents.includes(bot.toLowerCase()));
  const chosen = named.length ? named : groups.filter((group) => group.agents.includes("*"));
  const matching = chosen.flatMap((group) => group.rules).filter((rule) => rule.value === "/" || rule.value === "/*" || rule.value === "/$");
  return !matching.some((rule) => !rule.allow) || matching.some((rule) => rule.allow);
};

const checkPage = async (url) => {
  const { status, headers, body, error } = await get(url);
  if (status !== 200) return fail(url, status ? `answered ${status}${headers.get("location") ? ` to ${headers.get("location")}` : ""}, wanted 200` : `no answer (${error})`);
  if (!/text\/html/i.test(headers.get("content-type") ?? "")) return;
  const title = decode(body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
  if (!title) fail(url, "no title in the raw HTML");
  const headings = tags(body, "h1").length;
  if (headings !== 1) fail(url, `${headings} h1 tags in the raw HTML, wanted 1`);
  const canonicals = tags(body, "link").filter((tag) => attribute(tag, "rel").toLowerCase() === "canonical");
  if (canonicals.length !== 1) fail(url, `${canonicals.length} canonical links, wanted 1`);
  else if (new URL(attribute(canonicals[0], "href"), url).href !== new URL(url).href) fail(url, `canonical names ${attribute(canonicals[0], "href")}`);
  for (const tag of tags(body, "link").filter((tag) => attribute(tag, "rel").toLowerCase() === "alternate" && attribute(tag, "hreflang"))) {
    const target = new URL(attribute(tag, "href"), url);
    if (target.origin === site && !unique.includes(target.href)) fail(url, `names a ${attribute(tag, "hreflang")} version that is not in the sitemap: ${target.href}`);
  }
  const robotsMeta = tags(body, "meta").filter((tag) => /^(robots|googlebot|bingbot)$/i.test(attribute(tag, "name"))).map((tag) => attribute(tag, "content")).join(",");
  if (/noindex|none/i.test(robotsMeta)) fail(url, "noindex in a meta tag");
  if (/noindex|none/i.test(headers.get("x-robots-tag") ?? "")) fail(url, "noindex in the X-Robots-Tag header");
  const text = visibleText(body);
  if (text.length < 300) fail(url, `${text.length} characters of text without JavaScript, wanted 300 or more`);
  for (const [, json] of body.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(json); } catch { fail(url, "a JSON-LD block does not parse"); }
  }
  for (const entry of values.expect) {
    const at = entry.indexOf("=");
    if (new URL(entry.slice(0, at), site).href !== new URL(url).href) continue;
    const wanted = entry.slice(at + 1).replace(/\s+/g, " ").trim();
    if (!text.includes(wanted) && !title.includes(wanted)) fail(url, `the live page does not say "${wanted}"`);
  }
};

const readSitemap = async (url, depth = 0) => {
  const { status, body } = await get(url);
  if (status !== 200) { fail(url, `answered ${status}, wanted 200`); return []; }
  const locations = [...body.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/g)].map((match) => decode(match[1]));
  if (!/<sitemapindex/i.test(body) || depth > 2) return locations;
  return (await Promise.all(locations.map((location) => readSitemap(location, depth + 1)))).flat();
};

const robots = await get(`${site}/robots.txt`);
let sitemaps = [];
if (robots.status !== 200) fail("robots.txt", `answered ${robots.status}, wanted 200`);
else {
  const groups = robotsGroups(robots.body);
  for (const bot of bots) if (!values.blocked.includes(bot) && !mayFetchHome(groups, bot)) fail("robots.txt", `blocks ${bot}. When that is the owner's policy, pass --blocked ${bot}`);
  sitemaps = [...robots.body.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((match) => match[1]);
  if (!sitemaps.length) fail("robots.txt", "names no sitemap");
}

const listed = (await Promise.all((sitemaps.length ? sitemaps : [`${site}/sitemap.xml`]).map((url) => readSitemap(url)))).flat();
const unique = [...new Set(listed)];
if (unique.length !== listed.length) fail("sitemap", `${listed.length - unique.length} duplicate URLs`);
for (const url of unique.filter((entry) => new URL(entry, site).origin !== site).slice(0, 5)) fail("sitemap", `lists another host: ${url}`);

const changed = [...new Set([...values.path, ...values.expect.map((entry) => entry.slice(0, entry.indexOf("=")))])].map((path) => new URL(path, site).href);
for (const url of changed) if (!unique.includes(url)) fail(url, "is not in the sitemap");
const own = unique.filter((url) => new URL(url, site).origin === site);
const sample = own.filter((_, index) => index % Number(values.every) === 0);
const pages = [...new Set([...changed, ...sample])];
if (!sample.length) fail("sitemap", "0 pages to check in the sitemap sample, so nothing was verified");

const queue = [...pages];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await checkPage(queue.shift()); }));

const permanent = [301, 308];
const oneStep = async (from, to) => {
  const { status, headers, error } = await get(from);
  if (!status) return fail(from, `no answer (${error})`);
  if (!permanent.includes(status)) return fail(from, `answered ${status}, wanted one 301 or 308 to ${to}`);
  const landed = new URL(headers.get("location") ?? "", from).href;
  if (landed !== new URL(to).href) fail(from, `redirects to ${landed}, wanted ${to} in one step`);
};

const home = new URL(site);
const probe = pages[0] ? new URL(pages[0]).pathname : "/";
const others = values.also.map((address) => new URL(address).origin);
if (home.protocol === "https:") {
  others.push(`http://${home.host}`);
  const twin = home.hostname.startsWith("www.") ? home.hostname.slice(4) : home.hostname.split(".").length === 2 ? `www.${home.hostname}` : "";
  if (twin && (await get(`https://${twin}/`)).status) others.push(`https://${twin}`);
}
await Promise.all([...new Set(others)].map((origin) => oneStep(origin + probe, site + probe)));

const sent = (await get(site + probe)).headers;
const guards = ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", ...(home.protocol === "https:" ? ["Strict-Transport-Security"] : [])];
for (const name of guards) if (!sent.get(name)) fail(site + probe, `the live answer has no ${name} header. Check that public/_headers was deployed`);

const retired = values.moved ? Object.entries(JSON.parse(readFileSync(values.moved, "utf8"))) : [];
const moves = retired.map(([from, note]) => [from, String(note).match(/^(?:(?:merged into|moved to|replaced by|redirects? to)\s+)?((?:https:\/\/|\/)\S*?)[.,;]?$/i)?.[1]]);
await Promise.all(Array.from({ length: 4 }, async () => {
  while (moves.length) {
    const [from, to] = moves.shift();
    const old = new URL(from, site).href;
    if (!to) { if ((await get(old)).status === 200) fail(old, "is retired and still answers 200"); continue; }
    const target = new URL(to, site).href;
    await oneStep(old, target);
    const { status } = await get(target);
    if (status !== 200) fail(old, `was moved to ${target}, which answers ${status || "nothing"}`);
  }
}));

const invented = await get(`${site}/verify-live-no-such-page-${Date.now()}`);
if (invented.status !== 404) fail("404", `an invented path answered ${invented.status}, wanted 404`);

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s) on ${pages.length} pages of ${unique.length} in the sitemap`);
  process.exit(1);
}
console.log(`live ok: ${changed.length} changed and ${pages.length - changed.length} sampled pages of ${unique.length} in the sitemap, ${new Set(others).size} other addresses, ${retired.length} retired URLs`);
