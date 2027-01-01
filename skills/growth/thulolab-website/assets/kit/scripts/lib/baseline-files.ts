import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { adopt, counts, empty, growth, isOlder, pageOf, prune, spread, unnamed, WRITE, type Allowed, type Debt, type Rule, type Run, type Unnamed, type Versions } from "./baseline.ts";
import { websiteRoot } from "./data-files.ts";
import { certificateDay } from "../../site/lib/release.ts";
import { envName } from "../../site/lib/site-config.ts";
import { certifyChange } from "./baseline-record.ts";

export type Layout = "by-fault" | "by-page";
export type Adoption = { by: string; on: string; rules: Versions };
export type Book = { debt: Debt; adoptions: Adoption[] };

export class Refusal extends Error {}

const LAYOUT: Record<string, Layout> = { "seo/baseline.json": "by-fault", "seo/content-baseline.json": "by-page" };
const FIX: Record<Rule, string> = {
  AdoptionKept: "An adoption stays as it was recorded. Restore the _adopted lines from git.",
  RulesClosed: `Run the checker with ${WRITE}, which closes the baseline for good.`,
  FaultsNamed: `A count hides one fault swapped for another. With the file as it was committed, run its checker with ${WRITE}, then commit both together.`,
  OpenKept: "An entry for every page is no longer accepted.",
  NothingGained: "Fix the failure instead of recording it.",
};
const sum = (debt: Debt): number => spread(debt.places).reduce((n, { value }) => n + (typeof value === "number" ? value : value.length), 0);
const isTable = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;
const isDay = (value: unknown): boolean => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value && Date.parse(value) <= Date.now() + 86400000;

function adoptionsIn(value: unknown, bad: (why: string) => never): Adoption[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.length) return bad("has an _adopted that is not a list of adoptions");
  for (const a of value) {
    if (!isTable(a) || typeof a.by !== "string" || !a.by.trim() || !isDay(a.on)) return bad("has an adoption without a name and a real date");
    if (!isTable(a.rules) || !Object.values(a.rules).every((n) => isCount(n) && n > 0)) return bad("has an adoption without its rules and versions");
  }
  return value as Adoption[];
}

export function parseBook(file: string, text: string | null, layout: Layout = LAYOUT[file]): Book {
  const debt = empty();
  if (text === null) return { debt, adoptions: [] };
  const bad = (why: string): never => { throw new Refusal(`${file} ${why}. Restore it from git.`); };
  let raw: unknown;
  try { raw = JSON.parse(text); } catch (error) { return bad(`is not JSON: ${(error as Error).message}`); }
  if (!isTable(raw)) return bad("is not a table of rules");
  const { _adopted, ...rules } = raw;
  const adoptions = adoptionsIn(_adopted, bad);
  for (const a of adoptions) for (const [rule, version] of Object.entries(a.rules)) debt.adopted[rule] = Math.max(version, debt.adopted[rule] ?? 0);
  const set = (rule: string, page: string, add: (had: Allowed | undefined) => Allowed) => { (debt.places[rule] ??= {})[page] = add(debt.places[rule][page]); };
  for (const [rule, entries] of Object.entries(rules)) {
    if (!isTable(entries)) return bad(`has no table under ${rule}`);
    for (const [key, value] of Object.entries(entries)) {
      if (isCount(value)) { if (value) set(rule, pageOf(key), (had) => (typeof had === "number" ? had : 0) + value); continue; }
      if (value === "*" && layout === "by-fault" && !adoptions.length) { debt.open.push({ rule, kind: key, page: null }); continue; }
      if (!Array.isArray(value) || !value.every((v) => typeof v === "string")) return bad(`has ${JSON.stringify(value)} under ${rule}, which names no page or fault`);
      if (layout === "by-fault" && !adoptions.length) { debt.open.push(...value.map((page) => ({ rule, kind: key, page: pageOf(page) }))); continue; }
      if (value.length && !Object.hasOwn(debt.adopted, rule)) return bad(`lists faults of ${rule}, which nobody adopted`);
      const pairs = layout === "by-fault" ? value.map((page) => [pageOf(page), key]) : value.map((fault) => [pageOf(key), fault]);
      for (const [page, fault] of pairs) set(rule, page, (had) => [...(Array.isArray(had) ? had : []), fault]);
    }
  }
  return { debt, adoptions };
}

