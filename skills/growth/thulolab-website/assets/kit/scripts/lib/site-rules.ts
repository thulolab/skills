import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { pyRepr, pySplitlines, pyStrip, pyWords } from "../../site/lib/py-text.ts";
import { hiddenFromSearch } from "./html-reader.ts";
import { BUILT_PREFIX, CONFIG, ORIGIN, ORIGIN_PATTERN, WORKER_PATHS } from "../../site/lib/site-config.ts";

const TRACKING = /[?&](utm_|fbclid|gclid|ref=)/i;
const idCache = new Map<string, Set<string>>();

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile()) out.push(p);
  }
  return out;
}

function resolveFile(root: string, href: string): string | null {
  let raw = href.split("#")[0].split("?")[0];
  if (!raw) return null;
  if (raw.startsWith("/api/") || raw === "/api" || WORKER_PATHS.test(raw)) return "API";
  try { raw = decodeURIComponent(raw); } catch { /* keep the encoded form */ }
  const clean = raw.replace(/^\/+/, "");
  const direct = join(root, clean);
  if (clean && existsSync(direct) && statSync(direct).isFile()) return direct;
  const index = join(root, clean, "index.html");
  if (existsSync(index)) return index;
  if (clean && existsSync(direct + ".html")) return direct + ".html";
  return null;
}

export function resolveTarget(root: string, href: string): boolean {
  return resolveFile(root, href) !== null;
}

function idsOf(root: string, file: string): Set<string> {
  if (file === "API") return new Set();
  const key = root + "\0" + file;
  let ids = idCache.get(key);
  if (!ids) {
    ids = new Set<string>();
    const html = file.endsWith(".html") ? readFileSync(file, "utf8") : "";
    for (const m of html.matchAll(/\b(?:id|name)="([^"]+)"/g)) ids.add(m[1]);
    idCache.set(key, ids);
  }
  return ids;
}

export function idErrors(url: string, raw: string): string[] {
  const out: string[] = [];
  const counts = new Map<string, number>();
  for (const m of raw.matchAll(/\bid="([^"]+)"/g)) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  for (const [id, n] of counts) if (n > 1) out.push(url + ': id="' + id + '" is used ' + n + " times.");
  return out;
}

export function linkErrors(url: string, raw: string, root: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const ownIds = idsOf(root, resolveFile(root, url) ?? "");
  for (const m of raw.matchAll(/\b(href|src)="(\/[^"]*)"/gi)) {
    const attr = m[1].toLowerCase();
    const href = m[2];
    if (seen.has(attr + "|" + href)) continue;
    seen.add(attr + "|" + href);
    if (TRACKING.test(href)) out.push(url + ": " + attr + " " + href + " carries a tracking parameter.");
    const file = resolveFile(root, href);
    if (file === null) { out.push(url + ": broken link " + href); continue; }
    const hashAt = href.indexOf("#");
    if (hashAt >= 0 && file !== "API" && file.endsWith(".html")) {
      let id = href.slice(hashAt + 1);
      try { id = decodeURIComponent(id); } catch { /* keep */ }
      if (id && !idsOf(root, file).has(id)) out.push(url + ": link " + href + " points at no element with that id.");
    }
    if (attr === "href") {
      const clean = href.split("#")[0].split("?")[0];
      if (clean.startsWith("/") && !clean.endsWith("/") && !/\.[a-z0-9]+$/i.test(clean)) {
        const direct = join(root, clean.replace(/^\/+/, ""));
        if (!existsSync(direct) && existsSync(join(direct, "index.html"))) {
          out.push(url + ": internal link " + href + " points to " + clean + ", the page lives at " + clean + "/ (a redirect).");
        }
      }
    }
  }
  for (const m of raw.matchAll(/\bhref="#([^"]+)"/g)) {
    let id = m[1];
    try { id = decodeURIComponent(id); } catch { /* keep */ }
    if (id && !ownIds.has(id)) out.push(url + ": jump link #" + m[1] + " has no element with that id.");
  }
  return out;
}

function webpWidth(path: string): number | null {
  try {
    const h = readFileSync(path).subarray(0, 32);
    if (h.toString("latin1", 0, 4) !== "RIFF" || h.toString("latin1", 8, 12) !== "WEBP") return null;
    const kind = h.toString("latin1", 12, 16);
    if (kind === "VP8X" && h.length >= 32) return 1 + h.readUIntLE(24, 3);
    if (kind === "VP8L" && h.length >= 25 && h[20] === 0x2f) return (h.readUInt32LE(21) & 0x3fff) + 1;
    if (kind === "VP8 " && h.length >= 30 && h.toString("hex", 23, 26) === "9d012a") return h.readUInt16LE(26) & 0x3fff;
  } catch { /* unreadable */ }
  return null;
}

