import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";

const SKIPPED = [".git", "node_modules"];
const DAY = 86400000;

const seoFolder = (path) => basename(path) === "seo" ? path : dirname(path) === path ? null : seoFolder(dirname(path));
const foldersIn = (dir) => [dir, ...readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !SKIPPED.includes(entry.name)).flatMap((entry) => foldersIn(join(dir, entry.name)))];
const certifiedOn = (dir) => {
  try {
    return JSON.parse(readFileSync(join(dir, "certificate.json"), "utf8")).asOf ?? null;
  } catch {
    return null;
  }
};

export const yesesBeside = (bundle, asOf, issuedOn) => {
  const own = realpathSync(bundle), home = seoFolder(own);
  const through = asOf === issuedOn ? asOf : new Date(Date.parse(asOf) - DAY).toISOString().slice(0, 10);
  if (!home) return { through, records: [] };
  return {
    through,
    records: foldersIn(home).filter((dir) => dir !== own).sort().flatMap((dir) => {
      const told = (name, more = {}) => existsSync(join(dir, name)) ? [{ from: relative(dirname(home), join(dir, name)), text: readFileSync(join(dir, name), "utf8"), ...more }] : [];
      const on = certifiedOn(dir);
      return [...told("sources.json"), ...(on ? told("quote.json", { on }) : [])];
    }),
  };
};
