import { createHash } from "node:crypto";
import { resolve, sep } from "node:path";
import { filesIn, siteState, statFiles } from "../check-cache.ts";
import { websiteRoot } from "../data-files.ts";
import { resultFiles } from "../manual-tasks.ts";
import { builtRoot } from "../site-checks.ts";
import { deployedRoot } from "./build-identity.ts";
import { GROUPS_FILE, lastCommit } from "./page-groups-record.ts";

export function resultKey(options: Record<string, unknown>, stdin: string | null): string {
  const site = websiteRoot(), deployed = deployedRoot(builtRoot());
  const hash = createHash("sha256").update("check-seo-v2\0" + process.version + "\0" + new Date().toISOString().slice(0, 10));
  hash.update("\0" + JSON.stringify(options) + "\0" + JSON.stringify(stdin));
  hash.update("\0" + (lastCommit()?.(GROUPS_FILE) ?? "") + "\0");
  hash.update("\0" + JSON.stringify(resultFiles()));
  siteState(hash, site);
  if (!deployed.startsWith(resolve(site) + sep)) statFiles(hash, deployed, filesIn(deployed));
  return hash.digest("hex");
}
