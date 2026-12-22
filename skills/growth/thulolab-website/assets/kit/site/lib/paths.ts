import { resolve } from "node:path";
import { CONFIG, ORIGIN as SITE_ORIGIN } from "./site-config.ts";

export const ROOT = resolve(process.cwd());
export const PUBLIC = resolve(ROOT, CONFIG.paths.public);
export const CONTENT = resolve(ROOT, CONFIG.paths.content);
export const BUILT = resolve(ROOT, CONFIG.paths.built);
export const SEO = resolve(ROOT, "seo");
export const REPO = resolve(ROOT, "..");
export const ORIGIN = SITE_ORIGIN;
