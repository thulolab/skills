import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { HOST } from "../../site/lib/site-config.ts";
import { type Debt, type Run, type Versions } from "./baseline.ts";
import { kindOf } from "./seo/kind.ts";
import { seoScript } from "./seo-skill.mjs";

export type Written = { path: string; file: string; text: string; action: "adopt" | "prune"; by: string | null; on: string; versions: Versions; run: Run; before: Debt };

export const dayNow = (): string => [new Date().toISOString().slice(0, 10), new Date().toLocaleDateString("sv-SE")].sort()[0];

const textOf = (path: string): string | null => (existsSync(path) ? readFileSync(path, "utf8") : null);

function save(path: string, text: string): void {
  const next = `${path}.next-${process.pid}`;
  writeFileSync(next, text);
  renameSync(next, path);
}

export function certifyChange({ path, file, text, action, by, on, versions, run, before }: Written): string | null {
  const folder = join(dirname(path), "baselines", basename(file, ".json")), record = join(folder, "before.json"), change = join(folder, "baseline-change.json");
  const kinds = before.open.length ? Object.fromEntries(Object.values(run.found).flatMap((pages) => Object.values(pages).flat()).map((fault) => [fault, kindOf(fault)])) : {};
  const held = [path, record, change, join(folder, "certificate.json")].map((name) => [name, textOf(name)] as const);
  const back = (why: string): string => {
    for (const [name, was] of held) if (was === null) rmSync(name, { force: true }); else save(name, was);
    return `${file} has no certificate for this change. ${why}`;
  };
  try {
    const certify = seoScript("certify.mjs");
    mkdirSync(folder, { recursive: true });
    save(record, held[0][1] ?? "{}\n");
    save(change, JSON.stringify({ file, action, by, on, versions, kinds, run }) + "\n");
    save(path, text);
    const answer = spawnSync(process.execPath, [certify, "issue", "--kind", "baseline", "--bundle", folder, "--site", HOST, "--run", `${on}-${action}`, "--as-of", on], { encoding: "utf8" });
    return answer.status === 0 ? null : back((answer.error?.message ?? answer.stderr).trim());
  } catch (error) {
    return back((error as Error).message);
  }
}
