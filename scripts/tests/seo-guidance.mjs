import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const LIVE_TOOLS = /^https?:\/\/(?:trends\.google\.com|status\.search\.google\.com|www\.google\.com\/search|[^/]*\.?example(?:\.(?:com|org))?)(?:[/?#]|$)/;
const DATED = /\b(?:read|dated|opened|checked|tested|observed)\b[^.|()]{0,20}?(\d{4}-\d{2}-\d{2}|\d{1,2} [A-Z][a-z]+ \d{4})/gi;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const NOT_A_SOURCE = /^https?:\/\/(?:[^/]*<|[^/]*\$|localhost)/;
const CLASSES = ["EVIDENCED", "UNKNOWN"];
const DECISIONS = ["adopt", "adapt", "covered", "reject"];

export const IDS = [...Array(29).keys()].map((n) => String(n + 1)).concat([...Array(12).keys()].map((n) => "c" + (n + 1)));

export function pagesOf(root, folders) {
  return folders.flatMap((folder) => readdirSync(join(root, folder)).filter((name) => name.endsWith(".md")).map((name) => ({ name: folder + "/" + name, text: readFileSync(join(root, folder, name), "utf8") })));
}

export function blocks(text) {
  const out = [];
  let line = 0, fenced = false, open = null;
  for (const raw of text.split("\n")) {
    line += 1;
    if (/^\s*```/.test(raw)) { fenced = !fenced; open = null; continue; }
    if (fenced || !raw.trim()) { open = null; continue; }
    if (open === null || /^\s*(?:[-*]|\d+\.|\||#)/.test(raw)) { open = { line, text: raw.trim() }; out.push(open); }
    else open.text += " " + raw.trim();
  }
  return out;
}

export function undated(page, today) {
  return blocks(page.text).flatMap(({ line, text }) => {
    const links = [...text.matchAll(/https?:\/\/[^\s)>`"|]+/g)].map((m) => m[0]).filter((url) => text.includes("](" + url) && !LIVE_TOOLS.test(url) && !NOT_A_SOURCE.test(url));
    const price = /(?:^|[^\\\w])\$\d/.test(text);
    if (!links.length && !price) return [];
    const dates = [...text.matchAll(DATED)].map((m) => iso(m[1]));
    const where = page.name + ":" + line;
    if (!dates.length) return [where + " states something from outside and gives no date: write \"read YYYY-MM-DD\" beside " + (links[0] ?? "the price")];
    return dates.filter((d) => !isDay(d) || d > today).map((d) => where + " gives " + d + ", which is no day that has been");
  });
}

export function returned(page, claims) {
  return blocks(page.text).flatMap(({ line, text }) => claims.filter((c) => c.refuse && new RegExp(c.refuse, "i").test(text)).map((c) => page.name + ":" + line + " brings back claim " + c.id + " (" + c.claim + "): " + c.scope));
}

export function registerFaults({ claims, sources }, root, today) {
  const faults = [], seen = new Map();
  for (const c of claims) {
    if (seen.has(c.id)) faults.push(c.id + " is listed twice");
    seen.set(c.id, c);
  }
  for (const id of IDS) if (!seen.has(id)) faults.push(id + " is missing");
  for (const c of claims) {
    if (!c.claim?.trim()) faults.push(c.id + " has no claim");
    if (c.same !== undefined) {
      if (!seen.get(c.same) || seen.get(c.same).same !== undefined) faults.push(c.id + " points at " + c.same + ", which settles nothing");
      continue;
    }
    if (!CLASSES.includes(c.class)) faults.push(c.id + " has class " + c.class);
    if (!DECISIONS.includes(c.decision)) faults.push(c.id + " has decision " + c.decision);
    if (!c.scope?.trim()) faults.push(c.id + " does not say how far it holds");
    if (c.class === "EVIDENCED" && !c.sources?.length) faults.push(c.id + " is EVIDENCED without a source");
    for (const s of c.sources ?? []) if (!sources[s]) faults.push(c.id + " names the source " + s + ", which is not listed");
    if (c.decision !== "reject" && !c.held?.length) faults.push(c.id + " is used and no page or check holds it");
    for (const h of c.held ?? []) if (!holds(root, h)) faults.push(c.id + " is held by " + h + ", which does not exist");
    if (c.decision === "reject" && !c.refuse) faults.push(c.id + " is rejected and nothing stops it from coming back");
    if (c.refuse && !new RegExp(c.refuse, "i").test(c.planted ?? "")) faults.push(c.id + " does not refuse its own planted sentence");
  }
  const used = new Set(claims.flatMap((c) => c.sources ?? []));
  for (const [id, s] of Object.entries(sources)) {
    if (!used.has(id)) faults.push("source " + id + " supports no claim");
    if (!/^https:\/\//.test(s.url ?? "")) faults.push("source " + id + " has no address");
    if (!isDay(s.read) || s.read > today) faults.push("source " + id + " has no day on which it was read");
  }
  return faults;
}

function holds(root, place) {
  const [path, anchor] = place.split("#");
  const file = join(root, path);
  if (!existsSync(file)) return false;
  if (!anchor) return true;
  return readFileSync(file, "utf8").split("\n").filter((l) => /^#+ /.test(l)).some((l) => l.replace(/^#+ /, "").toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/\s/g, "-") === anchor);
}

function iso(date) {
  const [day, month, year] = date.split(" ");
  return year ? year + "-" + String(MONTHS.indexOf(month) + 1).padStart(2, "0") + "-" + day.padStart(2, "0") : date;
}

function isDay(value) {
  const t = Date.parse(value + "T00:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") && !Number.isNaN(t) && new Date(t).toISOString().startsWith(value);
}
