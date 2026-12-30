import { existsSync } from "node:fs";
import { files as filesUnder } from "../html-reader.ts";
import { resolve } from "node:path";
import { sitePath } from "./context.ts";
import { cleanPath, follow, retiredTargets } from "./link-graph.ts";
import { type Hit, type SiteRule } from "./rules-site.ts";
import { read } from "./rules-site-helpers.ts";
import { heldUrls } from "../../../site/lib/release.ts";
import { ORIGIN_PATTERN } from "../../../site/lib/site-config.ts";

const FEED = /<(rss|feed)\b/;
const HOME_LIMIT = 3;
const RECORD = "seo/retired-urls.json";

export const MOVE_RULES: SiteRule[] = [
  {
    id: "site.hidden-lists", severity: "error", summary: "llms.txt and the feeds name no page that is hidden from search",
    run(c) {
      const out: Hit[] = [];
      const lists = ["llms.txt", "llms-full.txt"].map((f) => resolve(c.root, f)).filter((f) => existsSync(f)).concat(filesUnder(c.root, ".xml").filter((f) => FEED.test(read(f).slice(0, 2000))));
      for (const file of lists) {
        const named = [...read(file).matchAll(new RegExp(ORIGIN_PATTERN + "/[^)\\s<\"']*", "g"))].map((m) => cleanPath(sitePath(m[0]) ?? ""));
        for (const url of new Set(named)) if (c.pages.has(url) && !c.indexable.has(url)) out.push([file.slice(c.root.length).replace(/^\/?/, "/"), `lists ${url}, which is hidden from search. Leave hidden pages out of this file.`]);
      }
      return out;
    },
  },
  {
    id: "site.redirects", severity: "error", summary: "each retired URL goes in one step to a page that is built and open to search",
    run(c) {
      const out: Hit[] = [];
      const retired = retiredTargets(c.web), waiting = heldUrls(c.web);
      let home = 0;
      for (const from of Object.keys(retired)) {
        const { to, hops, loop } = follow(from, retired);
        if (loop || to === null) { out.push([from, `redirects in a circle. Name a page that exists in ${RECORD}.`]); continue; }
        if (hops > 1) out.push([from, `takes ${hops} redirects to reach ${to}. Send it straight there in ${RECORD}.`]);
        if (to === "/") home++;
        if (waiting.has(to)) out.push([from, `redirects to ${to}, which waits for its date, so readers get a 404 until then. Send it to a page that is live.`]);
        else if (!c.serves(to)) out.push([from, `redirects to ${to}, which is not in the build.`]);
        else if (c.pages.has(to) && !c.indexable.has(to)) out.push([from, `redirects to ${to}, which is hidden from search. Send it to a page people can find.`]);
      }
      if (home > HOME_LIMIT) out.push([RECORD, `${home} retired URLs go to the home page, the ceiling is ${HOME_LIMIT}. Google treats those as missing pages. Send each to the nearest page on its subject.`]);
      return out;
    },
  },
];
