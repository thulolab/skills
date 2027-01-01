import { createHash } from "node:crypto";

const sha = (text) => createHash("sha256").update(text).digest("hex");
export const digestOf = (files) => sha(files.map((f) => f.path + "\0" + f.sha256 + "\n").join(""));
const fileOf = (url) => (url.endsWith("/") ? url.slice(1) + "index.html" : url.slice(1) + ".html");
const data = (more = {}) => ({ unread: 0, nodes: [], claims: [], refs: [], ...more });
const page = (url, more = {}) => ({ url, file: fileOf(url), hidden: false, language: "en", canonicals: [url], alternates: [], links: ["/"], via: "/", depth: 1, blocked: [], data: data(), ...more });
const pair = [{ language: "en", url: "/calm/" }, { language: "es-419", url: "/es/calma/" }, { language: "x-default", url: "/calm/" }];
const story = (headline) => data({ nodes: [{ type: "Article", fields: ["author", "headline"] }], claims: [{ field: "headline", says: headline, shows: [headline] }], refs: ["/", "/logo.png"] });

export const seal = (world) => {
  world.release.build.output = digestOf(world.release.build.files);
  return world;
};

export const sound = () => seal({
  policy: {
    origin: "https://site.example", home: "/", day: "2026-12-10", hidden: { "/404": "the error page", "/thanks/": "nothing to rank for" }, services: ["/api/ask"],
    published: ["/", "/calm/", "/es/calma/", "/later/", "/old/", "/thanks/"], retired: [{ from: "/gone/", to: null }, { from: "/old/", to: "/calm/" }],
    articles: [{ url: "/calm/", lang: "en", released: true, recorded: "2026-12-01", translations: ["/es/calma/"] }, { url: "/es/calma/", lang: "es", released: true, recorded: null, translations: ["/calm/"] }, { url: "/later/", lang: "en", released: false, recorded: "2026-12-11", translations: null }],
    feeds: [{ path: "/es/rss.xml", lang: "es" }, { path: "/rss.xml", lang: "en" }], required: { Article: ["headline", "author"] },
  },
  release: {
    build: { commit: "a".repeat(40), dirty: false, output: "", prefix: "", files: ["404.html", "calm/index.html", "es/calma/index.html", "guide.pdf", "index.html", "logo.png", "thanks/index.html"].map((path) => ({ path, sha256: sha(path) })) },
    unread: [],
    pages: [
      page("/", { links: ["/calm/", "/es/calma/", "/guide.pdf"], via: null, depth: 0 }),
      page("/404", { hidden: true, canonicals: [], via: null, depth: null }),
      page("/calm/", { alternates: structuredClone(pair), links: ["/", "/old/", "/thanks/"], data: story("Keep calm") }),
      page("/es/calma/", { language: "es-419", alternates: structuredClone(pair), data: story("Con calma") }),
      page("/thanks/", { hidden: true, canonicals: [], via: null, depth: null, links: ["/"] }),
    ],
    sitemap: [["/", "2026-12-01"], ["/calm/", "2026-12-10"], ["/es/calma/", "2026-12-11"], ["/guide.pdf", "2026-01-01"]].map(([url, date]) => ({ url, date })),
    feeds: [{ path: "/es/rss.xml", entries: ["/es/calma/"] }, { path: "/rss.xml", entries: ["/calm/"] }],
    llms: ["/api/ask", "/calm/", "/guide.pdf"],
  },
});

const at = (w, url) => w.release.pages.find((p) => p.url === url);
const add = (w, one, ...files) => { w.release.pages.push(one); w.release.pages.sort((a, b) => (a.url < b.url ? -1 : 1)); for (const path of [one.file, ...files]) w.release.build.files.push({ path, sha256: sha(path) }); };
const listed = (w, url, date = "2026-12-01") => { w.release.sitemap.push({ url, date }); w.release.sitemap.sort((a, b) => (a.url < b.url ? -1 : 1)); };

