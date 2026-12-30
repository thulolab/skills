import { createHash } from "node:crypto";
import { SITE } from "./context.ts";

export type Policy = Map<string, string[]>;
export const FALLBACK: Record<string, string[]> = {
  script: ["script-src-elem", "script-src", "default-src"], handler: ["script-src-attr", "script-src", "default-src"],
  style: ["style-src-elem", "style-src", "default-src"], attribute: ["style-src-attr", "style-src", "default-src"],
  img: ["img-src", "default-src"], media: ["media-src", "default-src"], frame: ["frame-src", "child-src", "default-src"], font: ["font-src", "default-src"],
};

export function policyOf(headers: string): Policy {
  const line = /Content-Security-Policy:\s*(.*)/i.exec(headers)?.[1] ?? "";
  return new Map(line.split(";").map((part) => part.trim().split(/\s+/)).filter(([name]) => name).map(([name, ...sources]) => [name.toLowerCase(), sources]));
}

export const sourcesFor = (policy: Policy, kind: string): string[] | null => {
  const name = FALLBACK[kind].find((n) => policy.has(n));
  return name ? policy.get(name)! : null;
};

export function allowsUrl(sources: string[] | null, address: string): boolean {
  if (!sources) return true;
  const url = new URL(address, SITE + "/");
  return sources.some((raw) => {
    const source = raw.toLowerCase();
    if (source === "'self'") return url.origin === SITE;
    if (source === "*") return /^https?:$/.test(url.protocol);
    if (/^[a-z][a-z0-9+.-]*:$/.test(source)) return url.protocol === source;
    const host = /^(?:(https?):\/\/)?([^/:]+)/.exec(source);
    if (!host || source.startsWith("'")) return false;
    if (host[1] && url.protocol !== host[1] + ":" && url.protocol !== "https:") return false;
    return host[2].startsWith("*.") ? url.hostname.endsWith(host[2].slice(1)) : url.hostname === host[2];
  });
}

export function allowsInline(sources: string[] | null, text: string | null, nonce: boolean): boolean {
  if (!sources) return true;
  const pinned = sources.filter((s) => /^'(sha(256|384|512)|nonce)-/i.test(s));
  if (!pinned.length && sources.includes("'unsafe-inline'")) return true;
  if (text === null) return false;
  if (nonce && pinned.some((s) => /^'nonce-/i.test(s))) return true;
  return pinned.some((s) => { const m = /^'(sha\d+)-(.+)'$/i.exec(s); return !!m && createHash(m[1].toLowerCase()).update(text).digest("base64") === m[2]; });
}
