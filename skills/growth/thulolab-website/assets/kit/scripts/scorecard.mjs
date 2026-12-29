#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const site = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const places = [resolve(site, ".."), site, homedir()].flatMap((root) => [".agents/skills", ".claude/skills"].map((folder) => join(root, folder, "thulolab-seo")));
const chosen = process.env.THULOLAB_SEO_DIR ? [resolve(process.env.THULOLAB_SEO_DIR)] : places;
const skill = chosen.find((path) => existsSync(join(path, "scripts/scorecard.mjs")));
if (!skill) {
  console.error("thulolab-seo with scripts/scorecard.mjs is not in " + chosen.join(", ") + ". Install or update the skill, or set THULOLAB_SEO_DIR to its folder.");
  process.exit(2);
}

const FROM_MAKE = { SITE: "--site", CONFIG: "--config", RUN: "--run", TASK: "--task", UNIT: "--unit", AUDIT: "--audit" };
const SWITCHES = { JSON: "--json", STRICT: "--strict", OFFLINE: "--offline" };
const given = (name) => process.env["SCORECARD_" + name] ?? "";
const fromMake = [
  ...Object.entries(FROM_MAKE).flatMap(([name, flag]) => (given(name) ? [`${flag}=${given(name)}`] : [])),
  ...Object.entries(SWITCHES).flatMap(([name, flag]) => (["", "0", "false"].includes(given(name)) ? [] : [flag])),
];
const args = process.argv.slice(2);
const sited = [...args, ...fromMake].some((arg) => arg === "--site" || arg.startsWith("--site="));
const run = spawnSync(process.execPath, [join(skill, "scripts/scorecard.mjs"), ...args, ...fromMake, ...(sited ? [] : ["--site=" + site])], { stdio: "inherit" });
process.exit(run.status ?? 1);
