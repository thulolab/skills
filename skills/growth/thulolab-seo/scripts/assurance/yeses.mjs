import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { walk } from "./bundles.mjs";

const seoFolder = (path) => basename(path) === "seo" ? path : dirname(path) === path ? null : seoFolder(dirname(path));
const certifiedOn = (dir) => {
  try {
    return JSON.parse(readFileSync(join(dir, "certificate.json"), "utf8")).asOf ?? null;
  } catch {
    return null;
  }
};

export const yesesBeside = (bundle, issuedOn = null) => {
  const own = realpathSync(bundle), home = seoFolder(resolve(bundle)) ?? seoFolder(own);
  if (!home) return { issuedOn, records: [] };
  const { folders, links } = walk(home), named = (path) => relative(dirname(home), path);
  return {
    issuedOn,
    records: [...links.map((path) => ({ from: named(path), link: true })), ...folders.filter((dir) => realpathSync(dir) !== own).sort().flatMap((dir) => {
      const told = (name, more = {}) => existsSync(join(dir, name)) ? [{ from: named(join(dir, name)), text: readFileSync(join(dir, name), "utf8"), ...more }] : [];
      const on = certifiedOn(dir);
      return [...told("sources.json"), ...(on ? told("quote.json", { on }) : [])];
    })],
  };
};
