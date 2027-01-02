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

const sorted = (value) => Array.isArray(value) ? value.map(sorted) : value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])])) : value;
const same = (value) => JSON.stringify(sorted(value));
const read = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};
const LINES = ["sources", "results"];
const paidWith = (found, quote) => {
  if (![...LINES, "quotes"].every((key) => Array.isArray(found?.[key]))) return () => false;
  const ids = found.quotes.filter((one) => one && same({ ...one, id: undefined }) === quote).map(({ id }) => id);
  return (line) => ids.includes(line?.quote);
};
const withoutOwnUse = (bundle, records) => {
  const quote = same({ ...read(readFileSync(join(bundle, "quote.json"), "utf8")), id: undefined }), books = records.map(({ text, on }) => (text === undefined || on ? null : read(text)));
  const own = books.map((found) => LINES.flatMap((key) => (Array.isArray(found?.[key]) ? found[key] : []).filter(paidWith(found, quote))).map(same)).find((lines) => lines.length) ?? [];
  return records.map((record, at) => {
    const found = books[at], paid = paidWith(found, quote), others = (line) => !paid(line) || !own.includes(same(line));
    return !found || LINES.every((key) => !Array.isArray(found[key]) || found[key].every(others)) ? record : { ...record, text: JSON.stringify({ ...found, ...Object.fromEntries(LINES.map((key) => [key, found[key].filter(others)])) }) };
  });
};

export const yesesRenewed = (bundle, asOf) => {
  const beside = yesesBeside(bundle, asOf);
  return existsSync(join(bundle, "quote.json")) ? { ...beside, records: withoutOwnUse(bundle, beside.records) } : beside;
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
