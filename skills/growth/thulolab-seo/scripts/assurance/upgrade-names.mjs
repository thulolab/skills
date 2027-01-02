import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../scorecard/config.mjs";
import { statePath } from "../scorecard/store.mjs";
import { readJson } from "../scorecard/util.mjs";

const isStored = (file) => /\.json(\.gz)?$/.test(file);
const inUse = (home) => existsSync(join(home, "history.json")) || ["runs", "audits"].some((name) => existsSync(join(home, name)) && readdirSync(join(home, name)).some(isStored));

export function namesOf(site, domain) {
  const config = existsSync(join(site, "seo/scorecard.config.json")) ? loadConfig(site) : null, kit = join(site, "site.config.json");
  const origin = (existsSync(kit) ? readJson(kit).origin : null) ?? config?.config.origins[0];
  const home = statePath(config?.config.site ?? `site-${createHash("sha256").update(site).digest("hex").slice(0, 12)}`);
  return { config, domain: domain ?? (origin ? new URL(origin).hostname : null), name: config?.config.site ?? null, home, used: inUse(home), work: join(home, "upgrade") };
}
