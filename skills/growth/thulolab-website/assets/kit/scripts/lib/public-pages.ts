export type Alternate = { language: string; url: string };
export type Claim = { field: string; says: string; shows: string[] };
export type Data = { unread: number; nodes: { type: string; fields: string[] }[]; claims: Claim[]; refs: string[] };
export type PublicPage = { url: string; file: string; hidden: boolean; language: string; canonicals: string[]; alternates: Alternate[]; links: string[]; via: string | null; depth: number | null; blocked: string[]; data: Data };
export type Article = { url: string; lang: string; released: boolean; recorded: string | null; translations: string[] | null };
export type Retired = { from: string; to: string | null };
export type Policy = { origin: string; home: string; day: string; hidden: Record<string, string>; services: string[]; published: string[]; retired: Retired[]; articles: Article[]; feeds: { path: string; lang: string }[]; required: Record<string, string[]> };
export type Build = { commit: string | null; dirty: boolean; output: string | null; prefix: string; files: { path: string; sha256: string }[] };
export type Release = { build: Build; unread: string[]; pages: PublicPage[]; sitemap: { url: string; date: string }[]; feeds: { path: string; entries: string[] }[]; llms: string[] };
type Found = [where: string, message: string] | null;
type World = {
  p: Policy; r: Release; counted: string;
  at: Map<string, PublicPage>; open: Set<string>; assets: Set<string>; served: Set<string>; listed: Set<string>; held: Set<string>; live: Map<string, string>; moved: Set<string>;
};
export type Fault = { rule: string; at: number; where: string; message: string };

const EVERYONE = "x-default";
const DAY_MS = 86400000;
export const BACK = "Give it its date back or review its text again. To take the page away, add it to seo/retired-urls.json.";

function dayOf(text: string): number | null {
  const at = /^\d{4}-\d{2}-\d{2}$/.test(text) && text >= "0001" ? Date.parse(text) : NaN;
  return !Number.isNaN(at) && new Date(at).toISOString().startsWith(text) ? at / DAY_MS : null;
}

const rises = (before: string | undefined, next: string): boolean => before === undefined || before < next;
const same = (a: Alternate[], b: Alternate[]): boolean => a.length === b.length && a.every((one, i) => one.language === b[i].language && one.url === b[i].url);
const some = (values: string[]): string => values.slice(0, 3).join(", ") + (values.length > 3 ? " and " + (values.length - 3) + " more" : "");
const pagesOf = (w: World, find: (page: PublicPage, i: number) => string | null): Found[] => w.r.pages.map((page, i) => { const said = find(page, i); return said === null ? null : [page.url, said]; });
const publicOf = (w: World, find: (page: PublicPage) => string | null): Found[] => pagesOf(w, (page) => (page.hidden ? null : find(page)));
const isOpen = (w: World, url: string): boolean => w.open.has(url) || w.assets.has(url);

function whyClosed(w: World, url: string): string {
  if (w.held.has(url)) return "waits for its date";
  if (w.at.get(url)?.hidden) return "is hidden from search";
  if (w.moved.has(url)) return "is retired";
  return "is not in the build";
}

function alternatesFault(w: World, page: PublicPage): string | null {
  if (!page.alternates.length) return null;
  if (!page.alternates.some((a) => a.language === page.language && a.url === page.url)) return "its language links leave out the page itself as " + page.language + ".";
  for (const [i, { language, url }] of page.alternates.entries()) {
    if (!rises(page.alternates[i - 1]?.language, language)) return "names " + language + " twice in its language links.";
    if (!w.open.has(url)) return "its " + language + " link leads to " + url + ", which " + whyClosed(w, url) + ".";
    if (language !== EVERYONE && w.at.get(url)!.language !== language) return "its " + language + " link leads to " + url + ", which is a page in " + w.at.get(url)!.language + ".";
  }
  return null;
}

function translationFault(w: World, { url, translations }: Article): Found {
  const page = w.at.get(url);
  if (!page || page.hidden || translations === null) return null;
  const linked = new Set(page.alternates.map((a) => a.url));
  const strange = [...linked].find((other) => other !== url && !translations.includes(other));
  if (strange !== undefined) return [url, "links " + strange + " as its translation, and the article does not declare it in alternates."];
  const left = translations.find((other) => w.open.has(other) && !linked.has(other));
  return left === undefined ? null : [url, "declares " + left + " as its translation and has no language link to it."];
}

