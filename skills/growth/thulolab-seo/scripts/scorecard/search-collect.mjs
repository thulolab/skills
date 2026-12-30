import { join } from "node:path";
import { envelope, missing, reason } from "./contract.mjs";
import { accessToken, client, hosts, readCredential } from "./search-api.mjs";
import { manifests, pairOf, readSearchImport } from "./search-import.mjs";
import { addDays, datesIn, InvalidData, pacificDate, sum, Unavailable } from "./util.mjs";
import { AI_SINCE, BRAND_SINCE, covers, searchWindows, windowsEnding } from "./windows.mjs";

const PERIODS = ["current", "previous"];
const EMPTY = { clicks: null, impressions: null };
const lost = (error) => reason(error.code ?? "failed", error.message, error.recovery ?? "Run again.");
const both = async (fn) => { const out = {}; for (const p of PERIODS) out[p] = await fn(p); return out; };
const requestOf = (config, scope, aggregation) => ({ property: config.property, type: config.search.type, country: config.search.country, device: config.search.device, aggregation, dataState: "final", scope });
const envelopeBase = (config, now, source, scope) => ({ source, site: config.site, provider: "google-search-console", scope, collectedAt: now });

async function attempt(reasons, label, fallback, fn) {
  try { return await fn(); } catch (error) {
    if (!(error instanceof Unavailable)) throw error;
    reasons.push({ ...lost(error), text: `${label}: ${error.message}` });
    return fallback;
  }
}

const counts = ({ clicks, impressions }) => ({ clicks, impressions });
const keyed = (name) => (reply) => ({ rows: reply.rows.map((r) => ({ [name]: r.keys[0], ...counts(r) })), truncated: reply.truncated });

function totalOf(reply, reasons, label) {
  const row = reply.rows[0];
  if (row) return { ...counts(row), aggregation: reply.aggregation };
  reasons.push(reason("no-row", `${label}: Google returned no row, which does not prove zero`, "Check the same window in Search Console."));
  return { ...EMPTY, aggregation: reply.aggregation };
}

function reconcile(rows, windows, reasons, label) {
  for (const p of PERIODS) {
    const days = rows.days[p]?.rows;
    if (!days || rows.totals[p].clicks === null) continue;
    const have = new Set(days.map((d) => d.date));
    rows.days[p].missing = datesIn(windows[p]).filter((d) => !have.has(d));
    for (const key of ["clicks", "impressions"]) if (sum(days.map((d) => d[key])) !== rows.totals[p][key]) reasons.push(reason("days-differ", `${label} ${p}: the days add up to ${sum(days.map((d) => d[key]))} ${key}, the total is ${rows.totals[p][key]}${rows.days[p].missing.length ? `, and ${rows.days[p].missing.length} days have no row` : ""}`, "Collect the window again once every day is final."));
  }
}

async function fromApi(config, now, api) {
  const { type, country, device, lagDays } = config.search;
  const filters = [["country", country], ["device", device]].filter(([, v]) => v).map(([dimension, expression]) => ({ dimension, operator: "equals", expression }));
  const aggregation = ["discover", "googleNews"].includes(type) ? "auto" : "byProperty";
  const base = { type, ...(filters.length ? { dimensionFilterGroups: [{ filters }] } : {}) };
  const today = pacificDate(now);
  const settled = await api.query({ ...base, dimensions: ["date"], dataState: "all", startDate: addDays(today, -10), endDate: today });
  const windows = searchWindows(now, lagDays, settled.firstIncomplete);
  const ask = (p, more) => api.query({ ...base, startDate: windows[p].start, endDate: windows[p].end, ...more });
  const block = async (scope, periods, extra) => {
    const reasons = [];
    const each = (label, shape, more) => both((p) => (periods.includes(p) ? attempt(reasons, `${label}, ${p} window`, null, async () => shape(await ask(p, { scope, ...more }))) : null));
    const totals = await both((p) => (periods.includes(p) ? attempt(reasons, `totals, ${p} window`, EMPTY, async () => totalOf(await ask(p, { scope, aggregationType: aggregation }), reasons, `totals, ${p} window`)) : EMPTY));
    if (periods.every((p) => totals[p].clicks === null) && reasons.some((r) => r.code !== "no-row")) return { rows: null, reasons };
    const rows = { request: requestOf(config, scope, aggregation), windows, totals, days: await each("days", keyed("date"), { dimensions: ["date"], aggregationType: aggregation }), pages: await each("pages", keyed("url"), { dimensions: ["page"] }) };
    for (const [name, dimension] of extra) rows[name] = await each(name, keyed(dimension), { dimensions: [dimension] });
    reconcile(rows, windows, reasons, scope);
    for (const p of PERIODS) for (const name of ["pages", "queries"]) if (rows[name]?.[p]?.truncated) reasons.push(reason("row-cap", `${name}, ${p} window: the row limit was reached`, "Totals are not affected. Narrow the filters to see the rest."));
    return { rows, reasons };
  };
  const overall = await block("overall", PERIODS, [["queries", "query"]]);
  const aiPeriods = PERIODS.filter((p) => covers(AI_SINCE, windows[p]));
  const ai = aiPeriods.length ? await block("generativeAi", aiPeriods, [["countries", "country"], ["devices", "device"]]) : { rows: null, reasons: [] };
  for (const p of PERIODS) if (!aiPeriods.includes(p)) ai.reasons.push(reason("before-start", `Google AI data starts on ${AI_SINCE}, so the ${p} window is not covered`, `Wait until a window starts on or after ${AI_SINCE}.`));
  const brandReasons = [];
  const native = await both((p) => (covers(BRAND_SINCE, windows[p]) ? attempt(brandReasons, `brand classes, ${p} window`, null, async () => {
    const reply = await ask(p, { dimensions: ["brandedClassification"], aggregationType: aggregation });
    const of = (name) => { const row = reply.rows.find((r) => r.keys[0] === name); return row ? counts(row) : EMPTY; };
    return reply.rows.length ? { branded: of("BRANDED"), other: of("NON_BRANDED") } : null;
  }) : null));
  return { windows, overall, ai, brand: { rows: { native, exports: { current: null, previous: null } }, reasons: brandReasons }, method: "search-analytics-api", observedAt: now };
}

