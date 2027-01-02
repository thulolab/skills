import { classifyQueries, split } from "./brand.mjs";
import { metric, POLICY, ratio } from "./contract.mjs";
import { brandChoice } from "./search-collect.mjs";
import { byText, stable, sum } from "./util.mjs";

const PERIODS = ["current", "previous"];

export function change(current, previous, why = null) {
  if (current === null || previous === null) return { value: null, relative: null, reason: why ?? "one of the two periods has no value" };
  return { value: current - previous, previous, relative: previous === 0 ? null : (current - previous) / previous, reason: null, note: previous === 0 && current > 0 ? "new" : null };
}

export const points = (now, then, why = null) => (now === null || then === null ? { value: null, reason: why ?? "one of the two rates has no value" } : { value: 100 * (now - then), previous: then, reason: null });

function totals(rows, source) {
  const at = (p) => rows.totals[p];
  const id = (p) => `${source}:${p}:total`;
  const one = (key) => metric({ unit: key, value: at("current")[key], counts: { current: at("current")[key], previous: at("previous")[key] }, evidence: PERIODS.map(id), comparison: change(at("current")[key], at("previous")[key]), reason: at("current")[key] === null ? `${key} for the current window are not known` : null });
  const rate = (p) => (at(p).clicks === null || at(p).impressions === null ? null : ratio(at(p).clicks, at(p).impressions));
  return { clicks: one("clicks"), impressions: one("impressions"), ctr: metric({ unit: "ratio", value: rate("current"), counts: { clicks: at("current").clicks, impressions: at("current").impressions }, denominator: at("current").impressions, evidence: [id("current")], comparison: points(rate("current"), rate("previous")), reason: rate("current") === null ? (at("current").impressions === 0 ? "no impressions, so no rate exists" : "clicks or impressions are not known") : null }) };
}

export function routeOf(url, origins) {
  try { const u = new URL(url); return origins.includes(u.origin) ? decodeURI(u.pathname) : null; } catch { return null; }
}

function pageTable(rows, config) {
  const table = new Map();
  for (const p of PERIODS) for (const row of rows.pages?.[p]?.rows ?? []) {
    const route = routeOf(row.url, config.origins), key = route ?? row.url;
    const at = table.get(key) ?? { route, url: row.url, current: null, previous: null };
    const old = at[p];
    at[p] = { clicks: add(old?.clicks, row.clicks), impressions: add(old?.impressions, row.impressions) };
    table.set(key, at);
  }
  return table;
}
const add = (a, b) => (a === undefined ? b : a === null || b === null ? null : a + b);

export function movements(table) {
  const gains = [], losses = [], unproved = [];
  for (const row of table.values()) {
    const now = row.current?.clicks ?? null, then = row.previous?.clicks ?? null;
    const entry = { page: row.route ?? row.url, current: now, previous: then };
    if (now === null || then === null) unproved.push({ ...entry, reason: row.current ? (row.previous ? "a count is not known" : "no row in the previous window") : "no row in the current window" });
    else if (now > then) gains.push({ ...entry, change: now - then });
    else if (now < then) losses.push({ ...entry, change: now - then });
  }
  gains.sort((a, b) => b.change - a.change || byText(a.page, b.page));
  losses.sort((a, b) => a.change - b.change || byText(a.page, b.page));
  unproved.sort((a, b) => (b.previous ?? 0) - (a.previous ?? 0) || byText(a.page, b.page));
  return { gains, losses, unproved };
}

export function inventoryFor(window, inventories, gate) {
  const dated = [...inventories].filter((i) => i.date <= window.end).sort((a, b) => byText(b.date, a.date))[0];
  if (dated) return { routes: new Set(dated.routes), basis: `deployed ${dated.date}`, proxy: false };
  return gate ? { routes: new Set(gate.routes.map((r) => r.route)), basis: "the current build, used as a proxy", proxy: true } : null;
}

function join(table, windows, inventories, gate) {
  return Object.fromEntries(PERIODS.map((p) => {
    const inventory = inventoryFor(windows[p], inventories, gate);
    if (!inventory) return [p, null];
    const seen = [...table.values()].filter((row) => row[p]);
    const retired = gate?.publication.retired ?? {};
    const off = seen.filter((row) => !row.route || !inventory.routes.has(row.route));
    const observed = new Set(seen.map((row) => row.route));
    return [p, {
      basis: inventory.basis, proxy: inventory.proxy, deployed: inventory.routes.size,
      withClicks: seen.filter((row) => inventory.routes.has(row.route) && row[p].clicks > 0).length,
      redirected: off.filter((row) => row.route && retired[row.route]).map((row) => row.route).sort(byText),
      unmatched: off.filter((row) => !(row.route && retired[row.route])).map((row) => row.route ?? row.url).sort(byText),
      withoutRow: [...inventory.routes].filter((r) => !observed.has(r)).sort(byText),
    }];
  }));
}

