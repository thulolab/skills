import { spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Doc } from "../../scripts/lib/seo/doc.ts";
import { PAGE_RULES } from "../../scripts/lib/seo/rules-page.ts";

export const realEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "SITE_CONFIG_FILE"));
export const repo = new URL("../..", import.meta.url).pathname;
export const ctx = { root: repo + "dist", web: repo, docs: new Map(), pages: new Map(), indexable: new Set(), headersText: "", cspScriptHosts: new Set(["www.googletagmanager.com"]), pdfs: [], serves: () => true };
export const checkListed = (files, ...args) => {
  const dir = mkdtempSync(join(tmpdir(), "kit-input-")), path = join(dir, "files");
  writeFileSync(path, files.join("\0") + "\0");
  const stdin = openSync(path, "r");
  try {
    const run = spawnSync(process.execPath, ["scripts/check-seo.ts", "--files-from-stdin", ...args], { cwd: repo, env: realEnv(), encoding: "utf8", timeout: 600000, killSignal: "SIGKILL", stdio: [stdin, "pipe", "pipe"] });
    if (run.error) throw new Error("check-seo.ts did not finish: " + run.error.message);
    return run;
  } finally {
    closeSync(stdin);
    rmSync(dir, { recursive: true });
  }
};
export const rule = (id) => PAGE_RULES.find((r) => r.id === id);
export const errors = (id, html, url = "/x/") => rule(id).run(new Doc(url, html), ctx);

export const GOOD = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bible Verses About Peace: What They Say</title>'
  + '<meta name="description" content="What the Bible says about peace: verses from John, Philippians and Isaiah, what each meant to its first readers, and how to pray them today."><link rel="canonical" href="https://example.test/x/"></head>'
  + '<body><a href="#main">Skip</a><header></header><nav aria-label="a"></nav><main id="main" tabindex="-1"><h1>Bible verses about peace</h1><h2>One</h2><h3>Two</h3></main><footer></footer></body></html>';
