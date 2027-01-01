#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { agentOf, BING_TRAINING, mayFetch, robotsGroups, SEARCH, sendsRequests, TRAINING, WELCOME } from "./live/crawlers.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    path: { type: "string", multiple: true, default: [] },
    expect: { type: "string", multiple: true, default: [] },
    same: { type: "string", multiple: true, default: [] },
    record: { type: "string" },
    "crawl-only": { type: "boolean", default: false },
    file: { type: "string", multiple: true, default: [] },
    every: { type: "string", default: "15" },
    blocked: { type: "string", multiple: true, default: [] },
    training: { type: "string" },
    "edge-read": { type: "string", multiple: true, default: [] },
    also: { type: "string", multiple: true, default: [] },
    moved: { type: "string" },
  },
});

if (!positionals[0]) {
  console.error("usage: verify-live.mjs https://site [--path /changed]... [--expect '/changed=new sentence']... [--same /changed=dist/changed/index.html]... [--record live.json] [--file /llms.txt]... [--every 15] [--blocked GPTBot]... [--training declined] [--edge-read Googlebot]... [--also https://other-address]... [--moved seo/retired-urls.json] [--crawl-only]");
  process.exit(2);
}

const refuse = (message) => {
  console.error(message);
  process.exit(2);
};
if (!/^[1-9]\d*$/.test(values.every)) refuse(`--every ${values.every} is not a whole number of 1 or more, so no sample could be taken`);

const site = new URL(positionals[0]).origin;
const onSite = (text, flag) => {
  const url = text && URL.canParse(text, site) ? new URL(text, site) : null;
  if (url?.origin !== site) refuse(`${flag} ${JSON.stringify(text)} is not an address on ${site}`);
  return url.href;
};
const expected = values.expect.map((entry) => {
  const at = entry.indexOf("="), sentence = entry.slice(at + 1).replace(/\s+/g, " ").trim();
  if (at < 1 || !sentence) refuse(`--expect ${JSON.stringify(entry)} must be "/path=a sentence that is new on the page"`);
  return { url: onSite(entry.slice(0, at), "--expect"), sentence };
});
const twins = new Map(values.same.map((entry) => {
  const at = entry.indexOf("="), file = entry.slice(at + 1);
  if (at < 1 || !file) refuse(`--same ${JSON.stringify(entry)} must be "/path=the built file of that page"`);
  try { return [onSite(entry.slice(0, at), "--same"), { file, html: readFileSync(file, "utf8") }]; } catch (error) { return refuse(`--same cannot read ${file}: ${error.code ?? error.message}`); }
}));
const files = [...new Set(values.file.map((path) => onSite(path, "--file")))];
const changed = [...new Set([...values.path.map((path) => onSite(path, "--path")), ...expected.map((entry) => entry.url), ...twins.keys()])].filter((url) => !files.includes(url));
if (!changed.length && !files.length && !values["crawl-only"]) refuse("this run names no changed page, so it says nothing about a deploy. Name each one with --expect or --path, or pass --crawl-only for a crawl of the sitemap");
const agent = "Mozilla/5.0 (compatible; site-verify/1.0)";
if (values.training && values.training !== "declined") refuse(`--training ${values.training} must be declined, or left out when training crawlers are welcome`);
const properName = (name) => [...WELCOME, ...TRAINING].find((known) => known.toLowerCase() === name.toLowerCase()) ?? name;
const unwelcome = [...new Set([...values.blocked.map(properName), ...(values.training ? TRAINING : [])])];
const welcome = WELCOME.filter((name) => !unwelcome.includes(name));
const callers = welcome.filter(sendsRequests);
const edgeRead = values["edge-read"].map(properName);
for (const name of edgeRead) if (!callers.includes(name)) refuse(`--edge-read ${name} is not a crawler this run asks as: ${callers.join(", ")}`);
const problems = [], began = new Date().toISOString();
const fail = (where, message) => problems.push(`${where}: ${message}`);

