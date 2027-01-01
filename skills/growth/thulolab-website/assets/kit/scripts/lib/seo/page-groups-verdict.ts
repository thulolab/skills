import { type SiteCtx } from "./context.ts";
import { approvalFaults, authorized, candidates, decide, groupAt, HOUSE_LIMIT, openingFault, outsideApproval, POLICY_VERSION, populations, type ApprovalFault, type Group, type OpeningFault, type Refusal, type Request } from "./page-groups.ts";
import { articleDays } from "./article-days.ts";
import { ARTICLES, GROUPS_FILE, LEDGER_FILE, loadRecord, MIGRATE, realDay, requestOf, stripLanguage, type Loaded } from "./page-groups-record.ts";

export type Hit = [where: string, message: string];
export type Judged = { hits: Hit[]; loaded: Loaded; request: Request };

const RESTORE = " Restore both " + GROUPS_FILE + " and " + LEDGER_FILE + " from git.";
export const FAULTS: Record<ApprovalFault, string> = {
  group: "names a group that is not listed",
  version: "was made under another policyVersion, this kit reads " + POLICY_VERSION,
  owner: "has nobody in approvedBy",
  size: "does not raise the size the group already had",
  previous: "has a previousSize above what the group was allowed then",
  early: "starts its evidence before the pages it speaks for were recorded",
  future: "has a date that has not come",
  source: "names no evidence file that is in this site as it was on the day of the yes",
  indexed: "has an indexed count that does not fit previousSize",
  seen: "needs withImpressions between 1 and previousSize: people have to see the earlier pages first",
  period: "has a period that is the wrong way round or ends after the approval",
  stale: "repeats evidence from before the last approval",
  scope: "lists a folder its group does not have",
};

const OPENINGS: Record<Exclude<OpeningFault, "sized" | "changed" | "frozen">, string> = {
  unnamed: "is new and nobody is named for it",
  future: "was opened on a day that has not come",
  claimed: "claims to come from the migration, and the earlier record does not have it",
};
export const OPEN = "node scripts/page-groups.ts open";

const some = (list: string[], n = 3): string => list.slice(0, n).join(", ") + (list.length > n ? " and " + (list.length - n) + " more" : "");
const folderOf = (url: string): string => url.replace(/[^/]+\/$/, "");

export function groupAbove(groups: Group[], group: Group): [folder: string, above: string][] {
  const others = groups.filter((g) => g.id !== group.id);
  return group.scopes.flatMap(({ path }): [string, string][] => { const above = groupAt(others, path); return above ? [[path, above]] : []; });
}

export function openingHits(groups: Group[], today: number, earlier: Group[] | null): Hit[] {
  return groups.flatMap((group): Hit[] => {
    const fault = openingFault(group, today, earlier);
    if (!fault) return [];
    if (fault === "sized") return [[GROUPS_FILE, "the group " + group.id + " has a frozen size, and only a group from " + MIGRATE + " has one. Set it to 0."]];
    if (fault === "changed") return [[GROUPS_FILE, "changed who opened " + group.id + " or when. Restore it from git."]];
    if (fault === "frozen") return [[GROUPS_FILE, "changed the frozen size of " + group.id + ". Restore it from git. A larger total needs node scripts/page-groups.ts approve."]];
    const inside = groupAbove(groups, group).map(([folder, above]) => " " + folder + " belongs to the group " + above + " above it until somebody opens it apart.").join("");
    return [[GROUPS_FILE, "the group " + group.id + " " + OPENINGS[fault] + "." + inside + " Take it out of the file, ask the owner, then run " + OPEN + ' --group ' + group.id + " --folder " + group.scopes.map((s) => s.path).join(" --folder ") + ' --by "<owner>".']];
  });
}

