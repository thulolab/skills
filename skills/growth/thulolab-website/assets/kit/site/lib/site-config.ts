import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import config from "../../site.config.json" with { type: "json" };

export type ExternalRun = [name: string, script: string, args: string[]];

export type SiteConfig = {
  name: string;
  worker: string;
  homeTypes: Record<string, string[]>;
  origin: string;
  envPrefix: string;
  languages: Record<string, string>;
  allowedHosts: string[];
  workerPaths: string[];
  knownRoutes: string[];
  brandWords: string[];
  share: { og: [number, number] };
  build: { inputDirs: string[]; repoFiles: string[]; envInputs: string[] };
  tests: { dirs: string[]; repoDirs: string[] };
  staged: { repoPaths: string[]; checks: [script: string, args: string[]][] };
  gate: { external: ExternalRun[] };
  pageChecks: string[];
  messages: { linkAdvice: string; outsideLinks: string };
  editorial: { guideWords: number; referenceWords: number; referenceSections: string[]; referenceName: string; quoteShortcode: string };
};

const override = process.env.SITE_CONFIG_FILE;
export const CONFIG: SiteConfig = (override ? JSON.parse(readFileSync(override, "utf8")) : config) as SiteConfig;
export const ORIGIN = CONFIG.origin;
export const HOST = new URL(ORIGIN).host;
export const envName = (name: string): string => CONFIG.envPrefix + "_" + name;
export const siteEnv = (name: string): string | undefined => process.env[envName(name)];
export const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const ORIGIN_PATTERN = escapeRegExp(ORIGIN);
export const OTHER_LANGS = Object.keys(CONFIG.languages).filter((l) => l !== "en");
export const ALLOWED_HOSTS_LIST = CONFIG.allowedHosts;
export const ALLOWED_HOSTS = new RegExp("^https://(" + [HOST, ...CONFIG.allowedHosts].map(escapeRegExp).join("|") + ")/");
export const WORKER_PATHS = new RegExp("^(" + CONFIG.workerPaths.map(escapeRegExp).join("|") + ")$");
export const cacheDir = (): string => siteEnv("CACHE") ?? join(tmpdir(), CONFIG.name + "-cache");
