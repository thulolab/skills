#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { certificateDay } from "../site/lib/release.ts";
import { HOST } from "../site/lib/site-config.ts";
import { websiteRoot } from "./lib/data-files.ts";
import { judge } from "./lib/public-pages.ts";
import { seoScript } from "./lib/seo-skill.mjs";
import { loadContext } from "./lib/seo/context.ts";
import { readPublic } from "./lib/seo/public-pages-read.ts";

const BUNDLE = "seo/public-pages";
const USAGE = "usage: node scripts/public-pages.ts [--certify | --check]";
const dir = resolve(websiteRoot(), BUNDLE);
const json = (value: unknown): string => JSON.stringify(value, null, 1) + "\n";

const fail = (lines: string[], code = 1): number => { for (const line of lines) console.error("FAIL: " + line); return code; };

function certify(...args: string[]): number {
  const answer = spawnSync(process.execPath, [seoScript("certify.mjs"), ...args, "--kind", "public-pages", "--bundle", dir, "--site", HOST], { encoding: "utf8" });
  process.stdout.write(answer.stdout ?? "");
  process.stderr.write(answer.stderr ?? "");
  return answer.status ?? 1;
}

function main(): number {
  const { values: o } = parseArgs({ options: { certify: { type: "boolean" }, check: { type: "boolean" } } });
  if (o.certify && o.check) { console.error(USAGE); return 2; }
  const c = loadContext();
  if (!c.docs.size) return fail(["no built pages. Run node scripts/build.mjs first."]);
  const { policy, release, counted } = readPublic(c), day = certificateDay(policy.day);
  const faults = judge(policy, release, counted).filter((fault) => o.certify || o.check || fault.rule !== "BuildNamed");
  if (faults.length) return fail([...faults.map(({ where, message }) => where + ": " + message), faults.length + " fault(s). No baseline excuses them."]);
  const open = release.pages.filter((page) => !page.hidden).length;
  console.log("public pages ok: " + open + " open, " + (release.pages.length - open) + " hidden, " + release.sitemap.length + " in the sitemap, " + policy.retired.length + " retired, output " + counted.slice(0, 12));
  const texts = { "policy.json": json({ ...policy, day }), "release.json": json(release) };
  if (o.check) {
    const other = Object.entries(texts).find(([name, text]) => !existsSync(join(dir, name)) || readFileSync(join(dir, name), "utf8") !== text);
    return other ? fail([BUNDLE + "/" + other[0] + " is not the record of this build. Run node scripts/public-pages.ts --certify."]) : certify("check");
  }
  if (!o.certify) return 0;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(texts)) writeFileSync(join(dir, name), text);
  return certify("issue", "--run", counted.slice(0, 12), "--as-of", day);
}

try { process.exitCode = main(); } catch (error) { process.exitCode = fail([(error as Error).message]); }