function explain({ rule, at }: Refusal, { record, problem }: Loaded, request: Request): Hit[] {
  if (record.kind !== "present") {
    if (problem === "missing") return [[GROUPS_FILE, "is missing, so nothing says how many pages each group may have. Run " + MIGRATE + " and commit what it writes."]];
    if (problem === "old") return [[GROUPS_FILE, "holds the older list of folders and reasons, which no longer allows anything. Run " + MIGRATE + " and commit what it writes."]];
    return [[GROUPS_FILE, "cannot be used: " + problem + "." + RESTORE]];
  }
  const { state } = record, { pages } = request;
  const next = candidates(state, request);
  switch (rule) {
    case "GroupsSound": return [[GROUPS_FILE, "the group " + state.groups[at].id + " has a folder that another group already has, perhaps in another language. Each folder and its translations belong to one group."]];
    case "GroupsOpened": return openingHits(state.groups, request.today, request.earlier);
    case "LedgerSound": return [[LEDGER_FILE, "the line for " + state.entries[at].url + (state.entries[at].day > request.today ? " was recorded on a day that has not come." : " does not fit the rest.") + RESTORE]];
    case "InventoryKept": return [[LEDGER_FILE, "has no line for " + request.published[at] + ", which seo/published-urls.txt lists, so the count is too low." + RESTORE]];
    case "FrozenSound": return [[GROUPS_FILE, "the group " + state.groups[at].id + " has a frozen size above the pages ever released. Only " + MIGRATE + " sets it." + RESTORE]];
    case "ApprovalsSound": return [[GROUPS_FILE, "approval " + (at + 1) + " for " + state.approvals[at].group + " " + approvalFaults(state, at, request.today).map((f) => FAULTS[f]).join("; it ") + "."]];
    case "PagesGrouped": {
      const open = new Map<string, number>();
      for (const p of pages) if (groupAt(state.groups, p.url) === "") open.set(folderOf(p.url), (open.get(folderOf(p.url)) ?? 0) + 1);
      return [...open].sort().map(([folder, n]) => {
        const owner = groupAt(state.groups, stripLanguage(folder));
        return [folder, n + " pages belong to no group. " + (folder !== stripLanguage(folder) && owner ? "Add this folder to the scope of " + owner + ", whose pages it translates, in " : "Ask the owner and open a group for this folder with " + OPEN + " --group <name> --folder " + folder + ' --by "<owner>", or add it to the scope of the group it grew out of, in ') + GROUPS_FILE + ". A new group starts with " + HOUSE_LIMIT + " pages. An approval does not cover a folder added later."];
      });
    }
    case "OneLivePage": return [[next[at].url, "takes the place of " + next[at].identity + ", and another live page already does. One earlier page leads to one new page."]];
    case "TwinsTogether": {
      const [one, other] = request.twins[at];
      return [[other, "is a translation of " + one + " and sits in another group. Put both folders in one scope in " + GROUPS_FILE + "."]];
    }
    case "FoldersApproved": {
      const open = outsideApproval(state, next).map((i) => next[i]);
      return [...new Set(open.map((e) => e.group))].map((id) => {
        const own = open.filter((e) => e.group === id), folders = [...new Set(own.map((e) => folderOf(e.url)))].sort();
        return [id, "has " + own.length + " pages in " + some(folders) + ", and its approval names only " + state.approvals.findLast((a) => a.group === id)!.scopes.join(" ") + ". A yes does not cover a folder added later. Ask the owner and open a group for them with " + OPEN + ", or ask for a new approval with numbers from after the last one."];
      });
    }
    case "WithinAuthorized": {
      const after = populations([...state.entries, ...next]), before = populations(state.entries);
      return state.groups.filter((g) => (after.get(g.id)?.size ?? 0) > authorized(g, state.approvals)).map((g) => {
        const had = before.get(g.id)?.size ?? 0;
        return [g.id, "would have " + after.get(g.id)!.size + " pages ever released, translations included, and may have " + authorized(g, state.approvals) + " (" + had + " recorded). Removing or renaming pages frees no room. Publish fewer, or wait until Search Console shows people seeing the earlier ones, ask the owner, then run node scripts/page-groups.ts approve."];
      });
    }
    case "Recorded": {
      const kept = new Set(state.entries.map((e) => e.group + "\t" + e.url));
      const open = next.filter((e) => !kept.has(e.group + "\t" + e.url)).map((e) => e.url);
      return [[LEDGER_FILE, "does not have " + some(open) + ". Run node scripts/check-seo.ts --write-urls and commit what it writes."]];
    }
    case "StateReadable": return [[GROUPS_FILE, "cannot be used." + RESTORE]];
  }
}

export function judgeWith(loaded: Loaded, request: Request): Hit[] {
  const refusal = decide(loaded.record, request);
  return refusal ? explain(refusal, loaded, request) : [];
}

export function judge(c: SiteCtx, recording: boolean): Judged {
  const loaded = loadRecord(c.web), request = requestOf(c, recording);
  return { hits: judgeWith(loaded, request), loaded, request };
}

export function lostRecords(before: { groups: string; ledger: string }, after: { groups: string; ledger: string }, today = realDay()): string[] {
  const lines = (text: string) => text.split("\n").filter(Boolean), ahead = new Set([...articleDays(before.ledger)].filter(([, day]) => day > today).map((line) => [ARTICLES, ...line].join("\t")));
  const kept = new Set([...lines(after.ledger), ...ahead]), old = JSON.parse(before.groups), now = JSON.parse(after.groups);
  const out = lines(before.ledger).filter((line) => !kept.has(line)).map((line) => LEDGER_FILE + " lost " + line.replaceAll("\t", " "));
  if (JSON.stringify(now.started) !== JSON.stringify(old.started)) out.push(GROUPS_FILE + " changed what it says about the start of the record");
  for (const id of Object.keys(old.groups)) if (!now.groups?.[id]) out.push(GROUPS_FILE + " lost the group " + id);
  old.approvals.forEach((a: unknown, i: number) => { if (JSON.stringify(now.approvals?.[i]) !== JSON.stringify(a)) out.push(GROUPS_FILE + " changed or dropped approval " + (i + 1)); });
  return out;
}
