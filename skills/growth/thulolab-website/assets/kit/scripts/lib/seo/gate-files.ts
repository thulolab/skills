import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { websiteRoot } from "../data-files.ts";

export const web = websiteRoot();
export const SEO = (f: string) => resolve(web, "seo", f);

export type Baseline = Record<string, Record<string, "*" | string[]>>;
export const readJson = <T,>(f: string, fallback: T): T => (existsSync(SEO(f)) ? JSON.parse(readFileSync(SEO(f), "utf8")) : fallback);

export function serialize(b: Baseline): string {
  const lines = ["{"];
  const rules = Object.keys(b).sort();
  rules.forEach((r, i) => {
    lines.push(` ${JSON.stringify(r)}: {`);
    const kinds = Object.keys(b[r]).sort();
    kinds.forEach((k, j) => lines.push(`  ${JSON.stringify(k)}: ${JSON.stringify(b[r][k])}${j < kinds.length - 1 ? "," : ""}`));
    lines.push(` }${i < rules.length - 1 ? "," : ""}`);
  });
  lines.push("}");
  return lines.join("\n") + "\n";
}

export const entries = (b: Baseline): Set<string> => {
  const out = new Set<string>();
  for (const [r, kinds] of Object.entries(b)) for (const [k, v] of Object.entries(kinds)) for (const w of v === "*" ? ["*"] : Array.isArray(v) ? v : []) out.add(`${r}\t${k}\t${w}`);
  return out;
};

export const isLegacyBaseline = (b: Record<string, any>): boolean => Object.values(b).some((kinds) => Object.values(kinds ?? {}).some((v) => typeof v === "number"));

export function git(...args: string[]): string {
  return execFileSync("git", args, { cwd: web, maxBuffer: 1 << 28 }).toString("utf8");
}
