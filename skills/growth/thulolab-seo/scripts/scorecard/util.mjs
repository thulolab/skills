import { createHash } from "node:crypto";
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export class UsageError extends Error {}
export class InvalidData extends Error {}
export class Unavailable extends Error {
  constructor(code, message, recovery) {
    super(message);
    this.code = code;
    this.recovery = recovery;
  }
}

export const stable = (value) => {
  if (Array.isArray(value)) return "[" + value.map((v) => stable(v === undefined ? null : v)).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).filter((k) => value[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + stable(value[k])).join(",") + "}";
  return JSON.stringify(value) ?? "null";
};
export const digest = (value, length = 64) => createHash("sha256").update(typeof value === "string" ? value : stable(value)).digest("hex").slice(0, length);

export function writeWhole(path, data, mode = 0o600) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const partial = `${path}.partial-${process.pid}`;
  const file = openSync(partial, "w", mode);
  try { writeFileSync(file, data); fsyncSync(file); } finally { closeSync(file); }
  renameSync(partial, path);
  if (process.platform === "win32") return;
  const folder = openSync(dirname(path), "r");
  try { fsyncSync(folder); } finally { closeSync(folder); }
}
export const writeJson = (path, value, mode) => writeWhole(path, JSON.stringify(value, null, 2) + "\n", mode);
export function readJson(path, what = path) {
  let text;
  try { text = readFileSync(path, "utf8"); } catch (error) { throw new InvalidData(`${what} cannot be read: ${error.code ?? error.message}`); }
  try { return JSON.parse(text); } catch (error) { throw new InvalidData(`${what} is not valid JSON: ${error.message}`); }
}
export const readJsonOr = (path, fallback) => (existsSync(path) ? readJson(path) : fallback);

const DAY = 86400000;
export const isDate = (text) => typeof text === "string" && /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text + "T00:00:00Z")) && new Date(text + "T00:00:00Z").toISOString().startsWith(text);
export const isMoment = (text) => typeof text === "string" && (isDate(text) || (/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(text) && !Number.isNaN(Date.parse(text))));
export const addDays = (date, n) => new Date(Date.parse(date + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((Date.parse(to.slice(0, 10) + "T00:00:00Z") - Date.parse(from.slice(0, 10) + "T00:00:00Z")) / DAY);
export const ageInDays = (from, now) => (Date.parse(now) - Date.parse(isDate(from) ? from + "T00:00:00Z" : from)) / DAY;
export const pacificDate = (now) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));
export const datesIn = ({ start, end }) => Array.from({ length: daysBetween(start, end) + 1 }, (_, i) => addDays(start, i));

export const round = (n, places = 2) => { const at = 10 ** places; const r = Math.round((Math.abs(n) + Number.EPSILON) * at) / at; return r === 0 ? 0 : Math.sign(n) * r; };
export const number = (n) => round(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const signed = (n) => (round(n) > 0 ? "+" : "") + number(n);
export const plural = (n, one, many = one + "s") => `${number(n)} ${n === 1 ? one : many}`;
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const SECRETS = [
  [/\b(bearer|basic|Bearer|Basic|BEARER|BASIC)\s+(?=[\w+/=.~-]*(?:\d|[a-z][A-Z]|=)|[\w+/=.~-]{20})[\w+/=.~-]{12,}/g, "$1 [redacted]"],
  [/\beyJ[\w-]{10,}\.[\w-]{5,}(?:\.[\w-]*)?/g, "[redacted token]"],
  [/\bya29\.[\w.-]{10,}/g, "[redacted token]"],
  [/\b(?:sk|pk|rk)-(?=[\w-]*\d)(?=[\w-]*[A-Z])[\w-]{16,}/g, "[redacted key]"],
  [/\bAIza[\w-]{30,}/g, "[redacted key]"],
  [/\bgh[pousr]_\w{20,}/g, "[redacted key]"],
  [/\b1\/\/[\w-]{20,}/g, "[redacted token]"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, "[redacted key]"],
  [/\b((?:access|refresh|id|session|auth|api)[_-]?(?:token|key|secret)|client_secret|session_id)("?\s*[:=]\s*"?)[^\s"&,}]{6,}/gi, "$1$2[redacted]"],
  [/\b(password|cookie)("?\s*[:=]\s*"?)[^\s"&,}]{6,}/gi, "$1$2[redacted]"],
  [/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, "[redacted email]"],
];
export const redactText = (text) => SECRETS.reduce((out, [pattern, to]) => out.replace(pattern, to), text);
export const holdsSecret = (text) => SECRETS.slice(0, -2).some(([pattern]) => new RegExp(pattern.source, pattern.flags.replace("g", "")).test(text));
export function redact(value) {
  if (typeof value === "string") return redactText(value);
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [redactText(k), redact(v)]));
  return value;
}
