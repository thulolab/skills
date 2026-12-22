import { bodyLines, loadSources as readSources, type Source } from "../content-text.ts";
import type { SiteCtx } from "./context.ts";
import type { Severity } from "./types.ts";

export type { Source };
export type SourceRule = { id: string; severity: Severity; summary: string; run(s: Source, all: Source[], c: SiteCtx): string[] };

export function loadSources(web: string): Source[] {
  return readSources(web);
}

const at = (s: Source, n: number, msg: string) => `${s.path}:${n}: ${msg}`;

export const SOURCE_RULES: SourceRule[] = [
  {
    id: "md.images", severity: "error", summary: "body images have alt text, exist, are https or site paths, and have lowercase-hyphen names",
    run(s, _all, c) {
      const out: string[] = [];
      for (const [n, l] of bodyLines(s)) for (const m of l.matchAll(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const [, alt, src] = m;
        if (!alt.trim()) out.push(at(s, n, `image ${src} has no alt text.`));
        else if ([...alt].length > 125) out.push(at(s, n, `alt text is ${[...alt].length} characters, the limit is 125.`));
        if (/^http:\/\//.test(src)) out.push(at(s, n, `image ${src} is plain http.`));
        else if (src.startsWith("/") && !c.serves(src)) out.push(at(s, n, `image ${src} is not served by the build.`));
        const name = src.split("/").pop() ?? "";
        if (/[A-Z\s_]/.test(name.replace(/\.[a-z0-9]+$/i, ""))) out.push(at(s, n, `image file ${name} is not a lowercase-hyphen name.`));
      }
      return out;
    },
  },
];
