import { resolve } from "node:path";
import { ORIGIN as SITE_ORIGIN } from "./site-config.ts";

export const ROOT = resolve(process.cwd());
export const PUBLIC = resolve(ROOT, "public");
export const CONTENT = resolve(ROOT, "content");
export const SEO = resolve(ROOT, "seo");
export const REPO = resolve(ROOT, "..");
export const ORIGIN = SITE_ORIGIN;
