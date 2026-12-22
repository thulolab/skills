#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { ROOT } from "../site/lib/paths.ts";
import { listArticles, isReleased, today } from "../site/lib/release.ts";
import { loadDocs, indexable } from "./lib/content-doc.ts";
import { checkPage } from "./lib/schema-checks.ts";
import { siteEnv } from "../site/lib/site-config.ts";

function htmlFile(root: string, url: string): string {
  return url.endsWith("/") ? join(root, url.slice(1), "index.html") : join(root, url.replace(/^\/+/, ""));
}

function main(): number {
  const { values } = parseArgs({ options: { root: { type: "string" }, "no-baseline": { type: "boolean" } } });
  const root = resolve(values.root ?? siteEnv("BUILT") ?? join(ROOT, "dist"));
  if (!existsSync(join(root, "index.html"))) {
    console.error("FAIL: website/dist is not built. Run node scripts/build.mjs first.");
    return 1;
  }
  const docs = loadDocs(root);
  const day = today();
  const articlePages = new Set(listArticles().filter((a) => a.meta.draft !== "yes" && isReleased(a.published, day)).map((a) => a.path));
  const rawProblems: string[] = [];
  let checked = 0;
  for (const [url, doc] of Object.entries(docs)) {
    if (!indexable(doc)) continue;
    checked++;
    const raw = readFileSync(htmlFile(root, url), "utf8");
    rawProblems.push(...checkPage(doc, raw, root, docs, day, articlePages));
  }
  const baselineFile = join(ROOT, "seo", "content-baseline.json");
  const baseline: Record<string, Record<string, number>> = existsSync(baselineFile) ? JSON.parse(readFileSync(baselineFile, "utf8")) : {};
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
      if (!budget.has(key)) budget.set(key, baseline[known[0]]?.[known[1]] ?? 0);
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
