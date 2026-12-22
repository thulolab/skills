import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathLang, sitePath } from "./context.ts";
import { type Hit, type SiteRule } from "./rules-site.ts";
import { read } from "./rules-site-helpers.ts";
import { ORIGIN_PATTERN, OTHER_LANGS } from "../../../site/lib/site-config.ts";

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const sig = (s: string) => new Set((fold(s).match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w !== "wait" && w !== "upon"));

export const DISCOVERY_RULES: SiteRule[] = [
  {
    id: "site.feeds", severity: "error", summary: "RSS and Atom feeds and a web manifest exist, parse and cover every English article",
    run(c) {
      const out: Hit[] = [];
      const articles = [...c.docs.entries()].filter(([u, d]) => !OTHER_LANGS.some((l) => u.startsWith("/" + l + "/")) && d.metaContent("property", "og:type") === "article").length;
      for (const [label, path, root] of [["RSS", "/rss.xml", "<rss"], ["Atom", "/atom.xml", "<feed"]] as const) {
        const f = resolve(c.root, path.slice(1));
        if (!existsSync(f)) { out.push([path, `${label} feed missing. Add site/pages/${path.slice(1)}.ts that lists every article.`]); continue; }
        const xml = read(f);
        if (!xml.includes(root)) out.push([path, `${label} feed has no ${root} root.`]);
        const items = (xml.match(/<(item|entry)\b/g) ?? []).length;
        if (items < articles) out.push([path, `${label} feed lists ${items} items but there are ${articles} English articles.`]);
      }
      const manifest = resolve(c.root, "site.webmanifest");
      if (!existsSync(manifest)) out.push(["/site.webmanifest", "missing web app manifest."]);
      else {
        try {
          const m = JSON.parse(read(manifest));
          for (const k of ["name", "short_name", "start_url", "display", "icons"]) if (!m[k]) out.push(["/site.webmanifest", `lacks ${k}.`]);
          const sizes = (m.icons ?? []).map((i: any) => i.sizes);
          if (!sizes.includes("192x192") || !sizes.includes("512x512")) out.push(["/site.webmanifest", "needs 192x192 and 512x512 icons."]);
        } catch (e) { out.push(["/site.webmanifest", "is not valid JSON."]); }
      }
      return out;
    },
  },
  {
    id: "site.discovery", severity: "error", summary: "llms.txt, IndexNow key and Bing verification files are present and consistent",
    run(c) {
      const out: Hit[] = [];
      const llms = resolve(c.root, "llms.txt");
      if (!existsSync(llms)) out.push(["/llms.txt", "missing."]);
      else {
        const t = read(llms);
        if (!/^# \S/.test(t)) out.push(["/llms.txt", "does not start with an H1 (# Name)."]);
        if (!/^> \S/m.test(t)) out.push(["/llms.txt", "has no summary blockquote."]);
        for (const m of t.matchAll(new RegExp("\\]\\((" + ORIGIN_PATTERN + "[^)\\s]*)\\)", "g"))) {
          const p = sitePath(m[1].split("#")[0].split("?")[0]) ?? "";
          if (!c.serves(p)) out.push(["/llms.txt", `links ${m[1]}, which the build does not serve.`]);
        }
      }
      const key = ["f347bfce2c9d40a3980af6621312724f"].find((k) => existsSync(resolve(c.root, k + ".txt")));
      if (!key) out.push(["/", "no IndexNow key file in the build."]);
      else if (read(resolve(c.root, key + ".txt")).trim() !== key) out.push([`/${key}.txt`, "content must equal the key (its file name)."]);
      if (!existsSync(resolve(c.root, "BingSiteAuth.xml")) && !c.docs.get("/")?.meta("name", "msvalidate.01").length) out.push(["/BingSiteAuth.xml", "Bing Webmaster verification missing: add BingSiteAuth.xml or a msvalidate.01 meta tag."]);
      const ard = resolve(c.root, ".well-known/ard.json");
      if (existsSync(ard)) { try { JSON.parse(read(ard)); } catch { out.push(["/.well-known/ard.json", "is not valid JSON."]); } }
      return out;
    },
  },
  {
    id: "site.trust", severity: "error", summary: "the pages that show who runs the site and how it is edited exist, are indexable and are linked from the home page",
    run(c) {
      const required: [string, string][] = [
        ["/about", "About us"], ["/support", "Contact"], ["/privacy", "Privacy policy"], ["/terms", "Terms and conditions"],
        ["/editorial-policy", "Editorial guidelines, review, fact-checking and corrections policy"], ["/authors", "Author profile"],
        ["/disclosure", "Affiliate, sponsorship and copyright disclosure"],
      ];
      const out: Hit[] = [];
      const home = c.docs.get("/");
      for (const [url, label] of required) {

        const at = [url + "/", url].find((u) => c.pages.has(u));
        if (!at) { out.push([url, `no ${label} page.`]); continue; }
        if (!c.indexable.has(at)) out.push([url, `${label} page is noindex.`]);
        const footer = home?.all("a").some((a) => a.path.includes("footer") && sitePath(a.attrs.get("href") ?? "")?.replace(/\/$/, "") === url);
        if (home && !footer) out.push([url, `${label} page is not linked from the home page footer.`]);
      }
      const support = c.docs.get("/support/") ?? c.docs.get("/support");
      if (support && !/mailto:/.test(support.html)) out.push(["/support", "no visible contact email link."]);
      return out;
    },
  },
  {
    id: "site.architecture", severity: "error", summary: "every indexable page is within 4 clicks of home, none is a duplicate H1 or near-duplicate title",
    run(c) {
      const out: Hit[] = [];
      const edges = new Map<string, Set<string>>();
      for (const [u, d] of c.docs) {
        const set = new Set<string>();
        for (const a of d.all("a")) { const p = sitePath(a.attrs.get("href") ?? ""); if (p) { const q = p.split("#")[0].split("?")[0]; if (c.pages.has(q)) set.add(q); } }
        edges.set(u, set);
      }
      const depth = new Map<string, number>([["/", 0]]);
      const queue = ["/"];
      while (queue.length) {
        const u = queue.shift()!;
        for (const v of edges.get(u) ?? []) if (!depth.has(v)) { depth.set(v, depth.get(u)! + 1); queue.push(v); }
      }
      for (const u of c.indexable) {
        const dd = depth.get(u);
        if (dd === undefined) out.push([u, "not reachable by links from the home page."]);
        else if (dd > 4) out.push([u, `${dd} clicks from the home page, the ceiling is 4. Link it from a nearer hub.`]);
      }
      const byH1 = new Map<string, string[]>();
      for (const u of c.indexable) { const d = c.docs.get(u); if (!d?.h1) continue; const k = pathLang(u) + "|" + fold(d.h1); byH1.set(k, [...(byH1.get(k) ?? []), u]); }
      for (const [k, urls] of byH1) if (urls.length > 1) out.push([urls[0], `same H1 "${k.split("|")[1]}" on ${urls.join(", ")} (cannibalization).`]);
      const bySig = new Map<string, string[]>();
      for (const u of c.indexable) { const d = c.docs.get(u); const t = d?.all("title")[0]?.text; if (!t) continue; const k = pathLang(u) + "|" + [...sig(t)].sort().join(" "); bySig.set(k, [...(bySig.get(k) ?? []), u]); }
      for (const [k, urls] of bySig) if (urls.length > 1 && k.split("|")[1]) out.push([urls[0], `titles on ${urls.join(", ")} differ only in word order or accents (cannibalization).`]);
      return out;
    },
  },
];
