export const HOUSE_LIMIT = 10;
export const POLICY_VERSION = 1;
export const MIGRATION = "migrate";

export type Scope = { path: string; key: string; deep: boolean };
export type Group = { id: string; scopes: Scope[]; frozen: number; opener: string; day: number };
export type Entry = { group: string; identity: string; url: string; day: number };
export type Evidence = { indexed: number; seen: number; start: number; end: number; captured: boolean };
export type Approval = { group: string; scopes: string[]; size: number; previous: number; day: number; named: boolean; evidence: Evidence; version: number };
export type State = { groups: Group[]; entries: Entry[]; articles: string[]; approvals: Approval[] };
export type PageRecord = { kind: "missing" } | { kind: "corrupt" } | { kind: "present"; state: State };
export type Page = { url: string; sources: string[] };
export type Request = { today: number; published: string[]; pages: Page[]; twins: [one: string, other: string][]; recording: boolean; earlier: Group[] | null };
export type Rule = "StateReadable" | "GroupsSound" | "GroupsOpened" | "LedgerSound" | "InventoryKept" | "FrozenSound" | "ApprovalsSound" | "PagesGrouped" | "OneLivePage" | "TwinsTogether" | "FoldersApproved" | "WithinAuthorized" | "Recorded";
export type Refusal = { rule: Rule; at: number };
export type OpeningFault = "unnamed" | "future" | "sized" | "claimed" | "changed" | "frozen";
export type ApprovalFault = "group" | "version" | "owner" | "size" | "previous" | "early" | "future" | "source" | "indexed" | "seen" | "period" | "stale" | "scope";

const covers = (scope: Scope, url: string): boolean => url.startsWith(scope.path) && (scope.deep || !url.slice(scope.path.length, url.length - 1).includes("/"));
const reach = (scopes: Scope[], url: string): number => Math.max(-1, ...scopes.filter((s) => covers(s, url)).map((s) => s.path.length));

export function groupAt(groups: Group[], url: string): string {
  let id = "", best = -1;
  for (const group of groups) {
    const length = reach(group.scopes, url);
    if (length > best) { best = length; id = group.id; }
  }
  return id;
}

const knownIn = (entries: Entry[]): Map<string, string> => {
  const known = new Map<string, string>();
  for (const e of entries) if (!known.has(e.url)) known.set(e.url, e.identity);
  return known;
};

export const lineOf = (e: Entry): string => JSON.stringify([e.group, e.identity, e.url]);

export function candidates(state: State, { pages, today }: Pick<Request, "pages" | "today">): Entry[] {
  const days = new Map(state.entries.toReversed().map((e) => [lineOf(e), e.day]));
  const known = knownIn(state.entries), live = new Set(pages.map((p) => p.url));
  return pages.map(({ url, sources }) => {
    const from = sources.find((s) => !live.has(s) && known.has(s));
    const made = { group: groupAt(state.groups, url), identity: known.get(url) ?? (from === undefined ? url : known.get(from)!), url, day: today };
    return { ...made, day: days.get(lineOf(made)) ?? today };
  });
}

export function populations(entries: Entry[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const e of entries) {
    if (!out.has(e.group)) out.set(e.group, new Set());
    out.get(e.group)!.add(e.identity);
  }
  return out;
}

export const cohort = (entries: Entry[], group: string, day: number): number => new Set(entries.filter((e) => e.group === group && e.day <= day).map((e) => e.identity)).size;

export function authorized(group: Group, approvals: Approval[], limit = HOUSE_LIMIT): number {
  return approvals.findLast((a) => a.group === group.id)?.size ?? Math.max(group.frozen, limit);
}

export function outsideApproval(state: State, next: Entry[]): number[] {
  const named = new Map(state.approvals.map((a) => [a.group, a.scopes]));
  const inside = (group: string, url: string) => state.groups.some((g) => g.id === group && g.scopes.some((s) => named.get(group)!.includes(s.path) && covers(s, url)));
  const place = (e: Entry) => JSON.stringify([e.group, e.identity]);
  const from = new Set(state.entries.filter((e) => named.has(e.group) && inside(e.group, e.url)).map(place));
  return next.flatMap((e, i) => (named.has(e.group) && !inside(e.group, e.url) && !from.has(place(e)) ? [i] : []));
}

