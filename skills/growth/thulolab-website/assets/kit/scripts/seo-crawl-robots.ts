import { split } from "./seo-crawl-urls.ts";

const unquote = (s: string) => s.replace(/(?:%[0-9a-fA-F]{2})+/g, (m) => { try { return decodeURIComponent(m); } catch { return m; } });
const quote = (s: string) => encodeURIComponent(s).replace(/%2F/g, "/").replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const normalize = (s: string) => quote(unquote(s));

function partition(s: string, sep: string): [string, string, string] {
  const i = s.indexOf(sep);
  return i < 0 ? [s, "", ""] : [s.slice(0, i), sep, s.slice(i + 1)];
}

function normalizeUri(url: string): string {
  let [path, sep, query] = partition(url, "?");
  path = normalize(path);
  if (sep) path += "?" + query.replace(/[^=&]+/g, normalize);
  return path;
}

function normalizePattern(url: string): string {
  let [path, sep, query] = partition(url, "?");
  path = path.replace(/[^*$]+/g, normalize);
  if (sep) path += "?" + query.replace(/[^=&*$]+/g, normalize);
  return path;
}

const reEscape = (s: string) => s.replace(/[.*+?^${}()|[\]\\\-]/g, "\\$&");

function patternRegex(path: string, fullmatch: boolean): RegExp {
  const parts = path.split("*").map(reEscape);
  for (let i = 1; i < parts.length - 1; i++) parts[i] = "(?=(.*?" + parts[i] + "))\\" + i;
  parts[parts.length - 1] = ".*" + parts[parts.length - 1];
  return new RegExp("^(?:" + parts.join("") + ")" + (fullmatch ? "$" : ""), "s");
}

class Rule {
  allowance: boolean;
  path: string;
  fullmatch: boolean;
  matcher: RegExp | null = null;

  constructor(path: string, allowance: boolean) {
    if (path === "" && !allowance) allowance = true;
    path = path.replace(/\*{2,}/g, "*").replace(/\$[$*]+/g, "$");
    path = normalizePattern(path);
    this.fullmatch = path.endsWith("$");
    path = path.replace(/\$+$/, "");
    if (path.includes("$")) throw new Error("$ not at the end of path");
    if (path.includes("*")) this.matcher = patternRegex(path, this.fullmatch);
    this.path = path;
    this.allowance = allowance;
  }

  appliesTo(filename: string): number {
    if (this.matcher) {
      const m = this.matcher.exec(filename);
      return m ? m[0].length + 1 : 0;
    }
    if (this.fullmatch) return filename === this.path ? this.path.length + 1 : 0;
    return filename.startsWith(this.path) ? this.path.length + 1 : 0;
  }
}

type Entry = { agents: string[]; rules: Rule[] };

function appliesTo(entry: Entry, agent: string): boolean {
  const name = agent.split("/")[0].toLowerCase();
  return entry.agents.some((a) => a !== "*" && name.includes(a.toLowerCase()));
}

function allowance(entry: Entry, filename: string): boolean {
  let best = -1;
  let result = true;
  for (const rule of entry.rules) {
    const m = rule.appliesTo(filename);
    if (m) {
      if (m > best) { best = m; result = rule.allowance; }
      else if (m === best && !result) result = rule.allowance;
    }
  }
  return result;
}

export class Robots {
  groups = new Map<string, Entry>();

  constructor(lines: string[]) {
    let state = 0;
    let entry: Entry = { agents: [], rules: [] };
    for (let line of lines) {
      const hash = line.indexOf("#");
      if (hash >= 0) line = line.slice(0, hash);
      line = line.trim();
      if (!line) continue;
      const colon = line.indexOf(":");
      if (colon < 0) continue;
      const field = line.slice(0, colon).trim().toLowerCase();
      const value = line.slice(colon + 1).trim();
      if (field === "user-agent") {
        if (state === 2) { this.add(entry); entry = { agents: [], rules: [] }; }
        entry.agents.push(value);
        state = 1;
      } else if (field === "disallow" || field === "allow") {
        if (state !== 0) {
          state = 2;
          try { entry.rules.push(new Rule(value, field === "allow")); } catch { /* a malformed rule is skipped */ }
        }
      } else if ((field === "crawl-delay" || field === "request-rate") && state !== 0) {
        state = 2;
      }
    }
    if (state !== 0) this.add(entry);
  }

  private add(entry: Entry) {
    for (const raw of entry.agents) {
      const agent = raw.toLowerCase();
      const known = this.groups.get(agent);
      this.groups.set(agent, known ? {
        agents: known.agents.filter((a) => entry.agents.includes(a)),
        rules: [...known.rules, ...entry.rules],
      } : entry);
    }
  }

  canFetch(agent: string, url: string): boolean {
    const [, , path, query] = split(url);
    let target = normalizeUri(path + (query ? "?" + query : ""));
    if (!target) target = "/";
    if (target === "/robots.txt") return true;
    let found = this.groups.get(agent.toLowerCase());
    if (!found) for (const e of this.groups.values()) if (appliesTo(e, agent)) { found = e; break; }
    found ??= this.groups.get("*");
    return found ? allowance(found, target) : true;
  }
}