export function analyzeSearch(rows, { config, inventories = [], gate = null, source = "search" }) {
  const table = pageTable(rows, config);
  const listed = PERIODS.filter((p) => rows.pages?.[p]);
  return {
    windows: rows.windows, request: rows.request, ...totals(rows, source), days: Object.fromEntries(PERIODS.map((p) => [p, rows.days?.[p] ? { rows: rows.days[p].rows.length, missing: rows.days[p].missing ?? [] } : null])),
    pages: listed.length ? { listed, truncated: listed.some((p) => rows.pages[p].truncated), rows: Object.fromEntries([...table].map(([key, row]) => [key, { current: row.current, previous: row.previous }])), ...(listed.length === 2 ? movements(table) : { gains: [], losses: [], unproved: [] }), join: join(table, rows.windows, inventories, gate) } : null,
  };
}

const sameRequest = (a, b) => stable({ ...a.request, scope: null }) === stable({ ...b.request, scope: null }) && stable(a.windows) === stable(b.windows);

export function analyzeAi(rows, overall, context) {
  const out = analyzeSearch(rows, { ...context, source: "ai" });
  if (!overall) return { ...out, withheld: null, compared: false };
  if (!sameRequest(rows, overall)) return withhold(out, "it uses different dates, filters or aggregation than the web totals");
  for (const p of PERIODS) {
    const [a, b] = [rows.totals[p].aggregation, overall.totals[p].aggregation];
    if (a && b && a !== b) return withhold(out, `Google aggregated it ${a} and the web totals ${b}`);
    for (const key of ["clicks", "impressions"]) {
      const part = rows.totals[p][key], whole = overall.totals[p][key];
      if (part !== null && whole !== null && part > whole) return withhold(out, `${part} AI ${key} are more than the ${whole} in total, in the ${p} window`);
    }
  }
  return { ...out, withheld: null, compared: true };
}
function withhold(out, why) {
  const blank = (unit) => metric({ unit, value: null, reason: `withheld: ${why}` });
  return { ...out, clicks: blank("clicks"), impressions: blank("impressions"), ctr: blank("ratio"), pages: null, withheld: why, compared: false };
}

export function analyzeBrand(brandRows, search, config, policy = POLICY.search) {
  const choice = brandChoice(brandRows, search.queries, config.brand.aliases.length > 0);
  if (!choice) return null;
  let method = choice.method;
  const classes = Object.fromEntries(PERIODS.map((p) => {
    if (!choice.periods.includes(p)) return [p, null];
    if (choice.method !== "aliases") return [p, brandRows[choice.method][p]];
    const found = classifyQueries(search.queries[p].rows, config.brand, config.language);
    method = found.method;
    return [p, found];
  }));
  const of = (key) => {
    const at = Object.fromEntries(PERIODS.map((p) => [p, classes[p] ? split(search.totals[p][key], classes[p].branded[key], classes[p].other[key], policy === 1 ? "clicks" : key) : null]));
    const now = at.current, then = at.previous, whole = (s) => s && s.unknown !== null;
    const why = !then ? "the previous window cannot be split the same way" : !whole(now) || !whole(then) ? "one of the two splits is not valid" : null;
    return {
      current: now, previous: then, branded: change(whole(now) ? now.branded : null, whole(then) ? then.branded : null, why), other: change(whole(now) ? now.other : null, whole(then) ? then.other : null, why),
      share: points(now?.share ?? null, then?.share ?? null, why),
    };
  };
  return { method, clicks: of("clicks"), impressions: of("impressions"), queries: Object.fromEntries(PERIODS.map((p) => [p, classes[p]?.branded.queries === undefined ? null : { branded: classes[p].branded.queries, other: classes[p].other.queries, unknown: classes[p].unknown.queries }])), visibleClicks: search.queries?.current ? sum(search.queries.current.rows.map((r) => r.clicks)) : null };
}

export const pageUrl = (route, config) => config.origins[0] + encodeURI(route).replace(/%25([0-9A-Fa-f]{2})/g, "%$1");

export function inspectionList(search, config, { follow = [], rest = [], retired = {} } = {}) {
  const pages = search?.pages, shown = Object.entries(pages?.rows ?? {}).filter(([, row]) => row.current);
  const fresh = [...config.routes.priority, ...(pages?.losses ?? []).map((l) => l.page), ...(pages?.unproved ?? []).filter((l) => l.previous && l.current === null).map((l) => l.page)];
  const top = shown.sort(([a, x], [b, y]) => (y.current.clicks ?? 0) - (x.current.clicks ?? 0) || (y.current.impressions ?? 0) - (x.current.impressions ?? 0) || byText(a, b)).map(([page]) => page);
  const open = (url) => !retired[routeOf(url, config.origins)];
  return [...new Set([...follow, ...[...fresh, ...top].filter((page) => page.startsWith("/")).map((page) => pageUrl(page, config)), ...rest])].filter(open).slice(0, config.search.inspect);
}