export function srcsetErrors(url: string, raw: string, root: string): string[] {
  const out: string[] = [];
  for (const m of raw.matchAll(/\b(?:srcset|imagesrcset)="([^"]+)"/gi)) {
    for (const item of m[1].split(",")) {
      const fields = pyWords(item);
      if (!fields.length || fields.length > 2) { out.push(url + ": malformed srcset candidate " + pyRepr(item)); continue; }
      const href = fields[0];
      const descriptor = fields.length === 2 ? fields[1] : "1x";
      if (!/^(?:[1-9][0-9]*w|(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)x)$/.test(descriptor)) {
        out.push(url + ": invalid srcset descriptor " + pyRepr(descriptor) + " for " + href);
        continue;
      }
      if (!href.startsWith("/") || href.startsWith("//")) continue;
      const file = resolveFile(root, href);
      if (!file || file === "API") { out.push(url + ": broken srcset " + href); continue; }
      if (descriptor.endsWith("w") && file.toLowerCase().endsWith(".webp")) {
        const width = webpWidth(file);
        if (width !== Number(descriptor.slice(0, -1))) out.push(url + ": srcset " + href + " declares " + descriptor + ", file width is " + (width ?? "None"));
      }
    }
  }
  return out;
}

export function headErrors(url: string, raw: string): string[] {
  const out: string[] = [];
  if (!/<html[^>]*\slang="[a-z]{2}/i.test(raw)) out.push(url + ": <html> has no lang attribute.");
  if (!/<meta\b[^>]*\bcharset="utf-8"/i.test(raw)) out.push(url + ": no UTF-8 charset meta tag.");
  if (!/<meta\b[^>]*\bname="viewport"/i.test(raw)) out.push(url + ": no viewport meta tag.");
  const robots = /<meta\b[^>]*\bname=["']?robots\b[^>]*\bcontent=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(raw)?.slice(1).find(Boolean) ?? "";
  const hidden = hiddenFromSearch(raw);
  if (!hidden) for (const [pattern, label] of [
    [/<link\b[^>]*\brel="manifest"/i, "web app manifest link"],
    [/<link\b[^>]*\brel="icon"/i, "favicon link"],
    [/<link\b[^>]*\brel="apple-touch-icon"/i, "apple-touch-icon link"],
    [/<meta\b[^>]*\bname="theme-color"/i, "theme-color meta"],
    [/<meta\b[^>]*\bname="color-scheme"/i, "color-scheme meta"],
    [/<meta\b[^>]*\bname="referrer"/i, "referrer meta"],
    [/<meta\b[^>]*\bname="format-detection"/i, "format-detection meta"],
  ] as [RegExp, string][]) if (!pattern.test(raw)) out.push(url + ": missing " + label + ".");
  if (!robots) out.push(url + ": missing robots meta tag.");
  else if (hidden) {
    if (/nofollow/.test(robots)) out.push(url + ": noindex page also sets nofollow.");
  } else {
    if (!/\bindex\b/.test(robots) || /\bnofollow\b|\bnone\b/.test(robots)) out.push(url + ": indexable page robots meta is " + JSON.stringify(robots) + ".");
    for (const directive of ["max-image-preview:large", "max-snippet:-1", "max-video-preview:-1"]) if (!robots.includes(directive)) out.push(url + ": robots meta lacks " + directive + ".");
  }
  return out;
}

function headerBlocks(text: string): { pattern: string; lines: string[] }[] {
  const blocks: { pattern: string; lines: string[] }[] = [];
  let current: { pattern: string; lines: string[] } | null = null;
  for (const line of pySplitlines(text)) {
    if (!line.trim()) { current = null; continue; }
    if (!/^\s/.test(line[0])) { current = { pattern: pyStrip(line), lines: [] }; blocks.push(current); }
    else if (current) current.lines.push(pyStrip(line));
  }
  return blocks;
}

function fnmatchCase(name: string, pattern: string): boolean {
  let re = "";
  for (let i = 0; i < pattern.length;) {
    const c = pattern[i++];
    if (c === "*") re += ".*";
    else if (c === "?") re += ".";
    else re += c.replace(/[.*+?^$(){}|\\\/\-]/g, "\\$&");
  }
  return new RegExp("^" + re + "$", "s").test(name);
}

export function headerErrors(root: string): string[] {
  const out: string[] = [];
  const file = [join(root, "_headers"), join(dirname(root), "_headers")].find((f) => existsSync(f));
  if (!file) return ["_headers is missing from the build."];
  const text = readFileSync(file, "utf8");
  const blocks = headerBlocks(text);
  const all = blocks.find((b) => b.pattern === "/*");
  if (!all) return ["_headers has no /* block for site-wide headers."];
  const get = (name: string) => all.lines.filter((l) => l.toLowerCase().startsWith(name.toLowerCase() + ":")).map((l) => l.slice(l.indexOf(":") + 1).trim());
  for (const name of ["X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "Strict-Transport-Security", "Content-Security-Policy", "X-Frame-Options"]) {
    const values = get(name);
    if (!values.length) out.push("_headers /* has no " + name + ".");
    if (values.length > 1) out.push("_headers /* sets " + name + " " + values.length + " times.");
  }
  if (get("X-Content-Type-Options")[0] && get("X-Content-Type-Options")[0] !== "nosniff") out.push("_headers X-Content-Type-Options must be nosniff.");
  const hsts = /max-age=(\d+)/.exec(get("Strict-Transport-Security")[0] ?? "");
  if (hsts && Number(hsts[1]) < 31536000) out.push("_headers HSTS max-age is " + hsts[1] + ", the floor is 31536000.");
  const csp = get("Content-Security-Policy")[0] ?? "";
  for (const directive of ["default-src", "frame-ancestors", "base-uri"]) if (csp && !csp.includes(directive)) out.push("_headers Content-Security-Policy has no " + directive + ".");
  if (/'unsafe-inline'|'unsafe-eval'/.test(csp.replace(/style-src[^;]*/g, ""))) out.push("_headers Content-Security-Policy allows unsafe-inline or unsafe-eval scripts.");
  const astro = blocks.find((b) => b.pattern.includes("_astro"));
  if (!astro || !/immutable/.test(astro.lines.join(" "))) out.push("_headers has no immutable Cache-Control for /_astro/* (hashed assets).");
  for (const block of blocks) {
    const names = block.lines.map((l) => l.split(":")[0].toLowerCase());
    for (const name of new Set(names)) if (names.filter((n) => n === name).length > 1 && name !== "link") out.push("_headers " + block.pattern + " sets " + name + " more than once.");
    if (!block.lines.some((l) => /^x-robots-tag:.*noindex/i.test(l))) continue;
    for (const pdf of walk(root).filter((f) => f.endsWith(".pdf"))) {
      const url = "/" + relative(root, pdf).split("\\").join("/");
      if (fnmatchCase(BUILT_PREFIX + url, block.pattern)) out.push(url + ": an X-Robots-Tag noindex rule in _headers covers it; PDFs must be indexable");
    }
    for (const html of walk(root).filter((f) => f.endsWith(".html"))) {
      const url = "/" + relative(root, html).split("\\").join("/").replace(/index\.html$/, "");
      if (!fnmatchCase(BUILT_PREFIX + url, block.pattern) && !fnmatchCase(BUILT_PREFIX + url.replace(/\.html$/, ""), block.pattern)) continue;
      const raw = readFileSync(html, "utf8");
      if (!hiddenFromSearch(raw)) out.push(url + ": an X-Robots-Tag noindex rule in _headers covers an indexable page.");
    }
  }
  return out;
}

export function manifestErrors(root: string): string[] {
  const out: string[] = [];
  const file = join(root, "site.webmanifest");
  if (!existsSync(file)) return ["site.webmanifest is missing from the build."];
  let manifest: any;
  try { manifest = JSON.parse(readFileSync(file, "utf8")); } catch { return ["site.webmanifest is not valid JSON."]; }
  for (const key of ["name", "short_name", "start_url", "display", "icons"]) if (!manifest[key]) out.push("site.webmanifest lacks " + key + ".");
  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
  const sizes = icons.map((i: any) => i.sizes);
  if (!sizes.includes("192x192") || !sizes.includes("512x512")) out.push("site.webmanifest needs 192x192 and 512x512 icons.");
  for (const icon of icons) {
    const src = String(icon.src ?? "");
    if (!src.startsWith("/") || !existsSync(join(root, src.replace(/^\/+/, "")))) out.push("site.webmanifest icon " + src + " is missing from the build.");
  }
  const home = existsSync(join(root, "index.html")) ? readFileSync(join(root, "index.html"), "utf8") : "";
  const touch = /<link\b[^>]*\brel="apple-touch-icon"[^>]*\bhref="(\/[^"?]+)/i.exec(home)?.[1] ?? "/apple-touch-icon.png";
  for (const asset of ["/favicon.ico", touch]) if (!existsSync(join(root, asset.replace(/^\/+/, "")))) out.push(asset + " is missing from the build.");
  return out;
}

export function discoveryErrors(root: string): string[] {
  const out: string[] = [];
  const llmsFile = join(root, "llms.txt");
  if (!existsSync(llmsFile)) out.push("llms.txt is missing.");
  else {
    const text = readFileSync(llmsFile, "utf8");
    if (!/^# \S/.test(text)) out.push("llms.txt does not start with an H1 (# Name).");
    if (!/^> \S/m.test(text)) out.push("llms.txt has no summary blockquote.");
    for (const m of text.matchAll(new RegExp("\\]\\((" + ORIGIN_PATTERN + "[^)\\s]*)\\)", "g"))) {
      const href = m[1].slice(ORIGIN.length) || "/";
      if (!resolveTarget(root, href)) out.push("llms.txt links " + m[1] + ", which the build does not serve.");
    }
  }
  const key = CONFIG.indexNowKey;
  const keyFile = join(root, key + ".txt");
  if (!existsSync(keyFile)) out.push("/" + key + ".txt is missing from the build.");
  else if (readFileSync(keyFile, "utf8").trim() !== key) out.push("/" + key + ".txt content must equal its file name.");
  const notFound = join(root, "404.html");
  if (!existsSync(notFound)) out.push("404.html is missing.");
  else {
    const html = readFileSync(notFound, "utf8");
    if (!hiddenFromSearch(html)) out.push("404.html is indexable (no noindex).");
    if (!/<a\b[^>]*\bhref="\/"/i.test(html)) out.push("404.html has no link home.");
  }
  return out;
}
