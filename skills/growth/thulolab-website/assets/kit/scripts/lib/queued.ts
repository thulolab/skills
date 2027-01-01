import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { articleFiles, articleMeta, frontMatter } from "../../site/lib/release.ts";
import { CONFIG } from "../../site/lib/site-config.ts";

export const queuedFaults = (web: string): string[] => existsSync(resolve(web, CONFIG.paths.content))
  ? articleFiles(web).filter(({ file, slug, lang }) => {
    const { published, updated } = articleMeta(frontMatter(readFileSync(file, "utf8")), slug, lang);
    return published === "queue" || updated === "queue";
  }).map(({ rel }) => rel + " still says queue, so the site is not built. Run node scripts/schedule.ts to give it a date, then commit the dates.")
  : [];
