import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import { reason } from "./contract.mjs";
import { column, count, parseCsv } from "./csv.mjs";
import { addDays, datesIn, daysBetween, InvalidData, isDate, isMoment, pacificDate, readJson, sum } from "./util.mjs";
import { WINDOW_DAYS } from "./windows.mjs";

const EXPORT_CAP = 1000;
const SCOPES = ["overall", "generativeAi", "unknown"];
const UNCLEAR = new Set(["0", "~", "-", ""]);
const ZERO_OR_NOT = "zero or unavailable";

export function manifests(folder, kind) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).filter((name) => name.endsWith(".import.json")).sort().map((name) => ({ ...readJson(join(folder, name)), path: join(folder, name), folder })).filter((m) => m.kind === kind);
}

export function readPart(m, name) {
  const path = resolve(m.folder, name);
  if (!path.startsWith(resolve(m.folder) + sep)) throw new InvalidData(`${basename(m.path)} names ${name}, which is outside its folder`);
  if (!existsSync(path)) throw new InvalidData(`${basename(m.path)} names ${name}, which does not exist`);
  return parseCsv(readFileSync(path, "utf8"), name);
}

function cell(text, where, ai) {
  if (ai && UNCLEAR.has(text.trim())) return { value: null, original: text, reason: ZERO_OR_NOT };
  return { value: count(text, where) };
}

function counted(row, keys, where, ai) {
  const clicks = cell(row[keys.clicks], where, ai), impressions = cell(row[keys.impressions], where, ai);
  if (clicks.value !== null && impressions.value !== null && clicks.value > impressions.value) throw new InvalidData(`${where} has more clicks than impressions`);
  const unclear = Object.fromEntries(Object.entries({ clicks, impressions }).filter(([, c]) => c.value === null).map(([k, c]) => [k, { cell: c.original, reason: c.reason }]));
  return { clicks: clicks.value, impressions: impressions.value, ...(Object.keys(unclear).length ? { unclear } : {}) };
}

function table(m, name, names, key, ai) {
  const rows = readPart(m, name);
  const at = column(rows, names, name), clicks = column(rows, ["Clicks"], name), impressions = column(rows, ["Impressions"], name);
  const seen = new Set();
  const out = rows.map((row, i) => {
    const id = row[at].trim();
    if (!id) throw new InvalidData(`${name} line ${i + 2} has no ${key}`);
    if (key !== "query" && seen.has(id)) throw new InvalidData(`${name} lists ${id} twice`);
    seen.add(id);
    return { [key]: id, ...counted(row, { clicks, impressions }, `${name} line ${i + 2}`, ai) };
  });
  return { rows: out, truncated: out.length >= EXPORT_CAP };
}

