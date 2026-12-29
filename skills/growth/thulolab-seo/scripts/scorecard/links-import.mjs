import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { envelope, missing, reason } from "./contract.mjs";
import { column, count } from "./csv.mjs";
import { ownsUrl } from "./config.mjs";
import { cleanHost, registrable, suffixVersion } from "./domains.mjs";
import { manifests, readPart } from "./search-import.mjs";
import { ageInDays, byText, digest, InvalidData, isMoment, readJson } from "./util.mjs";

const scopeOf = ({ domain, host, source }) => {
  if (source) return address(source) && { source: address(source) };
  const clean = cleanHost(domain ?? host);
  return clean && (domain ? { domain: clean } : { host: clean });
};
export const RATINGS = ["good", "ok", "bad", "unrated"];
export const PLACEMENTS = ["editorial", "comment", "paid", "boilerplate", "mixed", "unknown"];
const EDITORIAL = ["editorial", "mixed"];

const ownedHost = (config, host) => config.owned.some((o) => !o.path && !o.segment && (host === o.host || host.endsWith("." + o.host)));

const address = (text) => {
  const full = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : "https://" + text;
  try { return new URL(full).href; } catch { return null; }
};

function rowsOf(m, config) {
  const name = m.files?.sites ?? m.files?.links;
  if (!name) throw new InvalidData(`${basename(m.path)} needs files.sites or files.links`);
  const rows = readPart(m, name);
  const host = column(rows, ["Site", "Linking site", "Top linking sites", "Domain", "Host", "Source URL"], name);
  const source = column(rows, ["Source URL", "Linking page"], name, true), target = column(rows, ["Target URL", "Target page"], name, true);
  const pages = column(rows, ["Linking pages"], name, true), targets = column(rows, ["Target pages"], name, true), placement = column(rows, ["Placement"], name, true);
  return rows.map((row, i) => {
    const where = `${name} line ${i + 2}`;
    const clean = cleanHost(row[host]);
    const from = source && row[source].trim() ? address(row[source].trim()) : null;
    if (source && row[source].trim() && !from) throw new InvalidData(`${where} has a source that is not a web address`);
    const kind = placement ? row[placement].trim().toLowerCase() || "unknown" : "unknown";
    if (!PLACEMENTS.includes(kind)) throw new InvalidData(`${where} has the placement ${kind}. Use one of ${PLACEMENTS.join(", ")}`);
    return { original: row[host].trim(), host: clean, domain: clean ? registrable(clean) ?? clean : null, owned: !!clean && (ownedHost(config, clean) || (from !== null && ownsUrl(config, from))), source: from, target: target && row[target].trim() ? row[target].trim() : null, linkingPages: pages ? count(row[pages], where) : null, targetPages: targets ? count(row[targets], where) : null, placement: kind };
  });
}

export function groupDomains(rows) {
  const out = new Map();
  for (const row of rows.filter((r) => r.host && !r.owned)) {
    const at = out.get(row.domain) ?? { domain: row.domain, hosts: [], sources: [], targets: [], placements: [], linkingPages: null, targetPages: null };
    for (const [key, value] of [["hosts", row.host], ["sources", row.source], ["targets", row.target], ["placements", row.placement === "unknown" ? null : row.placement]]) if (value && !at[key].includes(value)) at[key].push(value);
    for (const key of ["linkingPages", "targetPages"]) if (row[key] !== null) at[key] = Math.max(at[key] ?? 0, row[key]);
    out.set(row.domain, at);
  }
  return [...out.values()].map((d) => {
    for (const key of ["hosts", "sources", "targets", "placements"]) d[key].sort(byText);
    return { ...d, targetCount: d.targets.length || d.targetPages, fingerprint: digest([d.domain, d.hosts, d.sources, d.targets, d.placements], 16) };
  }).sort((a, b) => byText(a.domain, b.domain));
}

