import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");

export function websiteRoot(): string {
  return ROOT;
}

export function readText(path: string): string {
  const text = readFileSync(path, "utf8");
  return text.includes("\r") ? text.replace(/\r\n?/g, "\n") : text;
}
