import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { InvalidData, isDate, readJson, UsageError } from "./util.mjs";
import { phraseKey } from "./brand.mjs";
import { isExact } from "./budget.mjs";
import { cleanHost } from "./domains.mjs";

export const CONFIG_VERSION = 1;
const DEFAULT_FRESHNESS = { search: 7, links: 35, answers: 35, ratings: 180 };
export const ENGINES = ["chatgpt", "claude", "perplexity", "gemini", "google-ai-mode", "copilot"];
const SECRET_KEYS = /token|secret|password|private_?key|api_?key|cookie/i;
const TYPES = ["web", "image", "video", "news", "discover", "googleNews"];

const isText = (v) => typeof v === "string" && v.trim() !== "";
const isList = (v, test = isText) => Array.isArray(v) && v.every(test);
const isRoute = (v) => isText(v) && v.startsWith("/");
const isCount = (v) => Number.isInteger(v) && v >= 0;
const isAmount = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
const isOrigin = (v) => { try { const u = new URL(v); return u.origin === v && ["http:", "https:"].includes(u.protocol); } catch { return false; } };
const isHost = (v) => isText(v) && !/[/:\s]/.test(v);

const secretPaths = (value, at = "") => (value && typeof value === "object" ? Object.entries(value).flatMap(([k, v]) => (SECRET_KEYS.test(k) ? [at + k] : secretPaths(v, `${at}${k}.`))) : []);

export function configProblems(c) {
  const out = [];
  const need = (ok, text) => { if (!ok) out.push(text); };
  const known = (value, keys, at) => { for (const k of Object.keys(value ?? {})) if (!keys.includes(k)) out.push(`${at}${k} is not a setting. Known: ${keys.join(", ")}`); };
  if (!c || typeof c !== "object" || Array.isArray(c)) return ["the config is not an object"];
  if (c.version !== CONFIG_VERSION) return [`version is ${JSON.stringify(c.version)}, this version reads ${CONFIG_VERSION}`];
  for (const path of secretPaths({ ...c, types: null })) out.push(`${path} looks like a credential. Keep it in the Keychain or a CI secret and name it in search.credentials`);
  known(c, ["version", "site", "origins", "owned", "property", "language", "routes", "exceptions", "types", "brand", "search", "links", "answers", "budgets", "retention", "freshness", "required"], "");
  need(isText(c.site) && /^[a-z0-9][a-z0-9._-]*$/.test(c.site), "site must be a short id of lowercase letters, digits, dots, dashes or underscores");
  need(isList(c.origins, isOrigin) && c.origins.length, "origins must list at least one origin such as https://example.com");
  need(isList(c.owned, (o) => isHost(o?.host) && (o.path === undefined || isRoute(o.path)) && (o.segment === undefined || isText(o.segment))), "owned must list { host, path?, segment? } entries");
  need(isText(c.property) && (/^sc-domain:[^/\s]+$/.test(c.property) || /^https?:\/\/.+\/$/.test(c.property)), "property must be sc-domain:<domain> or a URL prefix that ends in /");
  need(isText(c.language), "language is missing");
  known(c.routes, ["intended", "entries", "priority", "deployments"], "routes.");
  for (const key of ["intended", "entries", "priority"]) need(isList(c.routes?.[key], isRoute), `routes.${key} must be a list of paths that start with /`);
  need(c.routes?.entries?.length > 0, "routes.entries needs at least one page where visitors start");
  need(isList(c.exceptions, (e) => isText(e?.unit) && isRoute(e.route) && isText(e.reason) && isDate(e.expires)), "exceptions must list { unit, route, reason, expires: YYYY-MM-DD }");
  need(c.types && typeof c.types === "object" && Object.values(c.types).every((v) => isList(v, isRoute)), "types must map a page type to a list of path prefixes");
  if (c.brand) {
    known(c.brand, ["aliases", "exclude"], "brand.");
    const aliasOk = isList(c.brand.aliases, (a) => isText(a?.text) && ["boolean", "undefined"].includes(typeof a.ambiguous) && (a.language === undefined || isText(a.language)));
    need(aliasOk, "brand.aliases must list { text, ambiguous?, language? }");
    need(isList(c.brand.exclude), "brand.exclude must be a list of phrases");
    if (aliasOk && isList(c.brand.exclude) && isText(c.language)) {
      const seen = new Map();
      for (const a of c.brand.aliases) {
        const key = phraseKey(a.text, a.language ?? c.language);
        if (seen.has(key)) out.push(`brand.aliases lists ${JSON.stringify(a.text)} twice, so its meaning is not settled`);
        seen.set(key, a);
      }
      for (const text of c.brand.exclude) if (seen.has(phraseKey(text, c.language))) out.push(`${JSON.stringify(text)} is both a brand alias and an exclusion`);
    }
  }
  if (c.search) {
    known(c.search, ["type", "country", "device", "lagDays", "credentials", "imports", "inspect"], "search.");
    need(TYPES.includes(c.search.type), `search.type must be one of ${TYPES.join(", ")}`);
    need(c.search.country === null || /^[a-z]{3}$/.test(c.search.country), "search.country must be null or a three-letter code such as usa");
    need([null, "DESKTOP", "MOBILE", "TABLET"].includes(c.search.device), "search.device must be null, DESKTOP, MOBILE or TABLET");
    need(Number.isInteger(c.search.lagDays) && c.search.lagDays >= 1, "search.lagDays must be 1 or more");
    need(isCount(c.search.inspect) && c.search.inspect <= 2000, "search.inspect must be 0 to 2000 URLs a day");
    need(isText(c.search.imports), "search.imports must name a folder");
    const k = c.search.credentials;
    need(k === null || (k && Object.keys(k).length === 1 && (isText(k.keychain) || /^[A-Z][A-Z0-9_]*$/.test(k.env ?? ""))), "search.credentials must be null, { keychain: <service> } or { env: <NAME> }");
  }
  if (c.links) {
    known(c.links, ["imports", "ratings", "sharedHosts"], "links.");
    need(isText(c.links.imports) && isText(c.links.ratings), "links needs an imports folder and a ratings file");
    need(isList(c.links.sharedHosts, isHost), "links.sharedHosts must be a list of hosts");
  }
  if (c.answers) {
    known(c.answers, ["dir", "engines", "buyers", "repeats", "locale", "wrapper", "panel", "competitors"], "answers.");
    need(isText(c.answers.dir), "answers.dir must name the AEO folder");
    need(isList(c.answers.engines, (e) => ENGINES.includes(e)) && new Set(c.answers.engines).size === c.answers.engines.length, `answers.engines must be a list from ${ENGINES.join(", ")}`);
    need(isList(c.answers.buyers, (id) => /^p\d+$/.test(id)) && new Set(c.answers.buyers).size === c.answers.buyers.length, "answers.buyers must list unbranded prompt ids once each");
    need(isCount(c.answers.repeats), "answers.repeats must be a whole number");
    need(isText(c.answers.locale), "answers.locale is missing");
    need(isText(c.answers.wrapper) && c.answers.wrapper.split("{prompt}").length === 2, "answers.wrapper must hold {prompt} exactly once");
    need(isList(c.answers.competitors, (x) => isText(x?.name) && isList(x.aliases ?? [])), "answers.competitors must list { name, aliases? }");
    const [low, high] = c.answers.panel?.unbranded ?? [];
    need(isCount(low) && isCount(high) && low <= high && isCount(c.answers.panel?.branded), "answers.panel must be { unbranded: [low, high], branded }");
  }
  known(c.budgets, ["prompts", "usd", "usdPerCall", "retries", "acceptOverrun"], "budgets.");
  need(isCount(c.budgets?.prompts) && isAmount(c.budgets?.usd) && isAmount(c.budgets?.usdPerCall) && isCount(c.budgets?.retries), "budgets needs prompts, usd, usdPerCall and retries, none below 0");
  need(!isAmount(c.budgets?.usd) || !isAmount(c.budgets?.usdPerCall) || (isExact(c.budgets.usd) && isExact(c.budgets.usdPerCall)), "budgets.usd and budgets.usdPerCall take at most six decimals");
  need([undefined, true, false].includes(c.budgets?.acceptOverrun), "budgets.acceptOverrun must be true or false");
  need(c.retention && (c.retention.runs === null || (isCount(c.retention.runs) && c.retention.runs >= 2)), "retention.runs must be null to keep every run, or 2 or more");
  known(c.freshness, Object.keys(DEFAULT_FRESHNESS), "freshness.");
  for (const key of Object.keys(DEFAULT_FRESHNESS)) need(Number.isInteger(c.freshness?.[key]) && c.freshness[key] > 0, `freshness.${key} must be a number of days`);
  need(isList(c.required, (s) => ["gate", "search", "ai", "brand", "links", "answers"].includes(s)), "required must list sources from gate, search, ai, brand, links, answers");
  for (const s of c.required ?? []) if (!configured(c).includes(s)) out.push(`required names ${s}, which this config turns off`);
  return out;
}