export function bookText({ debt, adoptions }: Book, layout: Layout): string {
  const rules: Record<string, Record<string, Allowed>> = {};
  for (const { rule, page, value } of spread(debt.places)) {
    const own = (rules[rule] ??= {});
    if (layout === "by-page" || typeof value === "number") own[page] = typeof value === "number" ? value : [...value].sort();
    else for (const fault of value) own[fault] = [...((own[fault] as string[]) ?? []), page].sort();
  }
  const sections = Object.keys(rules).sort().map((rule) => ` ${JSON.stringify(rule)}: {\n` + Object.keys(rules[rule]).sort().map((key) => `  ${JSON.stringify(key)}: ${JSON.stringify(rules[rule][key])}`).join(",\n") + "\n }");
  if (adoptions.length) sections.unshift(' "_adopted": [\n' + adoptions.map((a) => "  " + JSON.stringify(a)).join(",\n") + "\n ]");
  return sections.length ? "{\n" + sections.join(",\n") + "\n}\n" : "{}\n";
}

const textOf = (path: string): string | null => (existsSync(path) ? readFileSync(path, "utf8") : null);
export const readBook = (path: string, file: string, layout?: Layout): Book => parseBook(file, textOf(path), layout);

const git = (...args: string[]) => spawnSync("git", args, { cwd: websiteRoot(), encoding: "utf8", maxBuffer: 1 << 28 });

export function filesAt(ref: string): (file: string) => string | null {
  const commit = git("rev-parse", "--verify", "--quiet", "--end-of-options", ref + "^{commit}");
  if (commit.status !== 0) {
    const commits = git("rev-list", "--all", "-n", "1");
    if (ref === "HEAD" && commits.status === 0 && !commits.stdout.trim()) return () => null;
    throw new Refusal(`git has no commit ${JSON.stringify(ref)}, so nothing was compared. Fetch it first (a CI checkout needs the base branch), then run this again.`);
  }
  const sha = commit.stdout.trim();
  return (file) => {
    const listed = git("ls-tree", "--name-only", sha, "--", file);
    if (listed.status !== 0) throw new Refusal(`git cannot list ${file} at ${ref}: ${listed.stderr.trim()}`);
    if (!listed.stdout.trim()) return null;
    const shown = git("show", `${sha}:./${file}`);
    if (shown.status !== 0) throw new Refusal(`git cannot read ${file} at ${ref}: ${shown.stderr.trim()}`);
    return shown.stdout;
  };
}

export const onDisk = (file: string): string | null => textOf(resolve(websiteRoot(), file));

export function staged(file: string): string | null {
  const listed = git("ls-files", "--cached", "--error-unmatch", "--", file);
  if (listed.status === 1) return null;
  const shown = git("show", ":./" + file);
  if (listed.status !== 0 || shown.status !== 0) throw new Refusal(`git cannot read the staged ${file}: ${(listed.stderr + shown.stderr).trim()}`);
  return shown.stdout;
}

