import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { readText, websiteRoot } from "../data-files.ts";
import { files, urlFor, type Page } from "../html-reader.ts";
import { relative, sep } from "node:path";
import { builtRoot, isFile, SITE, sitePath } from "../site-checks.ts";
import { Doc } from "./doc.ts";
import { diskPath } from "./assets.ts";
import { OTHER_LANGS, WORKER_PATHS } from "../../../site/lib/site-config.ts";

export const LANG_PREFIXES = OTHER_LANGS;

export const pathLang = (url: string): string => LANG_PREFIXES.find((l) => url === "/" + l || url.startsWith("/" + l + "/")) ?? "en";

export type SiteCtx = {
  root: string;
  web: string;
  docs: Map<string, Doc>;
  pages: Map<string, Page>;
  indexable: Set<string>;
  headersText: string;
  cspScriptHosts: Set<string>;
  pdfs: string[];

  serves(path: string): boolean;
};

const NOINDEX = /<meta\b(?=[^>]*\bname="robots")(?=[^>]*\bcontent="[^"]*noindex)[^>]*>/i;

export function loadContext(only?: Set<string>): SiteCtx {
  const root = builtRoot();
  const web = websiteRoot();
  const all = files(root, ".html").map((path) => {
    const text = readText(path);
    const url = urlFor(relative(root, path).split(sep).join("/"));
    return { url, path, text, indexable: !NOINDEX.test(text) } as unknown as Page;
  });
  const docs = new Map<string, Doc>();
  for (const p of all) if (!only || only.has(p.url)) docs.set(p.url, new Doc(p.url, p.text));
  const headersPath = [resolve(root, "_headers"), resolve(root, "../_headers"), resolve(web, "public/_headers")].find((p) => existsSync(p)) ?? resolve(root, "_headers");
  const headersText = existsSync(headersPath) ? readFileSync(headersPath, "utf8") : "";
  const csp = /Content-Security-Policy:\s*(.*)/.exec(headersText)?.[1] ?? "";
  const scriptSrc = /script-src([^;]*)/.exec(csp)?.[1] ?? "";
  const cspScriptHosts = new Set(scriptSrc.split(/\s+/).filter((s) => s.startsWith("https://")).map((s) => s.replace("https://", "")));
  const byUrl = new Map(all.map((p) => [p.url, p]));
  return {
    root, web, docs, pages: byUrl, indexable: new Set(all.filter((p) => p.indexable).map((p) => p.url)), headersText, cspScriptHosts,
    pdfs: files(root, ".pdf"),
    serves(path: string) {
      const clean = path.split("#")[0].split("?")[0];
      if (byUrl.has(clean)) return true;
      if (WORKER_PATHS.test(clean)) return true;
      return isFile(diskPath(root, clean));
    },
  };
}

export { SITE, sitePath, readdirSync };
