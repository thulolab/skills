#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { HOST, OTHER_LANGS } from "../site/lib/site-config.ts";
import { websiteRoot } from "./lib/data-files.ts";
import { seoScript } from "./lib/seo-skill.mjs";
import { loadContext, type SiteCtx } from "./lib/seo/context.ts";
import { approvalFaults, authorized, HOUSE_LIMIT, MIGRATION, populations, type Entry, type Request } from "./lib/seo/page-groups.ts";
import { lostSince } from "./lib/seo/page-groups-kept.ts";
import { approvalOf, certificateDay, dayNumber, digestOf, GROUPS_FILE, groupsAt, groupsText, isSource, lastCommit, LEDGER_FILE, loadRecord, pageKey, realDay, replaceFile, stateOf, type ApprovalRecord, type GroupsFile } from "./lib/seo/page-groups-record.ts";
import { articleSummary, liveKeys, startRecord, startSummary } from "./lib/seo/page-groups-start.ts";
import { FAULTS, groupAbove, judge, judgeWith } from "./lib/seo/page-groups-verdict.ts";

const web = websiteRoot();
const at = (file: string) => resolve(web, file);
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const USAGE = `usage: node scripts/page-groups.ts check [--certify]
       node scripts/page-groups.ts migrate [--dry-run] [--live <sitemap.xml or a list of addresses>]
       node scripts/page-groups.ts open --group <name> --folder <folder> [--folder <folder>] --by <owner> [--dry-run]
       node scripts/page-groups.ts approve --group <name> --size <new total> --by <owner> --indexed <n> --with-impressions <n> --from <date> --to <date> --source <file in this site> [--dry-run]`;

const { values: o, positionals: [command] } = parseArgs({ allowPositionals: true, options: {
  "dry-run": { type: "boolean" }, certify: { type: "boolean" }, folder: { type: "string", multiple: true }, live: { type: "string" }, group: { type: "string" }, size: { type: "string" }, by: { type: "string" }, indexed: { type: "string" },
  "with-impressions": { type: "string" }, from: { type: "string" }, to: { type: "string" }, source: { type: "string" },
} });

const fail = (lines: string[], code = 1): number => { for (const line of lines) console.error("FAIL: " + line); return code; };
const built = (): SiteCtx | null => { const c = loadContext(); return c.docs.size ? c : null; };
const NO_BUILD = "no built pages. Run node scripts/build.mjs first.";

function certify({ published, pages, twins }: Request): number {
  const day = certificateDay(), bundle = at("seo/page-groups");
  mkdirSync(bundle, { recursive: true });
  replaceFile(resolve(bundle, "group-pages.json"), json({ day, languages: OTHER_LANGS, published, pages, twins, earlier: groupsText(lastCommit()) }));
  const answer = spawnSync(process.execPath, [seoScript("certify.mjs"), "issue", "--kind", "page-groups", "--bundle", bundle, "--site", HOST, "--run", day, "--as-of", day], { encoding: "utf8" });
  process.stdout.write(answer.stdout ?? "");
  process.stderr.write(answer.stderr ?? "");
  return answer.status ?? 1;
}

function check(): number {
  const c = built();
  if (!c) return fail([NO_BUILD]);
  const { hits, loaded, request } = judge(c, false);
  if (hits.length) return fail(hits.map(([where, message]) => where + ": " + message));
  const then = lastCommit(), lost = then ? lostSince(then) : [];
  if (lost.length) return fail([...lost, "the last commit holds these records, and they only grow. Restore them from git. A larger total needs node scripts/page-groups.ts approve."]);
  if (!then) console.log("NOT CHECKED: whether a recorded approval was changed, because git has no commit to compare with");
  const state = loaded.record.kind === "present" ? loaded.record.state : null;
  console.log("page groups ok: " + request.pages.length + " pages in " + state!.groups.length + " groups, every one recorded and within its limit");
  return o.certify ? certify(request) : 0;
}

function migrate(): number {
  const { record, problem } = loadRecord(web);
  if (record.kind === "present") { console.log(GROUPS_FILE + " is already in use. Nothing to do."); return 0; }
  if (record.kind === "corrupt") return fail([problem + ". Restore " + GROUPS_FILE + " and " + LEDGER_FILE + " from git."]);
  const past = spawnSync("git", ["log", "-1", "--format=%h", "--", LEDGER_FILE], { cwd: web, encoding: "utf8" }).stdout?.trim();
  if (past) return fail([LEDGER_FILE + " existed at commit " + past + ". Starting again would forget what was counted. Restore it and " + GROUPS_FILE + " from git."]);
  const c = built();
  if (!c) return fail([NO_BUILD]);
  const start = startRecord(c, certificateDay(), o.live ? { keys: liveKeys(resolve(o.live)), from: o.live } : null, problem === "old" ? JSON.parse(readFileSync(at(GROUPS_FILE), "utf8")) : undefined);
  console.log((o["dry-run"] ? "would start" : "starting") + " with " + start.published.length + " released pages:");
  for (const line of [...startSummary(start.file), ...articleSummary(start)]) console.log(line);
  if (start.hits.length) return fail([...start.hits.map(([where, message]) => where + ": " + message), "nothing was written. If these pages are live already, save the live sitemap and add --live <file>. If they are new, build without them, run this again, then publish them in steps."]);
  if (o["dry-run"]) { console.log("nothing was written"); return 0; }
  replaceFile(at(LEDGER_FILE), start.ledger);
  replaceFile(at(GROUPS_FILE), json(start.file));
  console.log("wrote " + GROUPS_FILE + " and " + LEDGER_FILE + ". Read the folders of each group, then commit both.");
  return 0;
}

