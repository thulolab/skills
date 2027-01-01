import { CONFIG } from "../../../site/lib/site-config.ts";

export const SEARCH = ["Googlebot", "Bingbot", "Applebot"];
export const WELCOME = [...SEARCH, "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "CCBot"];
export const TRAINING = ["Amazonbot", "Applebot-Extended", "Bytespider", "CCBot", "ClaudeBot", "Google-Extended", "GPTBot", "meta-externalagent"];
export const KNOWN = [...new Set([...WELCOME, ...TRAINING])];

const { training, blocked } = CONFIG.crawlers;
export const policyFaults: string[] = [
  ...(["", "declined"].includes(training) ? [] : ['crawlers.training must be "declined" or empty.']),
  ...blocked.filter((name) => !KNOWN.includes(name)).map((name) => `crawlers.blocked names ${name}, which is not one of ${KNOWN.join(", ")}.`),
  ...blocked.filter((name) => SEARCH.includes(name)).map((name) => `crawlers.blocked names ${name}, which is a search crawler. To keep a page out of search, hide it in noindexPages.`),
];
export const REFUSED = new Set([...(training === "declined" ? TRAINING : []), ...blocked].filter((name) => KNOWN.includes(name) && !SEARCH.includes(name)));
const refusedAgents = new Set([...REFUSED].map((name) => name.toLowerCase()));
export const isRefused = (agent: string): boolean => refusedAgents.has(agent.split("/")[0].trim().toLowerCase());