export function compareBook(file: string, ref: string, then: (file: string) => string | null, versions: Versions, now: (file: string) => string | null = onDisk): boolean {
  const before = parseBook(`${file} at ${ref}`, then(file), LAYOUT[file]), after = parseBook(now === staged ? `the staged ${file}` : file, now(file), LAYOUT[file]);
  const problems = growth(before.debt, after.debt, versions);
  before.adoptions.forEach((one, i) => { if (!isDeepStrictEqual(one, after.adoptions[i])) problems.push({ rule: "AdoptionKept", message: `adoption ${i + 1}, by ${one.by} on ${one.on}, is not as it was recorded` }); });
  for (const p of problems.slice(0, 40)) console.log("error: baseline gained " + p.message);
  for (const a of after.adoptions.slice(before.adoptions.length)) console.log(`${file}: ${a.by} adopted ${Object.keys(a.rules).length} rules on ${a.on}. The file holds ${sum(after.debt)} known gaps.`);
  if (problems.length) console.log(`FAIL: ${file} gained ${problems.length} entries against ${ref}. ${[...new Set(problems.map((p) => FIX[p.rule]))].join(" ")}`);
  else console.log(`PASS: ${file} gained nothing against ${ref}.`);
  return !problems.length;
}

export type Change = { path: string; file: string; layout?: Layout; versions: Versions; run: Run; by?: string; owns?: (rule: string) => boolean };

const refuse = (why: string): number => { console.log(`FAIL: ${why} Nothing was written.`); return 1; };
const CRASHED = "a rule crashed or the run was partial, so what it did not check is unknown. Fix the rule first.";
const whyUnnamed = ({ rule, page, known, found, held, adopted }: Unnamed): string => `${rule} ${page} ` + (adopted ? `is a count of ${known} in a file that was adopted with its faults named. Restore it from git.` : held ? `waits for its date, so its faults cannot be read today. Build and run this with ${envName("TODAY")} set to the day node scripts/last-release.ts prints.` : `fails ${found} times and the older file allows ${known}, so nobody can tell the new faults from the known ones. Fix the new ones first.`);

export function pruneBook({ path, file, layout = LAYOUT[file], versions, run, owns = () => true }: Change): { code: number; removed: number } {
  const book = readBook(path, file, layout);
  if (counts(book.debt).length) return { code: refuse(`${file} holds counts, which name no faults. Run the checker with ${WRITE}.`), removed: 0 };
  const next = prune(book.debt, versions, run);
  if (!next) return { code: refuse(CRASHED), removed: 0 };
  const debt = { ...next, places: Object.fromEntries(Object.entries(next.places).filter(([rule]) => owns(rule))) };
  const removed = sum(book.debt) - sum(debt);
  if (book.debt.open.length) return { code: refuse(`${file} holds the older form, which names no faults. Run the checker with ${WRITE}.`), removed: 0 };
  const failed = certifyChange({ path, file, text: bookText({ ...book, debt }, layout), action: "prune", by: null, on: certificateDay(), versions, run, before: book.debt });
  return failed ? { code: refuse(failed), removed: 0 } : { code: 0, removed };
}

export function adoptBook({ path, file, layout = LAYOUT[file], versions, run, by }: Change): number {
  if (!by?.trim()) return refuse(`name who accepts these known gaps: ${WRITE}.`);
  const book = readBook(path, file, layout), old = isOlder(book.debt), debt = adopt(book.debt, versions, run);
  if (!debt) return refuse(!run.complete || run.crashed ? CRASHED : unnamed(book.debt, versions, run).map(whyUnnamed).join("\n"));
  const rules = Object.fromEntries(Object.entries(debt.adopted).filter(([rule, version]) => book.debt.adopted[rule] !== version));
  if (!Object.keys(rules).length) return refuse(`every rule in ${file} is already adopted, and a baseline takes no new faults. Fix what fails.`);
  if ((old || sum(book.debt)) && filesAt("HEAD")(file) !== textOf(path)) return refuse(`${file} differs from the last commit. Commit it first, so the one you replace can be recovered.`);
  const on = certificateDay(), name = by.trim();
  const failed = certifyChange({ path, file, text: bookText({ debt, adoptions: [...book.adoptions, { by: name, on, rules }] }, layout), action: "adopt", by: name, on, versions, run, before: book.debt });
  if (failed) return refuse(failed);
  console.log(`wrote ${file}: ${Object.keys(rules).length} rules adopted by ${name}, ${sum(debt)} known gaps${old ? ", only those the older file allowed" : ""}. From here it only shrinks.`);
  return 0;
}