function fromImports(config, now, base) {
  const read = [], invalid = { ai: [], brand: [] };
  for (const m of manifests(join(base, config.search.imports), "search")) {
    const subset = m.scope === "generativeAi" ? "ai" : config.brand && m.scope === "overall" && ["branded", "other"].includes(m.brand) ? "brand" : null;
    try { read.push(readSearchImport(m, config, now)); }
    catch (error) {
      if (!subset || !(error instanceof InvalidData)) throw error;
      invalid[subset].push(reason("invalid-export", error.message, "Correct the import file or export again."));
    }
  }
  const unknown = read.filter((i) => i.scope === "unknown").length;
  const overall = pairOf(read, "overall");
  if (!overall.current) throw new Unavailable("no-export", `${config.search.imports} holds no export of the whole property`, "Export the performance report for 28 final days and describe it as in SCORECARD.md.");
  const windows = windowsEnding(overall.current.window.end);
  const early = (p) => reason("before-start", `Google AI data starts on ${AI_SINCE}, so the ${p} window is not covered`, `Wait until a window starts on or after ${AI_SINCE}.`);
  const block = (pair, scope, label) => {
    const reasons = PERIODS.flatMap((p) => (scope === "generativeAi" && !covers(AI_SINCE, windows[p]) ? [early(p)] : pair[p] ? pair[p].reasons.map((r) => ({ ...r, text: `${label}, ${p} window: ${r.text}` })) : [reason("no-earlier-export", `${label}: no export covers ${windows[p].start} to ${windows[p].end}`, "Export that window with the same filters.")]));
    const at = (fn) => Object.fromEntries(PERIODS.map((p) => [p, pair[p] ? fn(pair[p]) : null]));
    const rows = { request: requestOf(config, scope, "byProperty"), windows, totals: Object.fromEntries(PERIODS.map((p) => [p, pair[p] ? { ...pair[p].total, aggregation: "byProperty" } : EMPTY])), days: at((i) => ({ rows: i.days, missing: [] })), pages: at((i) => i.pages), ...(scope === "overall" ? { queries: at((i) => i.queries) } : {}) };
    for (const p of PERIODS) for (const name of ["pages", "queries"]) if (rows[name]?.[p]?.truncated) reasons.push(reason("row-cap", `${name}, ${p} window: the export stops at 1,000 rows`, "Totals are not affected. Use the API to read the rest."));
    return { rows, reasons };
  };
  const main = block(overall, "overall", "web totals");
  if (unknown) main.reasons.push(reason("unknown-scope", `${unknown} export${unknown > 1 ? "s have" : " has"} an unknown scope and ${unknown > 1 ? "were" : "was"} left out`, "Say in the import file whether it is overall or generativeAi."));
  const aligned = (scope, brand) => { const own = read.filter((i) => i.scope === scope && i.brand === brand); return Object.fromEntries(PERIODS.map((p) => [p, own.filter((i) => i.window.end === windows[p].end).sort((a, b) => (a.exportedAt < b.exportedAt ? 1 : -1))[0] ?? null])); };
  const aiPair = aligned("generativeAi", null);
  for (const p of PERIODS) if (aiPair[p] && !covers(AI_SINCE, windows[p])) aiPair[p] = null;
  const ai = aiPair.current ? block(aiPair, "generativeAi", "Google AI") : { rows: null, reasons: [!covers(AI_SINCE, windows.current) ? early("current") : reason("no-export", `no Google AI export covers ${windows.current.start} to ${windows.current.end}`, "Export the AI performance report for the same 28 days.")] };
  const sets = { branded: aligned("overall", "branded"), other: aligned("overall", "other") };
  const exports = Object.fromEntries(PERIODS.map((p) => [p, sets.branded[p] && sets.other[p] ? { branded: sets.branded[p].total, other: sets.other[p].total } : null]));
  return { invalid, windows, overall: main, ai, brand: { rows: { native: { current: null, previous: null }, exports }, reasons: [] }, method: "search-console-export", observedAt: overall.current.observedAt };
}

