#!/usr/bin/env node

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { domainToASCII } from "node:url";

const [list, folder] = process.argv.slice(2);
if (!list || !folder) {
  console.error("usage: node pin-suffixes.mjs <public_suffix_list.dat> <output folder>");
  process.exit(2);
}
const LIMIT = 19000;
const text = readFileSync(list, "utf8");
const stamp = (name) => new RegExp(`^// ${name}: (\\S+)`, "m").exec(text)?.[1];
if (!stamp("VERSION") || !text.includes("===BEGIN PRIVATE DOMAINS===")) {
  console.error(`${list} is not the full Public Suffix List`);
  process.exit(1);
}
const ascii = (rule) => {
  const [, mark, host] = /^(!|\*\.)?(.+)$/.exec(rule);
  return (mark ?? "") + domainToASCII(host);
};
const groups = new Map();
for (const line of text.split("\n")) {
  const rule = line.trim().split(/\s/)[0];
  if (!rule || rule.startsWith("//")) continue;
  const name = ascii(rule), at = name.lastIndexOf("."), top = name.slice(at + 1).replace(/^!/, "");
  groups.set(top, [...(groups.get(top) ?? []), at < 0 ? "@" : name.slice(0, at)]);
}
const lines = [...groups].sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([top, rules]) => {
  const out = [];
  let row = top;
  for (const rule of rules.sort()) {
    if (row.length + rule.length > 4000) { out.push(row); row = top; }
    row += " " + rule;
  }
  return [...out, row];
});
mkdirSync(folder, { recursive: true });
const parts = [[]];
for (const line of lines) {
  if (parts.at(-1).join("\n").length + line.length + 2 > LIMIT) parts.push([]);
  parts.at(-1).push(line);
}
parts.forEach((part, i) => writeFileSync(join(folder, `suffixes-${String(i + 1).padStart(2, "0")}.txt`), part.join("\n") + "\n"));
writeFileSync(join(folder, "source.json"), JSON.stringify({ url: "https://publicsuffix.org/list/public_suffix_list.dat", version: stamp("VERSION"), commit: stamp("COMMIT"), sha256: createHash("sha256").update(text).digest("hex"), licence: "MPL-2.0, https://mozilla.org/MPL/2.0/", change: "comments removed, names in ASCII form, rules grouped by top-level domain", parts: parts.length }, null, 2) + "\n");
console.log(`${parts.length} parts, version ${stamp("VERSION")}`);