export const FAULTS = {
  "no commit": ["BuildNamed", (w) => { w.release.build.commit = null; }],
  "a file changed after the digest": ["BuildNamed", (w) => { w.release.build.output = sha("other"); }],
  "a sitemap part is missing": ["AllRead", (w) => { w.release.unread.push("sitemap-es.xml"); }],
  "a page twice": ["PagesOnce", (w) => { w.release.pages.splice(3, 0, structuredClone(at(w, "/calm/"))); }],
  "a page of no file": ["PagesOnce", (w) => { at(w, "/calm/").file = "calm.html"; }],
  "a hidden page without a reason": ["HiddenListed", (w) => { delete w.policy.hidden["/thanks/"]; }],
  "a blank reason": ["HiddenListed", (w) => { w.policy.hidden["/thanks/"] = "  "; }],
  "a listed page built open": ["HiddenListed", (w) => { w.policy.hidden["/calm/"] = "private"; }],
  "a waiting page is built": ["NoneWaiting", (w) => { add(w, page("/later/")); listed(w, "/later/"); at(w, "/").links.push("/later/"); }],
  "a released page is missing": ["ReleasedBuilt", (w) => { w.policy.articles.push({ url: "/new/", lang: "fr", released: true, recorded: null, translations: null }); }],
  "an address retired twice": ["MovesOneStep", (w) => { w.policy.retired.push({ from: "/old/", to: "/" }); }],
  "a redirect chain": ["MovesOneStep", (w) => { w.policy.retired.push({ from: "/older/", to: "/old/" }); }],
  "a redirect loop": ["MovesOneStep", (w) => { w.policy.retired.push({ from: "/round/", to: "/round/" }); }],
  "a redirect to a hidden page": ["MovesOneStep", (w) => { w.policy.retired[1].to = "/thanks/"; }],
  "a redirect to a waiting page": ["MovesOneStep", (w) => { w.policy.retired[1].to = "/later/"; }],
  "a redirect to no page": ["MovesOneStep", (w) => { w.policy.retired[1].to = "/nowhere/"; }],
  "a retired page still built": ["MovesOneStep", (w) => { add(w, page("/old/")); listed(w, "/old/"); at(w, "/").links.push("/old/"); }],
  "a retired file still built": ["MovesOneStep", (w) => { w.policy.retired.push({ from: "/plan.pdf", to: null }); w.release.build.files.push({ path: "plan.pdf", sha256: sha("plan") }); }],
  "a published page is gone": ["PublishedKept", (w) => { w.policy.published.push("/lost/"); }],
  "a live article was given a later date": ["PublishedKept", (w) => { w.policy.articles[2].recorded = "2026-12-09"; }],
  "a page that went live today waits": ["PublishedKept", (w) => { w.policy.articles[2].recorded = w.policy.day; }],
  "a canonical to another page": ["CanonicalsSound", (w) => { at(w, "/calm/").canonicals = ["/"]; }],
  "a canonical to no page": ["CanonicalsSound", (w) => { at(w, "/calm/").canonicals = ["/kalm/"]; }],
  "two canonicals": ["CanonicalsSound", (w) => { at(w, "/calm/").canonicals.push("/calm/"); }],
  "no canonical": ["CanonicalsSound", (w) => { at(w, "/calm/").canonicals = []; }],
  "a hidden page with a lost canonical": ["CanonicalsSound", (w) => { at(w, "/thanks/").canonicals = ["/kalm/"]; }],
  "a page leaves itself out": ["AlternatesSound", (w) => { at(w, "/calm/").alternates.splice(0, 1); }],
  "a language twice": ["AlternatesSound", (w) => { at(w, "/calm/").alternates.splice(1, 0, { language: "en", url: "/calm/" }); }],
  "a link to the wrong language": ["AlternatesSound", (w) => { at(w, "/calm/").alternates[1].url = "/"; }],
  "a language link to a hidden page": ["AlternatesSound", (w) => { at(w, "/calm/").alternates[2].url = "/thanks/"; }],
  "a language link to no page": ["AlternatesSound", (w) => { at(w, "/calm/").alternates[1].url = "/es/nada/"; }],
  "a one-way language link": ["Reciprocal", (w) => { at(w, "/es/calma/").alternates = []; }],
  "another default": ["Reciprocal", (w) => { at(w, "/es/calma/").alternates[2].url = "/es/calma/"; }],
  "a translation of another article": ["OneContent", (w) => { w.policy.articles[0].translations = []; }],
  "a declared translation without a link": ["OneContent", (w) => { at(w, "/calm/").alternates = []; at(w, "/es/calma/").alternates = []; }],
  "a blocked page": ["Crawlable", (w) => { at(w, "/calm/").blocked = ["GPTBot"]; }],
  "a hidden page in the sitemap": ["SitemapSound", (w) => { listed(w, "/thanks/"); }],
  "a waiting page in the sitemap": ["SitemapSound", (w) => { listed(w, "/later/"); }],
  "a page twice in the sitemap": ["SitemapSound", (w) => { listed(w, "/calm/"); }],
  "a day that does not exist": ["SitemapSound", (w) => { w.release.sitemap[1].date = "2026-02-30"; }],
  "no day": ["SitemapSound", (w) => { w.release.sitemap[1].date = ""; }],
  "a day after tomorrow": ["SitemapSound", (w) => { w.release.sitemap[1].date = "2026-12-12"; }],
  "a page missing from the sitemap": ["SitemapWhole", (w) => { w.release.sitemap.splice(1, 1); }],
  "a hidden page in an extra feed": ["FeedsSound", (w) => { w.release.feeds.push({ path: "/all.xml", entries: ["/thanks/"] }); }],
  "a story twice in a feed": ["FeedsSound", (w) => { w.release.feeds[1].entries.push("/calm/"); }],
  "a feed misses a story": ["FeedsWhole", (w) => { w.release.feeds[1].entries = []; }],
  "a page that is no story in a feed": ["FeedsWhole", (w) => { w.release.feeds[1].entries = ["/", "/calm/"]; }],
  "a missing feed": ["FeedsWhole", (w) => { w.release.feeds.pop(); }],
  "a hidden page in llms.txt": ["LlmsSound", (w) => { w.release.llms.push("/thanks/"); }],
  "a missing page in llms.txt": ["LlmsSound", (w) => { w.release.llms.push("/nowhere/"); }],
  "a dead link": ["LinksLead", (w) => { at(w, "/calm/").links.push("/nowhere/"); }],
  "a link to a waiting page": ["LinksLead", (w) => { at(w, "/calm/").links.push("/later/"); }],
  "a block that cannot be read": ["DataWhole", (w) => { at(w, "/calm/").data.unread = 1; }],
  "a field nobody filled": ["DataWhole", (w) => { at(w, "/calm/").data.nodes[0].fields = ["headline"]; }],
  "a value the page does not show": ["DataTrue", (w) => { at(w, "/calm/").data.claims[0].says = "Keep loud"; }],
  "structured data about a missing page": ["DataTrue", (w) => { at(w, "/calm/").data.refs.push("/nowhere/"); }],
  "an unreachable page": ["Reachable", (w) => { at(w, "/calm/").via = null; at(w, "/calm/").depth = null; }],
  "a page behind a hidden page": ["Reachable", (w) => { at(w, "/calm/").via = "/thanks/"; at(w, "/calm/").depth = 1; at(w, "/thanks/").depth = 0; at(w, "/thanks/").links = ["/calm/"]; }],
  "a parent without the link": ["Reachable", (w) => { at(w, "/calm/").via = "/es/calma/"; at(w, "/calm/").depth = 2; }],
  "two pages that hold each other": ["Reachable", (w) => { Object.assign(at(w, "/calm/"), { via: "/es/calma/", links: ["/es/calma/"] }); Object.assign(at(w, "/es/calma/"), { via: "/calm/", links: ["/calm/"] }); }],
  "a parent nobody reached": ["Reachable", (w) => { at(w, "/").depth = null; }],
};

