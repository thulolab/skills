import { envelope, POLICY, SCHEMA } from "../../skills/growth/thulolab-seo/scripts/scorecard/contract.mjs";
import { panelDigest } from "../../skills/growth/thulolab-seo/scripts/scorecard/prompts.mjs";
import { groupDomains } from "../../skills/growth/thulolab-seo/scripts/scorecard/links-import.mjs";
import { datesIn, digest } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { windowsEnding } from "../../skills/growth/thulolab-seo/scripts/scorecard/windows.mjs";

export const NOW = "2026-12-29T12:00:00.000Z";
export const SITE = "example";
const ORIGIN = "https://example.com";

export const makeConfig = (more = {}) => ({
  version: 1, site: SITE, origins: [ORIGIN], owned: [{ host: "example.com" }], property: "sc-domain:example.com", language: "en",
  routes: { intended: [], entries: ["/"], priority: ["/pricing", "/guide-01"] }, exceptions: [], types: { guide: ["/guide-01", "/guide-02"] },
  brand: { aliases: [{ text: "calm lock" }], exclude: [] },
  search: { type: "web", country: null, device: null, lagDays: 3, credentials: null, imports: "seo/scorecard/search", inspect: 5 },
  links: { imports: "seo/scorecard/links", ratings: "seo/scorecard/link-ratings.json", sharedHosts: [] },
  answers: { dir: "../aeo", engines: ["chatgpt"], buyers: Array.from({ length: 10 }, (_, i) => id("p", i + 1)), repeats: 2, locale: "en-US", wrapper: "{prompt}", panel: { unbranded: [35, 90], branded: 5 }, competitors: [] },
  budgets: { prompts: 0, usd: 0, usdPerCall: 0.5, retries: 0 }, retention: { runs: null }, freshness: { search: 7, links: 35, answers: 35, ratings: 180 }, required: ["gate"], ...more,
});
export const id = (letter, n) => letter + String(n).padStart(2, "0");

export const ROUTES = ["/", "/pricing", ...Array.from({ length: 98 }, (_, i) => id("/guide-", i + 1))];
const at = (route) => ROUTES.indexOf(route);
const VERIFY = "node scripts/check-seo.ts --rule ";

export function unitRow(name, category, eligible, more = {}) {
  const inside = new Set(eligible), rest = ROUTES.map((_, i) => i).filter((i) => !inside.has(ROUTES[i]));
  return { id: name, version: 1, rule: name, condition: name + " holds", severity: "error", category, exclusion: category ? null : "site", tier: 2, owner: "page editor", verify: VERIFY + name, predicate: category ? "pages" : null, checked: category ? eligible.length : 1, eligible: category ? eligible.map(at) : [], evaluated: category ? eligible.map(at) : [], skipped: category && rest.length ? { "not one of: pages": rest } : {}, crashes: [], ...more };
}
export const fault = (unit, route, { tolerated = false, message = "is wrong", severity = "error", blocker = false, source = null } = {}) => ({ id: digest([unit, route, message], 16), unit, rule: unit, route, where: route, kind: message, message, severity, tolerated, blocker, source, element: null, target: null });

export function gateRows(units, findings, more = {}) {
  return {
    schema: 1, mode: { scoped: false, rules: [], skipManual: false, noBaseline: false, withExt: true }, build: { site: SITE, origin: ORIGIN, commit: "c0ffee", dirty: false, inputs: "in", output: "out" + digest(findings, 6), files: 100 }, buildUnchanged: true, registry: { digest: "registry-1", problems: [] },
    routes: ROUTES.map((route) => ({ route, source: null, title: route, type: null, lang: "en", canonical: ORIGIN + route, noindex: false })), units, findings,
    publication: { sources: ROUTES.map((route) => ({ route, path: route, held: false })), known: ["/"], unserved: [], noindex: {}, retired: {}, historical: [] },
    graph: { edges: ROUTES.slice(1).map((r) => ["/", r]), selfLinks: 0, broken: [], redirects: [], fragments: [] }, external: [{ name: "check-site", code: 0, outcome: "pass", signal: null, tail: "" }], verdict: findings.length ? "FAIL" : "PASS", totals: { failing: findings.length, debt: 0, warns: 0 }, ...more,
  };
}