function open(): number {
  if (!o.group || !o.folder?.length || o.by === undefined) { console.error(USAGE); return 2; }
  if (!o.by.trim()) return fail(["nobody is named. The owner who wants this group goes in --by."]);
  if (o.by.trim().toLowerCase() === MIGRATION) return fail([o.by + " is not a person. Name the owner who wants this group."]);
  const { record, problem, file } = loadRecord(web);
  if (record.kind !== "present" || !file) return fail([GROUPS_FILE + " cannot be used: " + problem]);
  if (Object.hasOwn(file.groups, o.group)) return fail(["there is already a group " + o.group + "."]);
  const scope = [...new Set(o.folder.map(pageKey))], day = certificateDay();
  const next: GroupsFile = { ...file, groups: { ...file.groups, [o.group]: { scope, frozen: 0, openedBy: o.by.trim(), openedAt: day } } };
  const state = stateOf(next, readFileSync(at(LEDGER_FILE), "utf8"), web);
  const hits = judgeWith({ record: { kind: "present", state }, problem: "", file: next }, { today: dayNumber(realDay(), "today"), published: [], pages: [], twins: [], recording: true, earlier: groupsAt(lastCommit()) });
  if (hits.length) return fail(hits.map(([where, message]) => where + ": " + message));
  for (const [folder, above] of groupAbove(state.groups, state.groups.at(-1)!)) console.log(folder + " belonged to the group " + above + " above it. Pages already counted there stay counted there too.");
  console.log(o.group + ": opened by " + o.by.trim() + " for " + scope.join(" ") + ", may have " + HOUSE_LIMIT + " pages" + (o["dry-run"] ? " (nothing was written)" : ""));
  if (!o["dry-run"]) replaceFile(at(GROUPS_FILE), json(next));
  return 0;
}

function lastRecorded(entries: Entry[], group: string): string {
  const first = new Map<string, number>();
  for (const e of entries) if (e.group === group) first.set(e.identity, Math.min(e.day, first.get(e.identity) ?? e.day));
  return new Date(Math.max(...first.values()) * 86_400_000).toISOString().slice(0, 10);
}

function approve(): number {
  const wanted = ["group", "size", "by", "indexed", "with-impressions", "from", "to", "source"] as const;
  if (wanted.some((name) => !o[name])) { console.error(USAGE); return 2; }
  if ([o.size, o.indexed, o["with-impressions"]].some((count) => !/^\d+$/.test(count!))) { console.error("FAIL: --size, --indexed and --with-impressions are counts in plain digits, such as 25"); return 2; }
  const { record, problem, file } = loadRecord(web);
  if (record.kind !== "present" || !file) return fail([GROUPS_FILE + " cannot be used: " + problem]);
  const { state } = record, group = state.groups.find((g) => g.id === o.group);
  if (!group) return fail(["there is no group " + o.group + ". Groups: " + state.groups.map((g) => g.id).join(", ")]);
  const made: ApprovalRecord = {
    group: group.id, scope: file.groups[group.id].scope, approvedSize: Number(o.size), previousSize: populations(state.entries).get(group.id)?.size ?? 0, approvedAt: certificateDay(), approvedBy: o.by!,
    evidence: { indexed: Number(o.indexed), withImpressions: Number(o["with-impressions"]), from: o.from!, to: o.to!, source: o.source!, sha256: isSource(web, o.source!) ? digestOf(web, o.source!) : "" }, policyVersion: 1,
  };
  const next = { ...state, approvals: [...state.approvals, approvalOf(made, state.approvals.length, web)] };
  const faults = approvalFaults(next, state.approvals.length, dayNumber(realDay(), "today"));
  if (faults.length) return fail(faults.map((f) => "this approval " + FAULTS[f] + (f === "early" ? ". The last of them was recorded on " + lastRecorded(state.entries, group.id) + ", so --from is that day or later" : "")));
  console.log(group.id + ": " + made.previousSize + " pages released, allowed " + authorized(group, state.approvals) + ", now " + made.approvedSize + (o["dry-run"] ? " (nothing was written)" : ""));
  if (!o["dry-run"]) replaceFile(at(GROUPS_FILE), json({ ...file, approvals: [...file.approvals, made] }));
  return 0;
}

const WORK: Record<string, () => number> = { check, migrate, open, approve };
const work = Object.hasOwn(WORK, command ?? "") ? WORK[command] : undefined;
if (!work || (o.live && !existsSync(resolve(o.live)))) { console.error(work ? "FAIL: " + o.live + " does not exist" : USAGE); process.exitCode = 2; }
else try { process.exitCode = work(); } catch (error) { process.exitCode = fail([(error as Error).message]); }