const HARMLESS = {
  "a published article with no recorded day": (w) => { w.policy.articles[2].recorded = null; },
  "a live article whose address was retired": (w) => { w.policy.articles[2].recorded = "2026-12-01"; w.policy.retired.splice(1, 0, { from: "/later/", to: null }); },
  "an article that says nothing of translations": (w) => { for (const a of w.policy.articles) a.translations = null; },
  "a hidden page with its own canonical": (w) => { at(w, "/thanks/").canonicals = ["/thanks/"]; },
  "a hidden page behind a robots rule": (w) => { at(w, "/thanks/").blocked = ["*"]; },
  "a hidden page with bad data": (w) => { at(w, "/thanks/").data = data({ unread: 1, refs: ["/nowhere/"] }); },
  "a page in no sitemap folder": (w) => { w.release.build.prefix = ""; add(w, page("/plain/")); listed(w, "/plain/"); at(w, "/").links.push("/plain/"); },
  "uncommitted changes": (w) => { w.release.build.dirty = true; },
  "a hidden story": (w) => { w.policy.hidden["/es/calma/"] = "thin"; w.policy.articles[1].translations = null; Object.assign(at(w, "/es/calma/"), { hidden: true, alternates: [] }); at(w, "/calm/").alternates = []; w.release.sitemap.splice(2, 1); w.release.feeds[0].entries = []; },
};

const resealed = (work) => { const w = sound(), output = w.release.build.output; work(w); return w.release.build.output === output ? seal(w) : w; };

export function allCases() {
  const works = [...Object.values(FAULTS).map(([, work]) => work), ...Object.values(HARMLESS)];
  const cases = [sound(), ...works.map(resealed)];
  for (let i = 0; i < works.length; i++) for (let j = 0; j < works.length; j++) {
    if (i === j) continue;
    try { cases.push(resealed((w) => { works[i](w); works[j](w); })); } catch (error) { if (!(error instanceof TypeError)) throw error; }
  }
  return cases;
}

export const planted = (name) => resealed(FAULTS[name][1]);