const base = { site: SITE, collectedAt: NOW, observedAt: NOW, scope: "full", provider: "fixture", method: "fixture" };
export const gateSource = (rows, more = {}) => envelope({ ...base, source: "gate", rows, ...more });

function spread(category, count, total, avoid) {
  const units = Array.from({ length: count }, (_, i) => id(category + ".check-", i + 1)), findings = [];
  const pages = ROUTES.filter((r) => !avoid.includes(r));
  for (let i = 0; i < total; i++) findings.push(fault(units[i % count], pages[Math.floor(i / count)]));
  return { units: units.map((u) => unitRow(u, category, ROUTES)), findings };
}

export function goldenGate(before = false) {
  const keep = ["/pricing", "/guide-01"];
  const technical = spread("technical", 38, before ? 228 : 152, keep), content = spread("content", 13, before ? 115 : 129, keep);
  const some = ROUTES.slice(2, 42);
  const descriptions = some.slice(0, 10).map((r, i) => fault("meta.description", r, { message: "meta description is N characters", tolerated: i < 2 }));
  const blocked = before ? [] : [fault("site.noindex", "/pricing", { message: "is noindex but not on NOINDEX_OK", blocker: true })];
  const nav = ["/guide-10", "/guide-11", "/guide-12"].map((source) => ({ source, target: "/old-guide", element: '<a href="/old-guide">Old guide</a>', region: "nav" }));
  const units = [...technical.units, ...content.units, unitRow("meta.description", "content", some), unitRow("site.noindex", null, [])];
  const findings = [...technical.findings, ...content.findings, ...descriptions, ...blocked];
  return gateRows(units, findings, before ? {} : { graph: { edges: ROUTES.slice(1).map((r) => ["/", r]), selfLinks: 0, broken: nav, redirects: [], fragments: [] } });
}

export const WINDOWS = windowsEnding("2026-12-25");
const daily = (window, clicks, impressions) => datesIn(window).map((date, i) => ({ date, clicks: Math.floor(clicks / 28) + (i < clicks % 28 ? 1 : 0), impressions: Math.floor(impressions / 28) + (i < impressions % 28 ? 1 : 0) }));
export function searchRows(scope, now, then, { pages = null, queries, aggregation = "byProperty" } = {}) {
  const total = (t) => (t ? { clicks: t[0], impressions: t[1], aggregation } : { clicks: null, impressions: null });
  const days = (window, t) => (t && t[0] !== null && t[1] !== null ? { rows: daily(window, ...t), missing: [] } : null);
  return { request: { property: "sc-domain:example.com", type: "web", country: null, device: null, aggregation: "byProperty", dataState: "final", scope }, windows: WINDOWS, totals: { current: total(now), previous: total(then) }, days: { current: days(WINDOWS.current, now), previous: days(WINDOWS.previous, then) }, pages: pages ?? { current: null, previous: null }, ...(queries ? { queries } : {}) };
}
export const pageRows = (list) => ({ rows: list.map(([route, clicks, impressions]) => ({ url: ORIGIN + route, clicks, impressions })), truncated: false });
export const source = (name, rows, more = {}) => envelope({ ...base, source: name, window: WINDOWS.current, scope: name === "ai" ? "generativeAi" : "overall", rows, ...more });

export function linkRows(domains, ratings, observedAt = "2026-12-20", provider = "google-search-console") {
  const rows = domains.map(([host, targetPages, more = {}]) => ({ original: host, host, domain: host, owned: false, source: null, target: null, linkingPages: null, targetPages, placement: "unknown", ...more }));
  return { providers: [{ provider, observedAt, records: rows.length, domains: groupDomains(rows), owned: [], unresolved: [] }], ratings };
}
export const rating = (domain, value, date = "2026-12-01", more = {}) => ({ scope: { domain }, rating: value, placement: value === "good" ? "editorial" : "unknown", reason: "read", evidenceUrl: "https://" + domain + "/page", reviewer: "ana", date, ...more });
export function goldenLinks() {
  const names = Array.from({ length: 46 }, (_, i) => `site${String(i + 1).padStart(2, "0")}.example.org`.replace(".example", "-example"));
  const values = [...Array(8).fill("good"), "ok", "bad"];
  return linkRows(names.map((n, i) => [n, 46 - i]), [...values.map((v, i) => rating(names[i], v)), rating(names[10], "good", "2026-05-01"), rating(names[11], "ok", "2026-05-01")]);
}