export function readSearchImport(m, config, now) {
  const at = basename(m.path);
  const bad = (text) => { throw new InvalidData(`${at}: ${text}`); };
  if (m.version !== 1) bad(`version is ${JSON.stringify(m.version)}, this version reads 1`);
  if (!SCOPES.includes(m.scope)) bad(`scope must be one of ${SCOPES.join(", ")}`);
  if (m.property !== config.property) bad(`property is ${m.property}, the config has ${config.property}`);
  for (const key of ["type", "country", "device"]) if ((m[key] ?? null) !== config.search[key]) bad(`${key} is ${JSON.stringify(m[key] ?? null)}, the config has ${JSON.stringify(config.search[key])}. Export again with the same filters`);
  if (m.aggregation !== "byProperty") bad("aggregation must be byProperty, which is what the dates chart of a property shows");
  if (m.dataState !== "final") bad("dataState must be final. Leave out the last days until Search Console has settled them");
  if (![undefined, null, "branded", "other"].includes(m.brand)) bad("brand must be null, branded or other");
  if (!isDate(m.window?.start) || !isDate(m.window?.end) || daysBetween(m.window.start, m.window.end) !== WINDOW_DAYS - 1) bad(`window must be exactly ${WINDOW_DAYS} days`);
  if (!isMoment(m.exportedAt) || Date.parse(m.exportedAt) > Date.parse(now)) bad("exportedAt must be the time of the export, and not in the future");
  const lastFinal = addDays(pacificDate(isDate(m.exportedAt) ? m.exportedAt + "T12:00:00Z" : m.exportedAt), -config.search.lagDays);
  if (m.window.end > lastFinal) bad(`the window ends after ${lastFinal}, the last day Google had settled at the export`);
  if (!m.files?.dates) bad("files.dates is needed, because it proves the window and gives the property total");
  const ai = m.scope === "generativeAi";
  if (ai && m.brand != null) bad("a Google AI export cannot carry a brand filter");
  const days = table(m, m.files.dates, ["Date"], "date", ai).rows.sort((a, b) => (a.date < b.date ? -1 : 1));
  const want = datesIn(m.window);
  const absent = want.filter((d) => !days.some((row) => row.date === d));
  if (absent.length) bad(`${m.files.dates} has no row for ${absent.slice(0, 3).join(", ")}${absent.length > 3 ? ` and ${absent.length - 3} more days` : ""}`);
  if (days.length !== want.length) bad(`${m.files.dates} has days outside the window`);
  const total = {}, reasons = [];
  for (const key of ["clicks", "impressions"]) {
    const unclear = days.filter((d) => d[key] === null);
    const stated = m.totals?.[key];
    if (!unclear.length) {
      total[key] = sum(days.map((d) => d[key]));
      if (stated !== undefined && count(String(stated), `${at} totals.${key}`) !== total[key]) bad(`totals.${key} is ${stated}, the days add up to ${total[key]}`);
    } else if (stated !== undefined && !UNCLEAR.has(String(stated).trim())) {
      total[key] = count(String(stated), `${at} totals.${key}`);
      const known = sum(days.map((d) => d[key] ?? 0));
      if (total[key] < known) bad(`totals.${key} is ${stated}, the days that can be read already add up to ${known}`);
    }
    else { total[key] = null; reasons.push(reason("unclear-cells", `${key}: ${unclear.length} of ${days.length} days show 0, ~ or -, which means ${ZERO_OR_NOT}`, "Read the same window through the API, or add the total shown above the chart to totals in the import file.")); }
  }
  if (total.clicks !== null && total.impressions !== null && total.clicks > total.impressions) bad("totals has more clicks than impressions");
  const part = (key, names) => (m.files[key === "url" ? "pages" : "queries"] ? table(m, m.files[key === "url" ? "pages" : "queries"], names, key, ai) : null);
  const pages = part("url", ["Top pages", "Page"]), vague = pages?.rows.filter((r) => r.unclear).length;
  if (vague) reasons.push(reason("unclear-cells", `pages: ${vague} of ${pages.rows.length} rows show 0, ~ or -, which means ${ZERO_OR_NOT}`, "Read the same window through the API."));
  return { scope: m.scope, brand: m.brand ?? null, window: m.window, exportedAt: m.exportedAt, observedAt: earlier(m.exportedAt, addDays(m.window.end, config.search.lagDays) + "T23:59:59Z"), days, total, reasons, pages, queries: ai ? null : part("query", ["Top queries", "Query"]) };
}

const earlier = (a, b) => (Date.parse(isDate(a) ? a + "T23:59:59Z" : a) <= Date.parse(b) ? a : b);

export function pairOf(imports, scope, brand = null) {
  const own = imports.filter((i) => i.scope === scope && i.brand === brand).sort((a, b) => (a.window.end !== b.window.end ? (a.window.end < b.window.end ? 1 : -1) : a.exportedAt < b.exportedAt ? 1 : -1));
  const current = own[0] ?? null;
  const previous = current ? own.find((i) => i.window.end === addDays(current.window.start, -1)) ?? null : null;
  return { current, previous };
}