function feedFault(w: World, { path, lang }: { path: string; lang: string }): Found {
  const feed = w.r.feeds.find((f) => f.path === path);
  if (!feed) return [path, "the feed is missing."];
  const held = new Set(feed.entries), due = new Set(w.p.articles.filter((a) => a.released && a.lang === lang && w.open.has(a.url)).map((a) => a.url));
  const misses = [...due].filter((url) => !held.has(url)), extra = [...held].filter((url) => !due.has(url));
  if (misses.length) return [path, "misses " + some(misses) + "."];
  return extra.length ? [path, "lists " + some(extra) + ", which is not a released " + lang + " article."] : null;
}

function dataFault(w: World, page: PublicPage): string | null {
  const { unread, nodes } = page.data;
  if (unread) return unread + " JSON-LD block(s) cannot be read.";
  for (const { type, fields } of nodes) {
    const lost = (Object.hasOwn(w.p.required, type) ? w.p.required[type] : []).filter((field) => !fields.includes(field));
    if (lost.length) return type + " in its JSON-LD has no " + lost.join(", ") + ".";
  }
  return null;
}

function claimFault(w: World, page: PublicPage): string | null {
  const wrong = page.data.claims.find(({ says, shows }) => !shows.includes(says));
  if (wrong) return "its JSON-LD says " + wrong.field + ' "' + wrong.says.slice(0, 80) + '", and the page ' + (wrong.shows.length ? 'shows "' + wrong.shows[0].slice(0, 80) + '".' : "does not show it.");
  const lost = page.data.refs.find((url) => !w.served.has(url));
  return lost === undefined ? null : "its JSON-LD names " + lost + ", which is not in the build.";
}

function moveFault(w: World, { from, to }: Retired, i: number): Found {
  if (!rises(w.p.retired[i - 1]?.from, from)) return [from, "is retired twice."];
  if (w.served.has(from)) return [from, "is retired and is still built. Remove the page, or its line in seo/retired-urls.json."];
  return to === null || isOpen(w, to) ? null : [from, "redirects to " + to + ", which " + whyClosed(w, to) + ". Send it in one step to an open page."];
}