export const prompts = (n = 40, branded = 5) => [...Array.from({ length: n }, (_, i) => ({ id: id("p", i + 1), prompt: `question number ${i + 1} about focus`, type: i % 2 ? "best" : "price", words: i % 3 ? "buyer" : "category", lang: "en" })), ...Array.from({ length: branded }, (_, i) => ({ id: id("b", i + 1), prompt: `calm lock question ${i + 1}`, type: "", words: "", lang: "" }))];
export function answerRows(marks, { audit = "2026-12-20", list = prompts(), more = {} } = {}) {
  const wrapper = "{prompt}";
  const captures = list.map((p, i) => ({ id: `cap-${audit}-${p.id}`, engine: "chatgpt", prompt: p.id, sample: 1, capturedAt: "2026-12-20T10:00:00Z", model: null, context: "fresh", file: `answers-${audit}/chatgpt/${p.id}.md`, text: digest(p.id, 16), ...marks(i, p), loss: null, competitors: [], traceComplete: true }));
  return { audit, panel: panelDigest(new Map(list.map((p) => [p.id, p])), wrapper), wrapper, prompts: list, buyers: makeConfig().answers.buyers, repeats: 2, engines: { chatgpt: { surface: "web", model: null, locale: "en-US", signedIn: false, context: "fresh", method: "capture" } }, captures, missing: [], reviewer: "ana", conflicts: [], facts: [], fixes: [], excuses: [], ...more };
}
export const mark = (retrieved, cited, named, recommended) => ({ retrieved, cited, named, recommended });
const yes = (test) => (test ? "yes" : "no");

export function snapshot(sources, { config = makeConfig(), prior = {}, clock = NOW, run = "20261229T120000Z-abcdef", deployments = [] } = {}) {
  return { schema: SCHEMA, policy: POLICY, run, site: SITE, clock, config, sources, deployments, prior: { gate: null, answers: null, links: null, ledger: null, ...prior } };
}

export function golden() {
  const pages = { current: pageRows([["/pricing", 12, 900], ...ROUTES.slice(2).map((r) => [r, 4, 300])]), previous: pageRows([["/pricing", 214, 1200], ...ROUTES.slice(2).map((r) => [r, 4, 300])]) };
  const gap = [{ code: "not-run", text: "20 planned answers were not captured: repeats wait for the paste pack", recovery: "Answer the paste packs, then run make scorecard-refresh with the same AUDIT." }];
  const total = (b, o) => ({ branded: { clicks: b, impressions: b * 40 }, other: { clicks: o, impressions: o * 50 } });
  const marks = (i) => mark(i < 14 ? "yes" : i < 22 ? "no" : "unknown", yes(i < 9), yes(i < 11), yes(i < 6));
  return snapshot([
    gateSource(goldenGate()), source("search", searchRows("overall", [1620, 84000], [600, 40000], { pages })), source("ai", searchRows("generativeAi", [80, 4000], [40, 2500])),
    source("brand", { native: { current: total(150, 1350), previous: total(120, 480) }, exports: { current: null, previous: null } }),
    envelope({ ...base, source: "links", scope: "sample", observedAt: "2026-12-20", rows: goldenLinks() }),
    envelope({ ...base, source: "answers", scope: "frozen-panel", observedAt: "2026-12-20T10:00:00Z", status: "partial", reasons: gap, rows: answerRows(marks) }),
  ], { prior: { gate: { rows: goldenGate(true), types: makeConfig().types, run: "earlier" } } });
}
