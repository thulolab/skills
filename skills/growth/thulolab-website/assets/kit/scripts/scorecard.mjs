#!/usr/bin/env node

import "./lib/node-version.mjs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { seoScript } from "./lib/seo-skill.mjs";

const site = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let scorecard;
try {
  scorecard = seoScript("scorecard.mjs");
} catch (error) {
  console.error(error.message);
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
const run = spawnSync(process.execPath, [scorecard, ...args, ...fromMake, ...(sited ? [] : ["--site=" + site])], { stdio: "inherit" });
process.exit(run.status ?? 1);