export function approvalFaults(state: State, at: number, today: number, limit = HOUSE_LIMIT): ApprovalFault[] {
  const a = state.approvals[at], earlier = state.approvals.slice(0, at);
  const group = state.groups.find((g) => g.id === a.group);
  if (!group) return ["group"];
  const allowed = authorized(group, earlier, limit);
  const before = earlier.findLast((e) => e.group === a.group)?.day;
  const { indexed, seen, start, end, captured } = a.evidence;
  const faults: [ApprovalFault, boolean][] = [
    ["version", a.version !== POLICY_VERSION],
    ["owner", !a.named],
    ["size", a.size <= allowed],
    ["previous", a.previous > allowed],
    ["early", a.previous > cohort(state.entries, a.group, start)],
    ["future", a.day > today],
    ["source", !captured],
    ["indexed", indexed < 0 || indexed > a.previous],
    ["seen", seen < 1 || seen > a.previous],
    ["period", start > end || end > a.day],
    ["stale", before !== undefined && end <= before],
    ["scope", !a.scopes.length || a.scopes.some((path) => !group.scopes.some((s) => s.path === path))],
  ];
  return faults.filter(([, broken]) => broken).map(([name]) => name);
}

export function openingFault(group: Group, today: number, earlier: Group[] | null): OpeningFault | null {
  if (!group.opener) return "unnamed";
  if (group.day > today) return "future";
  if (group.frozen !== 0 && group.opener !== MIGRATION) return "sized";
  if (!earlier) return null;
  const had = earlier.filter((e) => e.id === group.id);
  if (group.opener === MIGRATION && !had.length) return "claimed";
  if (had.some((e) => e.opener !== group.opener || e.day !== group.day)) return "changed";
  return had.some((e) => e.frozen !== group.frozen) ? "frozen" : null;
}

const pathSound = (path: string): boolean => path.startsWith("/") && path.endsWith("/");

export function decide(record: PageRecord, request: Request, limit = HOUSE_LIMIT): Refusal | null {
  if (record.kind !== "present") return { rule: "StateReadable", at: 0 };
  const { state } = record;
  const known = knownIn(state.entries);
  const next = candidates(state, request), after = populations([...state.entries, ...next]);
  const ids = new Set(state.groups.map((g) => g.id)), articles = new Set(state.articles);
  const live = new Set(request.pages.map((p) => p.url));
  const firstUrl = new Map<string, number>(), firstIdentity = new Map<string, number>();
  next.forEach((e, i) => {
    if (!firstUrl.has(e.url)) firstUrl.set(e.url, i);
    if (!firstIdentity.has(e.identity)) firstIdentity.set(e.identity, i);
  });
  const recorded = new Set(state.entries.map(lineOf));
  const apart = (a: Group, b: Group) => a.id !== b.id && a.scopes.every((s) => b.scopes.every((t) => s.path !== t.path && s.key !== t.key));
  const rules: [Rule, number][] = [
    ["GroupsSound", state.groups.findIndex((g, i) => !g.id || !g.scopes.length || !g.scopes.every((s) => pathSound(s.path)) || !state.groups.slice(0, i).every((other) => apart(g, other)))],
    ["GroupsOpened", state.groups.findIndex((g) => openingFault(g, request.today, request.earlier) !== null)],
    ["LedgerSound", state.entries.findIndex((e) => !ids.has(e.group) || known.get(e.url) !== e.identity || known.get(e.identity) !== e.identity || e.day > request.today)],
    ["InventoryKept", request.published.findIndex((url) => !articles.has(url) && !known.has(url))],
    ["FrozenSound", state.groups.findIndex((g) => g.frozen < 0 || g.frozen > cohort(state.entries, g.id, g.day))],
    ["ApprovalsSound", state.approvals.findIndex((_, i) => approvalFaults(state, i, request.today, limit).length > 0)],
    ["PagesGrouped", request.pages.findIndex((p) => !state.groups.some((g) => reach(g.scopes, p.url) >= 0))],
    ["OneLivePage", next.findIndex((e, i) => firstUrl.get(e.url) !== i || firstIdentity.get(e.identity) !== i)],
    ["TwinsTogether", request.twins.findIndex(([one, other]) => live.has(one) && live.has(other) && groupAt(state.groups, one) !== groupAt(state.groups, other))],
    ["FoldersApproved", outsideApproval(state, next)[0] ?? -1],
    ["WithinAuthorized", state.groups.findIndex((g) => (after.get(g.id)?.size ?? 0) > authorized(g, state.approvals, limit))],
    ["Recorded", request.recording ? -1 : next.findIndex((e) => !recorded.has(lineOf(e)))],
  ];
  const broken = rules.find(([, at]) => at !== -1);
  return broken ? { rule: broken[0], at: broken[1] } : null;
}
