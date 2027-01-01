import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { websiteRoot } from "../data-files.ts";

export const web = websiteRoot();
export const SEO = (f: string) => resolve(web, "seo", f);

export const readJson = <T,>(f: string, fallback: T): T => (existsSync(SEO(f)) ? JSON.parse(readFileSync(SEO(f), "utf8")) : fallback);

export function git(...args: string[]): string {
  return execFileSync("git", args, { cwd: web, maxBuffer: 1 << 28 }).toString("utf8");
}