export function brandChoice(brandRows, queries, hasAliases) {
  const whole = (x) => x && x.branded.clicks !== null && x.other.clicks !== null;
  for (const method of ["native", "exports"]) if (PERIODS.every((p) => whole(brandRows[method][p]))) return { method, periods: PERIODS };
  if (hasAliases && PERIODS.every((p) => queries?.[p])) return { method: "aliases", periods: PERIODS };
  for (const method of ["native", "exports"]) if (whole(brandRows[method].current)) return { method, periods: ["current"] };
  if (hasAliases && queries?.current) return { method: "aliases", periods: ["current"] };
  return null;
}

const state = (part) => (part.rows === null ? "unavailable" : part.reasons.length ? "partial" : "complete");

export async function collectSearch({ config, base, now, offline, connect }) {
  let got;
  try {
    if (offline || !config.search.credentials) got = fromImports(config, now, base);
    else got = await fromApi(config, now, connect ? await connect() : client({ property: config.property, token: await accessToken(readCredential(config.search.credentials), hosts()), at: hosts() }));
  } catch (error) {
    if (!(error instanceof Unavailable) && !(error instanceof InvalidData)) throw error;
    const status = error instanceof InvalidData ? "invalid" : "unavailable";
    const why = [error instanceof InvalidData ? reason("invalid-export", error.message, "Correct the import file or export again.") : lost(error)];
    return ["search", "ai", ...(config.brand ? ["brand"] : [])].map((source) => missing(envelopeBase(config, now, source, null), status, why));
  }
  const window = got.windows.current;
  const make = (source, scope, part) => {
    if (got.invalid?.[source]?.length) return missing({ ...envelopeBase(config, now, source, scope), window, method: got.method }, "invalid", got.invalid[source]);
    const reasons = part.reasons;
    if (part.rows === null) return missing({ ...envelopeBase(config, now, source, scope), window, method: got.method }, "unavailable", reasons.length ? reasons : [reason("no-data", "nothing was returned", "Run again.")]);
    return envelope({ ...envelopeBase(config, now, source, scope), window, observedAt: got.observedAt, method: got.method, status: state(part), reasons, rows: part.rows });
  };
  const out = [make("search", "overall", got.overall), make("ai", "generativeAi", got.ai)];
  if (config.brand) {
    const choice = brandChoice(got.brand.rows, got.overall.rows?.queries, config.brand.aliases.length > 0);
    const why = choice === null ? [...got.brand.reasons, reason("no-classifier", "nothing here can tell brand searches from others", "Add brand.aliases, or export the branded and non-branded reports.")]
      : choice.periods.length < 2 ? [...got.brand.reasons, reason("one-period", "only the current window can be split, so no change is shown", "Add brand.aliases and query rows for both windows.")] : [];
    out.push(make("brand", "overall", { rows: choice === null ? null : got.brand.rows, reasons: why }));
  }
  return out;
}

export async function inspectUrls({ config, now, urls, connect }) {
  const basis = envelopeBase(config, now, "index", "url-inspection");
  if (!urls.length) return null;
  const rows = [], reasons = [];
  let api;
  try { api = connect ? await connect() : client({ property: config.property, token: await accessToken(readCredential(config.search.credentials), hosts()), at: hosts() }); }
  catch (error) { if (!(error instanceof Unavailable)) throw error; return missing(basis, "unavailable", [lost(error)]); }
  for (const url of urls) {
    try { rows.push(await api.inspect(url, config.language)); } catch (error) {
      if (!(error instanceof Unavailable)) throw error;
      reasons.push({ ...lost(error), text: `stopped after ${rows.length} of ${urls.length} URLs: ${error.message}` });
      break;
    }
  }
  if (!rows.length) return missing(basis, "unavailable", reasons);
  return envelope({ ...basis, observedAt: now, method: "url-inspection-api", status: reasons.length ? "partial" : "complete", reasons, rows });
}

