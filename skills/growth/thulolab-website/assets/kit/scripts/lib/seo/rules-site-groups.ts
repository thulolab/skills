import { judge } from "./page-groups-verdict.ts";
import type { SiteRule } from "./rules-site.ts";

export const GROUP_RULE = "site.page-groups";

export const GROUP_RULES: SiteRule[] = [
  { id: GROUP_RULE, severity: "error", summary: "no group of pages, translations included, has more pages ever released than the owner approved, and every page is recorded", run: (c) => judge(c, false).hits },
];
