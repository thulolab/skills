import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { domainToASCII } from "node:url";
import { isIP } from "node:net";
import { InvalidData, readJson } from "./util.mjs";

const FOLDER = resolve(import.meta.dirname, "../../assets/public-suffix");
let loaded = null;

function rules() {
  if (loaded) return loaded;
  const source = readJson(join(FOLDER, "source.json"));
  const parts = readdirSync(FOLDER).filter((name) => /^suffixes-\d+\.txt$/.test(name)).sort();
  if (parts.length !== source.parts) throw new InvalidData(`the public suffix data has ${parts.length} parts, ${source.parts} were pinned`);
  const all = new Set();
  for (const part of parts) for (const line of readFileSync(join(FOLDER, part), "utf8").split("\n").filter(Boolean)) {
    const [top, ...list] = line.split(" ");
    for (const rule of list) all.add(rule === "@" ? top : `${rule}.${top}`);
  }
  loaded = { all, version: source.version };
  return loaded;
}
export const suffixVersion = () => rules().version;

export function cleanHost(text) {
  const raw = String(text ?? "").trim();
  let host = raw;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) { try { host = new URL(raw).hostname; } catch { return null; } }
  host = domainToASCII(host.replace(/\/.*$/, "").replace(/\.+$/, "").toLowerCase());
  if (!host || isIP(host.replace(/^\[|\]$/g, "")) || !host.includes(".") || host.split(".").some((l) => !l || l.length > 63)) return null;
  return host;
}

export function registrable(host) {
  const { all } = rules();
  const labels = host.split(".");
  let size = 1;
  for (let i = 0; i < labels.length; i++) {
    const tail = labels.slice(i).join(".");
    if (all.has("!" + tail)) { size = labels.length - i - 1; break; }
    if (all.has(tail) || (i + 1 < labels.length && all.has("*." + labels.slice(i + 1).join(".")))) { size = labels.length - i; break; }
  }
  return labels.length > size ? labels.slice(-size - 1).join(".") : null;
}