const get = async (url, name) => {
  if (name && new URL(url).origin !== site) throw new Error(`${url} is not on ${site}, so no request carries the name ${name}`);
  try {
    const response = await fetch(url, { redirect: "manual", headers: { "user-agent": name ? agentOf(name) : agent }, signal: AbortSignal.timeout(20000) });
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

const reading = (html) => {
  const page = html.replace(/<!--[\s\S]*?-->/g, " ");
  return [visibleText(page), ...tags(page, "meta").filter((tag) => attribute(tag, "name").toLowerCase() === "description").map((tag) => attribute(tag, "content"))].join("\n");
};
const reads = (url, body) => !twins.has(url) || reading(body) === reading(twins.get(url).html);

const inspect = (url, { status, headers, body, error }) => {
  if (!status) return [`no answer (${error})`];
  if (status !== 200) return [`answered ${status}${headers.get("location") ? ` to ${headers.get("location")}` : ""}, wanted 200`];
  const found = [];
  const type = headers.get("content-type") || "no content type";
  const wanted = expected.filter((entry) => entry.url === url).map((entry) => entry.sentence);
  if (!/\b(?:text\/html|application\/xhtml\+xml)\b/i.test(type)) {
    if (!files.includes(url)) return [`answered ${type}, so no page check ran. When it is a file on purpose, pass --file ${new URL(url).pathname}`];
    const searchable = /^(?:text\/|application\/(?:[\w.-]+\+)?(?:json|xml)\b)/i.test(type);
    const text = body.replace(/\s+/g, " ");
    for (const sentence of wanted) {
      if (!searchable) found.push(`is ${type}, which this script cannot search for "${sentence}"`);
      else if (!text.includes(sentence)) found.push(`the live page does not say "${sentence}"`);
    }
    return found;
  }
  const page = body.replace(/(<(script|style)\b[\s\S]*?<\/\2>)|<!--[\s\S]*?-->/gi, (_, kept) => kept ?? "");
  const markup = page.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, " ");
  const title = decode(markup.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
  if (!title) found.push("no title in the raw HTML");
  const headings = tags(markup, "h1").length;
  if (headings !== 1) found.push(`${headings} h1 tags in the raw HTML, wanted 1`);
  const links = tags(markup, "link");
  const canonicals = links.filter((tag) => attribute(tag, "rel").toLowerCase() === "canonical").map((tag) => attribute(tag, "href"));
  if (canonicals.length !== 1) found.push(`${canonicals.length} canonical links, wanted 1`);
  else if (!canonicals[0]) found.push("the canonical has no address");
  else if (new URL(canonicals[0], url).href !== new URL(url).href) found.push(`canonical names ${canonicals[0]}`);
  for (const tag of links.filter((tag) => attribute(tag, "rel").toLowerCase() === "alternate" && attribute(tag, "hreflang"))) {
    const target = new URL(attribute(tag, "href"), url);
    if (target.origin === site && !unique.includes(target.href)) found.push(`names a ${attribute(tag, "hreflang")} version that is not in the sitemap: ${target.href}`);
  }
  const robotsMeta = tags(markup, "meta").filter((tag) => /^(robots|googlebot|bingbot)$/i.test(attribute(tag, "name"))).map((tag) => attribute(tag, "content")).join(",");
  if (/noindex|none/i.test(robotsMeta)) found.push("noindex in a meta tag");
  if (/noindex|none/i.test(headers.get("x-robots-tag") ?? "")) found.push("noindex in the X-Robots-Tag header");
  const text = visibleText(markup);
  if (!reads(url, body)) found.push(`does not read as ${twins.get(url).file}. The host serves another build of this page`);
  if (text.length < 300) found.push(`${text.length} characters of text without JavaScript, wanted 300 or more`);
  for (const [, json] of page.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(json); } catch { found.push("a JSON-LD block does not parse"); }
  }
  for (const sentence of wanted) if (!text.includes(sentence) && !title.includes(sentence)) found.push(`the live page does not say "${sentence}"`);
  return found;
};

const seen = new Map();
const checkPage = async (url) => {
  const answer = await get(url);
  seen.set(url, { status: answer.status, problems: inspect(url, answer), same: twins.has(url) ? answer.status === 200 && reads(url, answer.body) : null });
  for (const problem of seen.get(url).problems) fail(url, problem);
};

const each = async (list, work) => {
  const queue = [...list];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await work(queue.shift()); }));
};

