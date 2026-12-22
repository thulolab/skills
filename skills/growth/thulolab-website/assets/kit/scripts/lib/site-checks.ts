import { closeSync, openSync, readSync, statSync } from "node:fs";
import { resolve as resolvePath } from "node:path";
import { websiteRoot } from "./data-files.ts";
import { CONFIG, ORIGIN, siteEnv, WORKER_PATHS } from "../../site/lib/site-config.ts";

export const SITE = ORIGIN;

export const TITLE_MAX = 60;

export const DESCRIPTION_MAX = 155;

export function builtRoot(): string {
  return resolvePath(siteEnv("BUILT") ?? resolvePath(websiteRoot(), CONFIG.paths.built));
}

export function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

export function resolveSite(path: string, root: string): boolean {
  path = path.split("#")[0].split("?")[0];
  if (!path || WORKER_PATHS.test(path)) return true;
  const target = root + "/" + path.replace(/^\/+/, "");
  if (path.endsWith("/")) return isFile(target.replace(/\/+$/, "") + "/index.html");
  return isFile(target) || isFile(target + ".html");
}

export function sitePath(link: string): string | null {
  if (link.startsWith(SITE)) return link.slice(SITE.length) || "/";
  if (link.startsWith("/") && !link.startsWith("//")) return link;
  return null;
}

export function webpSize(path: string): [number, number] {
  const fd = openSync(path, "r");
  const head = Buffer.alloc(32);
  let n: number;
  try {
    n = readSync(fd, head, 0, 32, 0);
  } finally {
    closeSync(fd);
  }
  const h = head.subarray(0, n);
  if (h.toString("latin1", 0, 4) !== "RIFF" || h.toString("latin1", 8, 12) !== "WEBP") throw new Error(path + ": invalid WebP header");
  const kind = h.toString("latin1", 12, 16);
  if (kind === "VP8X" && h.length === 32) return [1 + h.readUIntLE(24, 3), 1 + h.readUIntLE(27, 3)];
  if (kind === "VP8L" && h.length >= 25 && h[20] === 0x2f) {
    const size = h.readUInt32LE(21);
    return [(size & 0x3fff) + 1, ((size >> 14) & 0x3fff) + 1];
  }
  if (kind === "VP8 " && h.length >= 30 && h.toString("hex", 23, 26) === "9d012a") {
    return [h.readUInt16LE(26) & 0x3fff, h.readUInt16LE(28) & 0x3fff];
  }
  throw new Error(path + ": unreadable WebP dimensions");
}
