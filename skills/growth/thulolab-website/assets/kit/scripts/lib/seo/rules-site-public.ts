import { judge } from "../public-pages.ts";
import { readPublic } from "./public-pages-read.ts";
import type { SiteRule } from "./rules-site.ts";

export const PUBLIC_RULE = "site.public-pages";

export const PUBLIC_RULES: SiteRule[] = [
  {
    id: PUBLIC_RULE, severity: "error", summary: "pages, redirects, canonicals, language links, sitemap, feeds, llms.txt, robots, structured data and links agree on which pages are public",
    run(c) {
      const { policy, release, counted } = readPublic(c);
      return judge(policy, release, counted).filter((fault) => fault.rule !== "BuildNamed").map(({ where, message }) => [where, message]);
    },
  },
];