const readSitemap = async (url, depth = 0) => {
  const { status, body } = await get(url);
  if (status !== 200) { fail(url, `answered ${status}, wanted 200`); return []; }
  if (!/<(?:urlset|sitemapindex)\b/i.test(body)) { fail(url, "is not a sitemap this script can read"); return []; }
  const locations = [...body.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/g)].map((match) => decode(match[1]));
  if (!locations.length) fail(url, "lists 0 addresses");
  if (!/<sitemapindex/i.test(body)) return locations;
  if (depth > 2) { fail(url, "is an index inside more than 3 others, so its pages were not read"); return []; }
  return (await Promise.all(locations.map((location) => readSitemap(location, depth + 1)))).flat();
};

const robots = await get(`${site}/robots.txt`);
let sitemaps = [];
if (robots.status !== 200) fail("robots.txt", `answered ${robots.status}, wanted 200`);
else {
  sitemaps = [...robots.body.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((match) => match[1]);
  if (!sitemaps.length) fail("robots.txt", "names no sitemap");
}

const listed = (await Promise.all((sitemaps.length ? sitemaps : [`${site}/sitemap.xml`]).map((url) => readSitemap(url)))).flat();
const unique = [...new Set(listed)];
if (unique.length !== listed.length) fail("sitemap", `${listed.length - unique.length} duplicate URLs`);
for (const url of unique.filter((entry) => new URL(entry, site).origin !== site).slice(0, 5)) fail("sitemap", `lists another host: ${url}`);

for (const url of changed) if (!unique.includes(url)) fail(url, "is not in the sitemap");
const own = unique.filter((url) => new URL(url, site).origin === site);
const sample = own.filter((_, index) => index % Number(values.every) === 0);
const pages = [...new Set([...changed, ...sample, ...files])];
if (!sample.length) fail("sitemap", "0 pages to check in the sitemap sample, so nothing was verified");

await each(pages, checkPage);

const notes = [];
if (robots.status === 200) {
  const groups = robotsGroups(robots.body), addresses = [...new Set([`${site}/`, ...pages])];
  const count = (list) => `${list.length} of ${addresses.length} checked addresses, first ${list[0]}`;
  for (const name of welcome) {
    const closed = addresses.filter((url) => !mayFetch(groups, name, url));
    if (closed.length) fail("robots.txt", `blocks ${name} from ${count(closed)}. When the owner refuses it everywhere, pass --blocked ${name}${TRAINING.includes(name) ? " or --training declined" : ""}`);
  }
  for (const name of unwelcome) {
    const open = addresses.filter((url) => mayFetch(groups, name, url));
    if (open.length) fail("robots.txt", `${name} may fetch ${count(open)}, and the owner's policy given to this run refuses it`);
  }
  if (values.training) {
    notes.push(`${TRAINING.filter((name) => !mayFetch(groups, name, `${site}/`)).length} training crawlers refused in robots.txt`);
    if (mayFetch(groups, BING_TRAINING, `${site}/`)) notes.push(`Bing's training token ${BING_TRAINING} is not refused, so nothing here shows that Bing leaves these pages out of training`);
  }
}

const askAs = async (name) => {
  const robotsUrl = `${site}/robots.txt`, asked = [], refused = [];
  const rules = robotsGroups(robots.body);
  for (const url of [robotsUrl, ...(SEARCH.includes(name) && changed.length ? changed : pages.slice(0, 1))]) {
    const plain = url === robotsUrl ? { status: robots.status } : seen.get(url);
    if (plain.status !== 200) continue;
    const answer = await get(url, name);
    asked.push(url);
    if (answer.status !== 200) refused.push([url, answer.status || `nothing (${answer.error})`]);
    else if (url === robotsUrl) {
      const own = robotsGroups(answer.body), closed = [`${site}/`, ...pages].filter((page) => mayFetch(rules, name, page) && !mayFetch(own, name, page));
      if (closed.length) fail(`as ${name}`, `its robots.txt blocks it from ${closed.length} addresses that the plain copy allows, first ${closed[0]}`);
    } else for (const problem of inspect(url, answer).filter((entry) => !plain.problems.includes(entry))) fail(`${url} as ${name}`, problem);
  }
  if (!refused.length) return asked.length;
  const what = `answered ${[...new Set(refused.map(([, status]) => status))].join(" and ")} for ${refused.length} of ${asked.length} addresses, first ${refused[0][0]}, and 200 to the plain request`;
  if (edgeRead.includes(name)) notes.push(`as ${name}: ${what}. That its real requests get in was declared by you with --edge-read and not checked here`);
  else fail(`as ${name}`, `${what}. The edge refuses this crawler, or only strangers who use its name. Read its verified requests in the CDN's security log or run a live test in the search engine's URL inspection. Pass --edge-read ${name} only after you saw it get in`);
  return asked.length;
};
const askedAs = [];
await each(callers, async (name) => askedAs.push(await askAs(name)));
notes.push(`asked ${askedAs.reduce((sum, count) => sum + count, 0)} times under ${callers.length} crawler names. A request that carries Googlebot's name from this machine is not proof of what the real Googlebot gets, because an edge checks the real one by its address`);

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
  if (twin && (await get(`https://${twin}/`)).error === "ENOTFOUND") notes.push(`${twin} does not exist, so no redirect from it was checked`);
  else if (twin) others.push(`https://${twin}`);
  else notes.push(`no www address was tried for ${home.hostname}. Name one with --also when it exists`);
}
await Promise.all([...new Set(others)].map((origin) => oneStep(origin + probe, site + probe)));