export function ratingProblems(r, now = null) {
  const out = [];
  const scopes = ["domain", "host", "source"].filter((k) => typeof r.scope?.[k] === "string");
  if (scopes.length !== 1) out.push("scope must name one domain, host or source URL prefix");
  else if (scopeOf(r.scope) === null) out.push("scope is not a host or a web address");
  if (!RATINGS.includes(r.rating)) out.push(`rating must be one of ${RATINGS.join(", ")}`);
  if (!PLACEMENTS.includes(r.placement)) out.push(`placement must be one of ${PLACEMENTS.join(", ")}`);
  if (!isMoment(r.date)) out.push("date is missing");
  else if (now && ageInDays(r.date, now) < 0) out.push("date is in the future");
  for (const key of ["reviewer", "reason"]) if (typeof r[key] !== "string" || !r[key].trim()) out.push(`${key} is missing`);
  if (["good", "ok", "bad"].includes(r.rating) && !/^https?:\/\//.test(r.evidenceUrl ?? "")) out.push(`a ${r.rating} rating needs an evidenceUrl`);
  if (r.rating === "good" && !EDITORIAL.includes(r.placement)) out.push("good needs evidence of an editorial link, so placement must be editorial or mixed");
  if (r.owner && !/^https?:\/\//.test(r.ownerEvidence ?? "")) out.push("owner needs an ownerEvidence URL");
  return out;
}

export function readRatings(path, now) {
  if (!existsSync(path)) return [];
  const file = readJson(path);
  if (file.version !== 1 || !Array.isArray(file.ratings)) throw new InvalidData(`${path} must be { version: 1, ratings: [] }`);
  const problems = file.ratings.flatMap((r, i) => ratingProblems(r, now).map((p) => `rating ${i + 1} (${Object.values(r.scope ?? {})[0] ?? "no scope"}): ${p}`));
  if (problems.length) throw new InvalidData(`${path}:\n  ${problems.join("\n  ")}`);
  return file.ratings.map((r) => ({ ...r, scope: scopeOf(r.scope) }));
}

export function collectLinks({ config, base, now }) {
  const basis = { source: "links", site: config.site, provider: "none", scope: "sample", collectedAt: now };
  try {
    const all = manifests(join(base, config.links.imports), "links");
    if (!all.length) return missing(basis, "unavailable", [reason("no-export", `${config.links.imports} holds no link export`, "In Search Console open Links, Top linking sites, export it, and describe it as in SCORECARD.md.")]);
    for (const m of all) {
      if (m.version !== 1) throw new InvalidData(`${basename(m.path)}: version must be 1`);
      if (typeof m.provider !== "string" || !m.provider) throw new InvalidData(`${basename(m.path)}: provider is missing`);
      if (m.property !== config.property) throw new InvalidData(`${basename(m.path)}: property is ${m.property}, the config has ${config.property}`);
      if (!isMoment(m.observedAt) || ageInDays(m.observedAt, now) < 0) throw new InvalidData(`${basename(m.path)}: observedAt must be the export time, and not in the future`);
    }
    const dated = all.map((m) => `${m.provider} on ${m.observedAt}`), twice = dated.find((d, i) => dated.indexOf(d) !== i);
    if (twice) throw new InvalidData(`two import files describe ${twice}. Keep one, or merge their rows`);
    const newest = new Map();
    for (const m of all) if (!newest.has(m.provider) || newest.get(m.provider).observedAt < m.observedAt) newest.set(m.provider, m);
    const providers = [...newest.values()].sort((a, b) => byText(a.provider, b.provider)).map((m) => {
      const rows = rowsOf(m, config);
      return { provider: m.provider, observedAt: m.observedAt, records: rows.length, domains: groupDomains(rows), owned: [...new Set(rows.filter((r) => r.owned).map((r) => r.host))].sort(byText), unresolved: rows.filter((r) => !r.host).map((r) => r.original) };
    });
    const oldest = providers.map((p) => p.observedAt).sort()[0];
    return envelope({ ...basis, provider: providers.map((p) => p.provider).join("+"), observedAt: oldest, method: `import, public suffix list ${suffixVersion()}`, rows: { providers, ratings: readRatings(join(base, config.links.ratings), now) } });
  } catch (error) {
    if (!(error instanceof InvalidData)) throw error;
    return missing(basis, "invalid", [reason("invalid-import", error.message, "Correct the file and run again.")]);
  }
}
