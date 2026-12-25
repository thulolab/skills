#!/usr/bin/env node

import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG, envName } from "../site/lib/site-config.ts";

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = resolve(WEB, "..");
const SITE_DIR = relative(REPO, WEB);

function git(args: string[]): Buffer {
  return execFileSync("git", args, { cwd: REPO, maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "pipe"] });
}

interface Ran { label: string; code: number; stdout: string; stderr: string }

function run(cwd: string, script: string, args: string[], env: NodeJS.ProcessEnv): Promise<Ran> {
  return new Promise((done) => {
    const out: Buffer[] = [], err: Buffer[] = [];
    const child = spawn(process.execPath, [resolve(cwd, "scripts", script), ...args], { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    const end = (code: number) => done({ label: [script, ...args].join(" "), code, stdout: Buffer.concat(out).toString("utf8"), stderr: Buffer.concat(err).toString("utf8") });
    child.stdout.on("data", (chunk) => out.push(chunk));
    child.stderr.on("data", (chunk) => err.push(chunk));
    child.on("error", (error) => { err.push(Buffer.from(error.message + "\n")); end(1); });
    child.on("close", (code) => end(code ?? 1));
  });
}

function report({ label, code, stdout, stderr }: Ran): boolean {
  process.stdout.write(stdout);
  process.stderr.write(stderr);
  if (code !== 0) console.error("Staged website check failed: " + label + ".");
  return code === 0;
}

async function main(): Promise<number> {
  const staged = git(["diff", "--cached", "--name-only", "-z", "--", SITE_DIR, ...CONFIG.staged.repoPaths]).toString("utf8").split("\0").filter(Boolean);
  if (!staged.length) return 0;
  if (!existsSync(resolve(WEB, "node_modules"))) {
    console.error("Staged website check failed: " + SITE_DIR + "/node_modules is missing. Run bun install in " + SITE_DIR + "/.");
    return 1;
  }
  const tmp = mkdtempSync(join(tmpdir(), CONFIG.name + "-staged-"));
  const site = join(tmp, SITE_DIR);
  try {
    mkdirSync(site, { recursive: true });
    const paths = git(["ls-files", "-z", "--", SITE_DIR, ...CONFIG.staged.repoPaths]).toString("utf8").split("\0").filter(Boolean);
    git(["checkout-index", "--prefix=" + tmp + "/", "--", ...paths]);
    symlinkSync(resolve(WEB, "node_modules"), join(site, "node_modules"), "dir");
    const text = (path: string) => (existsSync(join(site, path)) ? readFileSync(join(site, path), "utf8") : null);
    const written = ["tools/data/sitemap-lastmod.json", ...CONFIG.build.rewritten];
    const before = written.map(text);
    const env = { ...process.env, [envName("BUILT")]: join(site, CONFIG.paths.built), [envName("BUILD_NO_SAVE")]: "1" };
    if (!report(await run(site, "build.mjs", [], env))) return 1;
    const stale = written.filter((path, i) => text(path) !== before[i]);
    for (const path of stale) console.error("Staged website check failed: " + SITE_DIR + "/" + path + " is stale. Run bun run build in " + SITE_DIR + "/ and stage " + path + ".");
    if (stale.length) return 1;
    const checks: [string, string[]][] = [
      ["check-seo.ts", ["--coverage"]],
      ["check-seo.ts", ["--skip-manual"]],
      ["check-content.ts", []],
      ["check-schema.ts", []],
      ["check-site.ts", []],
      ...CONFIG.staged.checks,
    ];
    const ran = await Promise.all(checks.map(([script, args]) => run(site, script, args, env)));
    if (ran.map(report).includes(false)) return 1;
    console.log("Staged website check passed: " + staged.length + " staged file(s).");
    return 0;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

if (import.meta.main) process.exitCode = await main();