const sent = (await get(site + probe)).headers;
const guards = ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", ...(home.protocol === "https:" ? ["Strict-Transport-Security"] : [])];
for (const name of guards) if (!sent.get(name)) fail(site + probe, `the live answer has no ${name} header. Check that public/_headers was deployed`);

const readRetired = (path) => {
  let record;
  try { record = JSON.parse(readFileSync(path, "utf8")); } catch (error) { fail(path, `cannot be read: ${error.code ?? error.message}`); return []; }
  if (!record || typeof record !== "object" || Array.isArray(record)) { fail(path, "must be one object of old address and note"); return []; }
  if (!Object.keys(record).length) fail(path, "holds 0 retired URLs, so no redirect was checked. Leave --moved out when nothing is retired");
  return Object.entries(record);
};
const retired = values.moved ? readRetired(values.moved) : [];
const moves = retired.flatMap(([from, value]) => {
  const note = typeof value === "string" ? value.trim() : "";
  const to = note.match(/^(?:(?:merged into|moved to|replaced by|redirects? to)\s+)?((?:https?:\/\/|\/)\S*?)[.,;]?$/i)?.[1];
  if (!note) fail(from, "has no new address and no reason in the record of retired URLs");
  else if (!to && /\b(?:merged into|moved to|replaced by|redirects? to)\b|(?:^|\s)\/\S|https?:\/\//i.test(note)) fail(from, `its note ${JSON.stringify(note)} cannot be read, so its redirect was not checked. Write "moved to /new-address" and nothing after it`);
  else return [[from, to]];
  return [];
});
await each(moves, async ([from, to]) => {
  const old = new URL(from, site).href;
  if (!to) {
    const { status } = await get(old);
    if (![404, 410].includes(status)) fail(old, `is retired and answered ${status || "nothing"}, wanted 404 or 410`);
    return;
  }
  const target = new URL(to, site).href;
  await oneStep(old, target);
  const { status } = await get(target);
  if (status !== 200) fail(old, `was moved to ${target}, which answers ${status || "nothing"}`);
});

const invented = await get(`${site}/verify-live-no-such-page-${Date.now()}`);
if (invented.status !== 404) fail("404", `an invented path answered ${invented.status}, wanted 404`);

for (const note of notes) console.log(note);
if (values.record) {
  const pages = changed.map((url) => ({ url, ...seen.get(url), built: twins.has(url) ? createHash("sha256").update(readFileSync(twins.get(url).file)).digest("hex") : null }));
  writeFileSync(values.record, JSON.stringify({ version: 1, site, at: began, ok: !problems.length, pages, problems }, null, 2) + "\n");
}
if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s) on ${pages.length} pages of ${unique.length} in the sitemap`);
  process.exit(1);
}
console.log(`${values["crawl-only"] ? "crawl only, " : ""}live ok: ${changed.length} changed and ${pages.filter((url) => !changed.includes(url) && !files.includes(url)).length} sampled pages of ${unique.length} in the sitemap, ${expected.length} new sentences found, ${files.length} files, ${new Set(others).size} other addresses, ${retired.length} retired URLs, edge UNKNOWN`);
