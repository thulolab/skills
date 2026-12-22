import { closeSync, openSync, readSync, statSync } from "node:fs";
import { webpSize } from "../site-checks.ts";

export type ImageInfo = { w: number; h: number; bytes: number };
const cache = new Map<string, ImageInfo | null>();

function read(path: string, n: number): Buffer {
  const fd = openSync(path, "r");
  try {
    const b = Buffer.alloc(n);
    return b.subarray(0, readSync(fd, b, 0, n, 0));
  } finally {
    closeSync(fd);
  }
}

function jpegSize(path: string): [number, number] {
  const fd = openSync(path, "r");
  try {
    const head = Buffer.alloc(65536);
    const n = readSync(fd, head, 0, head.length, 0);
    let i = 2;
    while (i + 9 < n) {
      if (head[i] !== 0xff) { i++; continue; }
      const marker = head[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [head.readUInt16BE(i + 7), head.readUInt16BE(i + 5)];
      i += 2 + head.readUInt16BE(i + 2);
    }
  } finally {
    closeSync(fd);
  }
  throw new Error("no JPEG frame header");
}

export function imageInfo(path: string): ImageInfo | null {
  if (cache.has(path)) return cache.get(path)!;
  let info: ImageInfo | null = null;
  try {
    const bytes = statSync(path).size;
    const ext = path.toLowerCase().split(".").pop();
    if (ext === "png") { const h = read(path, 24); info = { w: h.readUInt32BE(16), h: h.readUInt32BE(20), bytes }; }
    else if (ext === "jpg" || ext === "jpeg") { const [w, h] = jpegSize(path); info = { w, h, bytes }; }
    else if (ext === "webp") { const [w, h] = webpSize(path); info = { w, h, bytes }; }
  } catch { info = null; }
  cache.set(path, info);
  return info;
}

export function diskPath(root: string, sitePath: string): string {
  return root + "/" + decodeURIComponent(sitePath.split("#")[0].split("?")[0]).replace(/^\/+/, "");
}