export function loadConfig(site, given) {
  if (!existsSync(site)) throw new UsageError(`the site folder ${site} does not exist`);
  const path = given ? (isAbsolute(given) ? given : resolve(site, given)) : join(site, "seo/scorecard.config.json");
  if (!existsSync(path)) throw new UsageError(`${path} does not exist. Run the website installer, or pass --config`);
  const config = readJson(path);
  const problems = configProblems(config);
  if (problems.length) throw new InvalidData(`${path}:\n  ${problems.join("\n  ")}`);
  const plainHost = (h) => cleanHost(h) ?? h.toLowerCase();
  config.owned = config.owned.map((o) => ({ ...o, host: plainHost(o.host) }));
  if (config.links) config.links.sharedHosts = config.links.sharedHosts.map(plainHost);
  return { config, path, base: site, folder: dirname(path) };
}

export const configured = (c) => ["gate", ...(c.search ? ["search", "ai"] : []), ...(c.search && c.brand ? ["brand"] : []), ...(c.links ? ["links"] : []), ...(c.answers ? ["answers"] : [])];

export const ownsUrl = (config, url) => {
  let parsed;
  try { parsed = new URL(url); } catch { return false; }
  if (!["http:", "https:"].includes(parsed.protocol)) return false;
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  return config.owned.some((o) => {
    if (host !== o.host && !host.endsWith("." + o.host)) return false;
    if (o.path && !(parsed.pathname === o.path || parsed.pathname.startsWith(o.path.endsWith("/") ? o.path : o.path + "/"))) return false;
    return !o.segment || parsed.pathname.split("/").includes(o.segment);
  });
};

export const typeOf = (config, route) => Object.entries(config.types).flatMap(([type, prefixes]) => prefixes.filter((p) => (p.endsWith("/") ? route.startsWith(p) || route === p : route === p)).map((p) => [p.length, type])).sort((a, b) => b[0] - a[0])[0]?.[1] ?? "other";