const CHECKS: Record<string, (w: World) => Found[]> = {
  BuildNamed: ({ r, counted }) => [r.build.commit !== null && r.build.output === counted ? null : ["build", r.build.commit === null ? "the build has no commit. Commit the site first." : "the files are not the ones the digest was made from."]],
  AllRead: ({ r }) => [r.unread.length ? ["build", "cannot read " + some(r.unread) + "."] : null],
  PagesOnce: (w) => { const files = new Set(w.r.build.files.map((f) => f.path)); return pagesOf(w, (page, i) => rises(w.r.pages[i - 1]?.url, page.url) && files.has(page.file) ? null : "is built twice, or from a file that is not in the build."); },
  HiddenListed: (w) => pagesOf(w, ({ url, hidden }) => hidden === Boolean(w.p.hidden[url]?.trim()) ? null : hidden ? "is hidden from search and noindexPages gives no reason for it." : "is on noindexPages and is built open to search."),
  NoneWaiting: (w) => pagesOf(w, ({ url }) => w.held.has(url) ? "is built before its date or its review." : null),
  ReleasedBuilt: (w) => w.p.articles.map(({ url, released }) => !released || w.at.has(url) ? null : [url, "is released and is not built."]),
  MovesOneStep: (w) => w.p.retired.map((move, i) => moveFault(w, move, i)),
  PublishedKept: (w) => w.p.published.map((url) => w.served.has(url) || w.moved.has(url) || (w.held.has(url) && !w.live.has(url)) ? null : [url, w.held.has(url) ? "is live since " + w.live.get(url) + " in seo/released-pages.txt, and its article now waits for its date or its review. " + BACK : "was published and is gone. Restore it, or add it to seo/retired-urls.json with its replacement or a reason."]),
  CanonicalsSound: (w) => pagesOf(w, ({ url, hidden, canonicals }) => {
    if (!hidden) return canonicals.length === 1 && canonicals[0] === url ? null : canonicals.length ? "its canonical is " + canonicals.join(", ") + ", not the page itself." : "has no canonical.";
    const lost = canonicals.find((to) => to !== url && !w.open.has(to));
    return lost === undefined ? null : "its canonical is " + lost + ", which " + whyClosed(w, lost) + ".";
  }),
  AlternatesSound: (w) => publicOf(w, (page) => alternatesFault(w, page)),
  Reciprocal: (w) => publicOf(w, (page) => { const other = page.alternates.find(({ url }) => !same(w.at.get(url)?.alternates ?? [], page.alternates)); return other ? "links " + other.url + " as " + other.language + ", and that page does not have the same list of language links." : null; }),
  OneContent: (w) => w.p.articles.map((article) => translationFault(w, article)),
  Crawlable: (w) => publicOf(w, ({ blocked }) => blocked.length ? "is open to search and " + some(blocked) + " keeps crawlers out." : null),
  SitemapSound: (w) => w.r.sitemap.map(({ url, date }, i) => {
    const day = dayOf(date);
    if (!rises(w.r.sitemap[i - 1]?.url, url)) return [url, "is in the sitemap twice."];
    if (!isOpen(w, url)) return [url, "is in the sitemap and " + whyClosed(w, url) + "."];
    return day !== null && day <= dayOf(w.p.day)! + 1 ? null : [url, 'has the sitemap date "' + date + '", which is no real day up to tomorrow.'];
  }),
  SitemapWhole: (w) => publicOf(w, ({ url }) => w.listed.has(url) ? null : "is open to search and not in the sitemap."),
  FeedsSound: (w) => w.r.feeds.map(({ path, entries }) => {
    const wrong = entries.find((url, i) => !rises(entries[i - 1], url) || !w.open.has(url));
    return wrong === undefined ? null : [path, "lists " + wrong + ", which " + (w.open.has(wrong) ? "it lists twice" : whyClosed(w, wrong)) + "."];
  }),
  FeedsWhole: (w) => w.p.feeds.map((plan) => feedFault(w, plan)),
  LlmsSound: (w) => w.r.llms.map((url) => isOpen(w, url) ? null : ["/llms.txt", "names " + url + ", which " + whyClosed(w, url) + "."]),
  LinksLead: (w) => publicOf(w, ({ links }) => { const dead = links.filter((url) => !w.served.has(url) && !w.moved.has(url)); return dead.length ? "links to " + some(dead) + ", which the site does not answer." : null; }),
  DataWhole: (w) => publicOf(w, (page) => dataFault(w, page)),
  DataTrue: (w) => publicOf(w, (page) => claimFault(w, page)),
  Reachable: (w) => publicOf(w, ({ url, via, depth }) => {
    const from = via === null ? undefined : w.at.get(via);
    return depth !== null && depth >= 0 && (url === w.p.home || (from && !from.hidden && from.links.includes(url) && (from.depth ?? -1) < depth)) ? null : "no links lead to it from the home page through open pages. Link it from an open page.";
  }),
};

export function judge(p: Policy, r: Release, counted: string): Fault[] {
  const at = new Map(r.pages.map((page) => [page.url, page]));
  const assets = new Set([...p.services, ...r.build.files.filter(({ path }) => path.startsWith(r.build.prefix) && !path.endsWith(".html")).map(({ path }) => "/" + path.slice(r.build.prefix.length))]);
  const w: World = {
    p, r, counted, at, assets, open: new Set(r.pages.filter((page) => !page.hidden).map((page) => page.url)), served: new Set([...at.keys(), ...assets]),
    listed: new Set(r.sitemap.map((e) => e.url)), held: new Set(p.articles.filter((a) => !a.released).map((a) => a.url)),
    live: new Map(p.articles.flatMap((a) => (a.recorded !== null && a.recorded <= p.day ? [[a.url, a.recorded]] : []))), moved: new Set(p.retired.map((m) => m.from)),
  };
  return Object.entries(CHECKS).flatMap(([rule, check]) => check(w).flatMap((found, i) => (found ? [{ rule, at: i, where: found[0], message: found[1] }] : [])));
}
