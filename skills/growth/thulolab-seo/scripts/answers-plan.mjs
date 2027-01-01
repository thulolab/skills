import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadConfig } from "./scorecard/config.mjs";
import { InvalidData, readJson, UsageError } from "./scorecard/util.mjs";

export const readConfig = (path) => {
  const { config } = loadConfig(process.cwd(), resolve(path));
  if (!config.answers) throw new UsageError(`${path} has no answers section`);
  return config;
};

const listOf = (value, name) => {
  if (!Array.isArray(value)) throw new InvalidData(`fixes.json: ${name} must be a list`);
  return value;
};

export const readPlan = (folder) => {
  const path = join(folder, "fixes.json"), file = existsSync(path) ? readJson(path, "fixes.json") : {};
  return { fixes: listOf(file.fixes ?? [], "fixes"), reasons: listOf(file.reasons ?? [], "reasons") };
};

const said = (value) => typeof value === "string" && value.trim() !== "";
const fits = (one, { engine, prompt }) => (one.prompts ?? [one.prompt]).includes(prompt) && (!one.engine || one.engine === engine);

export const planFor = ({ fixes, reasons }, lost) => {
  const fix = fixes.find((one) => fits(one, lost));
  if (fix) return { fix: fix.id ?? null };
  return reasons.some((one) => fits(one, lost) && said(one.reason)) ? { fix: null } : null;
};

export const lostBuyers = (rows, buyers) => rows.filter((row) => buyers.includes(row.prompt) && row.recommended === "no");
