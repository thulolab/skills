export const SEARCH = ["Googlebot", "Bingbot", "Applebot"];
export const WELCOME = [...SEARCH, "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "CCBot"];
export const TRAINING = ["Amazonbot", "Applebot-Extended", "Bytespider", "CCBot", "ClaudeBot", "Google-Extended", "GPTBot", "meta-externalagent"];
export const BING_TRAINING = "__usage_ai-training";

const WITHOUT_REQUESTS = ["Google-Extended", "Applebot-Extended", BING_TRAINING];
export const sendsRequests = (name) => !WITHOUT_REQUESTS.includes(name);
export const agentOf = (name) => `Mozilla/5.0 (compatible; ${name}/1.0; site-verify asking under this name)`;

export const robotsGroups = (text) => {
  const groups = [];
  let current = null;
  let readingAgents = false;
  for (const raw of text.replace(/^\ufeff/, "").split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    const at = line.indexOf(":");
    if (at < 0) continue;
    const key = line.slice(0, at).trim().toLowerCase();
    const value = line.slice(at + 1).trim();
    if (key === "user-agent") {
      if (!readingAgents) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(value.split("/")[0].trim().toLowerCase());
      readingAgents = true;
    } else if (key === "allow" || key === "disallow") {
      readingAgents = false;
      if (current && value) current.rules.push({ allow: key === "allow", value });
    }
  }
  return groups;
};

const sameEscapes = (text) => text.replace(/[^\x00-\x7f]+/g, encodeURIComponent).replace(/%[0-9a-f]{2}/gi, (code) => code.toUpperCase());

const covers = (pattern, path) => {
  const ends = pattern.endsWith("$");
  const parts = sameEscapes(ends ? pattern.slice(0, -1) : pattern).split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${parts.join(".*")}${ends ? "$" : ""}`).test(path);
};

export const mayFetch = (groups, name, url) => {
  const named = groups.filter((group) => group.agents.includes(name.toLowerCase()));
  const chosen = named.length ? named : groups.filter((group) => group.agents.includes("*"));
  const { pathname, search } = new URL(url);
  const matching = chosen.flatMap((group) => group.rules).filter((rule) => covers(rule.value, sameEscapes(pathname + search)));
  const longest = Math.max(0, ...matching.map((rule) => rule.value.length));
  return !matching.length || matching.some((rule) => rule.allow && rule.value.length === longest);
};
