import { CONFIG } from "../../../site/lib/site-config.ts";
import type { Source } from "./rules-source.ts";
import type { SiteCtx } from "./context.ts";

export type Scope = { all: boolean; pages: Set<string>; pdfs: Set<string>; sources: Set<string> };

const PUBLIC = CONFIG.paths.public + "/";
const PICTURE = /\.(webp|jpg|jpeg|png|svg|gif|avif)$/;
const NEUTRAL = /^(tests\/|README|docs\/|\.logs\/|\.gitignore$|research\/|seo\/(published-urls\.txt|released-pages\.txt|checklist\/[^/]+\.md|attestations\.json|checklist-ids\.txt)$)/;

export function scopeOf(changed: string[], sources: Source[], c: SiteCtx): Scope {
  const scope: Scope = { all: false, pages: new Set(), pdfs: new Set(), sources: new Set() };
  const addPagesLinking = (url: string) => { for (const [u, d] of c.docs) if (d.html.includes(url)) scope.pages.add(u); };
  for (const raw of changed) {
    if (!raw.startsWith("website/") && !/^(content|site|src|tools|scripts|seo|public|integrations)\//.test(raw)) continue;
    const p = raw.replace(/^website\//, "");
    if (NEUTRAL.test(p)) continue;
    if (p.endsWith(".md") && p.startsWith("content/")) {
      scope.sources.add(p);
      const s = sources.find((x) => x.path === p);
      const url = s?.url;
      if (url) {
        scope.pages.add(url);
        addPagesLinking(url);
        for (const pair of (s?.meta.alternates ?? "").split(/\s+/).filter(Boolean)) scope.pages.add(pair.slice(pair.indexOf("=") + 1));
        for (const o of sources) if ((o.meta.alternates ?? "").split(/\s+/).some((pair) => pair.endsWith("=" + url))) scope.pages.add(o.url);
      } else scope.all = true;
    } else if (p.startsWith("content/")) scope.all = true;
    else if (p.startsWith(PUBLIC) && p.endsWith(".pdf")) scope.pdfs.add("/" + p.slice(PUBLIC.length));
    else if (p.startsWith(PUBLIC) && PICTURE.test(p)) addPagesLinking("/" + p.slice(PUBLIC.length));
    else scope.all = true;
  }
  if (scope.all) {
    for (const u of c.docs.keys()) scope.pages.add(u);
    for (const s of sources) scope.sources.add(s.path);
    for (const f of c.pdfs) scope.pdfs.add(f.slice(c.root.length));
  }
  for (const u of [...scope.pages]) if (!c.docs.has(u)) scope.pages.delete(u);
  return scope;
}
