#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { CONFIG } from "../site/lib/site-config.ts";
import { ROOT } from "../site/lib/paths.ts";
import { listArticles, isOut, today } from "../site/lib/release.ts";
import { builtRoot } from "./lib/site-checks.ts";
import { htmlFile, loadDocs, indexable } from "./lib/content-doc.ts";
import { checkPage } from "./lib/schema-checks.ts";
import { readBook } from "./lib/baseline-files.ts";

function main(): number {
  const { values } = parseArgs({ options: { root: { type: "string" }, "no-baseline": { type: "boolean" } } });
  const root = resolve(values.root ?? builtRoot());
  if (!existsSync(join(root, "index.html"))) {
    console.error("FAIL: " + CONFIG.paths.built + " is not built. Run node scripts/build.mjs first.");
    return 1;
  }
  const docs = loadDocs(root);
  const day = today();
  const articlePages = new Set(listArticles().filter((a) => a.meta.draft !== "yes" && isOut(a, day)).map((a) => a.path));
  const rawProblems: string[] = [];
  let checked = 0;
  for (const [url, doc] of Object.entries(docs)) {
    if (!indexable(doc)) continue;
    checked++;
    const raw = readFileSync(htmlFile(root, url), "utf8");
    rawProblems.push(...checkPage(doc, raw, root, docs, day, articlePages));
  }
  const { places } = readBook(join(ROOT, "seo/content-baseline.json"), "seo/content-baseline.json").debt;
  const budget = new Map<string, number>();
  const ruleFor = (message: string): [string, string] | null => {
    const where = message.slice(0, message.indexOf(": "));
    if (/FAQPage|FAQ/.test(message)) return ["jsonld.faq", where];
    if (/breadcrumb|BreadcrumbList/.test(message)) return ["jsonld.honest", where];
    if (/JSON-LD|Article date|Article headline|mainEntityOfPage/.test(message)) return ["jsonld.syntax", where];
    return null;
  };
  const problems: string[] = [];
  for (const message of rawProblems) {
    const known = values["no-baseline"] ? null : ruleFor(message);
    if (known) {
      const key = known[0] + "\t" + known[1];
      const allowed = places[known[0]]?.[known[1]] ?? 0;
      if (!budget.has(key)) budget.set(key, typeof allowed === "number" ? allowed : allowed.length);
      const left = budget.get(key)!;
      if (left > 0) { budget.set(key, left - 1); continue; }
    }
    problems.push(message);
  }
  for (const problem of problems) console.log(problem);
  console.log("schema check: " + checked + " indexable pages, " + problems.length + " problems");
  return problems.length ? 1 : 0;
}

if (import.meta.main) process.exitCode = main();
