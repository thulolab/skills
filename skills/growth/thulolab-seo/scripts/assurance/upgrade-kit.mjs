import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";

const GROUPS = "seo/page-groups.json", LEDGER = "seo/released-pages.txt";
const BOOKS = { "seo/baseline.json": "scripts/check-seo.ts", "seo/content-baseline.json": "scripts/check-content.ts" };
const CERTIFIED = ["before.json", "baseline-change.json", "certificate.json"];
const TIME = 600000;
const git = (cwd, ...args) => spawnSync("git", args, { cwd, encoding: "utf8" }).stdout?.trim() || null;
const json = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; } };
const told = (answer) => (answer.error?.message ?? `${answer.stdout}${answer.stderr}`).trim().split("\n").slice(-4).join(" ");

const olderBook = (path) => {
  const book = json(path);
  return book !== null && Object.values(book).some((entries) => Object.keys(entries ?? {}).length) && !("_adopted" in book);
};

function copyOf(job) {
  const top = git(job.site, "rev-parse", "--show-toplevel") ?? job.site, home = join(job.stage, "kit"), site = join(home, relative(top, job.site));
  job.copyTo(job.site, site);
  if (existsSync(join(job.site, "node_modules"))) symlinkSync(join(job.site, "node_modules"), join(site, "node_modules"));
  const held = git(job.site, "rev-parse", "--absolute-git-dir");
  const env = { ...process.env, ...(held ? { GIT_DIR: held, GIT_WORK_TREE: home, GIT_OPTIONAL_LOCKS: "0" } : {}), SITE_CACHE: join(job.stage, "cache"), THULOLAB_SEO_DIR: join(import.meta.dirname, "../..") };
  delete env.NODE_TEST_CONTEXT;
  const run = (...args) => spawnSync(process.execPath, args, { cwd: site, encoding: "utf8", env, timeout: TIME, maxBuffer: 1 << 28 });
  return { site, run, take: (...files) => { for (const file of files) { job.copyTo(join(site, file), job.staged(join(job.site, file))); job.change(join(job.site, file)); } } };
}

function groups(job, copy) {
  const path = join(job.site, GROUPS), live = job.live && "live-" + basename(job.live);
  if (live) job.copyTo(job.live, join(copy.site, live));
  const made = copy.run("scripts/page-groups.ts", "migrate", ...(live ? ["--live", live] : []));
  const checked = made.status === 0 ? copy.run("scripts/page-groups.ts", "check", "--certify") : made;
  if (checked.status !== 0) { job.say("open", path, `the kit could not start the record of released pages. ${told(checked)}`); return false; }
  copy.take(GROUPS, LEDGER, "seo/page-groups/group-pages.json", "seo/page-groups/certificate.json");
  job.say("ready", path, "each group is frozen at the pages already released. Older written reasons are kept and allow nothing, so growth past the limit needs a new approval");
  return true;
}

function baselines(job, copy, books) {
  for (const file of books) {
    const made = copy.run(BOOKS[file], "--write-baseline", "--by", job.by);
    if (made.status !== 0) { job.say("open", join(job.site, file), `the kit refused the change. ${told(made)}`); return; }
  }
  const compared = copy.run("scripts/check-seo.ts", "--baseline-vs", "HEAD");
  if (compared.status !== 0) { job.say("open", join(job.site, books[0]), `the new baseline allows more than the old one. ${told(compared)}`); return; }
  copy.take(...books.flatMap((file) => [file, ...CERTIFIED.map((name) => `seo/baselines/${basename(file, ".json")}/${name}`)]));
  for (const file of books) job.say("ready", join(job.site, file), `each known fault is named with its page, accepted by ${job.by}. Nothing the older file did not allow is kept`);
}

function reviews(job, config) {
  const name = config.release?.reviews, path = name && join(job.site, name), held = name ? json(path) : null;
  const older = Object.keys(held ?? {}).filter((file) => existsSync(join(job.site, file)) && !/^[0-9a-f]{16}$/.test(held[file]?.text ?? ""));
  if (!older.length) return true;
  const listed = older.join(", ");
  if (!job.by) { job.say("open", path, `${older.length} reviews do not say which text was read: ${listed}. Somebody who knows that these texts were not changed since has to say so by name. Add --by "<name>", or read them again and record the digest that check-article.mjs --hash prints`); return false; }
  for (const file of older) {
    const read = job.run(join(import.meta.dirname, "../check-article.mjs"), ["--hash", join(job.site, file)]);
    if (read.code !== 0) { job.say("open", join(job.site, file), `its text could not be read. ${read.why}`); return false; }
    const { text, ...entry } = typeof held[file] === "object" && held[file] !== null ? held[file] : { review: held[file] };
    held[file] = { ...entry, text: read.answer.stdout.trim(), text_accepted_by: job.by };
  }
  job.copyIn(path);
  writeFileSync(job.staged(path), JSON.stringify(held, null, 2) + "\n");
  job.change(path);
  job.say("ready", path, `${older.length} reviews now name the text as it is today, accepted by ${job.by}: ${listed}. A later change of one needs a new review`);
  return true;
}

function dates(job, config) {
  const folder = join(job.site, config?.paths?.content ?? "content");
  if (!existsSync(folder)) return;
  const waiting = readdirSync(folder, { recursive: true }).map(String).filter((name) => name.endsWith(".md")).filter((name) => {
    const [, day] = /^published:\s*(\d{4}-\d{2}-\d{2})\s*$/m.exec(readFileSync(join(folder, name), "utf8")) ?? [];
    return day > job.today;
  });
  if (waiting.length) job.say("current", folder, `${waiting.length} waiting articles keep their dates. schedule.ts and shift-release.ts refuse a new date that breaks a rule`);
}

export function surveyKit(job) {
  const at = (file) => join(job.site, file), config = json(at("site.config.json"));
  if (!config || !existsSync(at("scripts/check-seo.ts"))) return;
  dates(job, config);
  const books = Object.keys(BOOKS).filter((file) => existsSync(at(file)) && olderBook(at(file)));
  if (!existsSync(at("scripts/page-groups.ts"))) {
    job.say("open", at("scripts"), `the website kit is older than this skill. Run install.mjs of thulolab-website on this site, build, run migrate again, then commit it all${books.length ? ". Its baseline has the older form too" : ""}`);
    return;
  }
  if (!reviews(job, config)) return;
  const held = json(at(GROUPS)), whole = held !== null && "policyVersion" in held;
  if ((whole || existsSync(at(LEDGER))) && !(whole && existsSync(at(LEDGER)))) { job.say("open", at(GROUPS), `${GROUPS} and ${LEDGER} belong together and one is missing or damaged. Restore both from git`); return; }
  const forgotten = !whole && git(job.site, "log", "-1", "--format=%h", "--", LEDGER);
  if (forgotten) { job.say("open", at(LEDGER), `it existed at commit ${forgotten}. Starting again would forget what was counted. Restore it from git`); return; }
  if (whole) job.say("current", at(GROUPS), "the record of released pages is in use");
  if (whole && !books.length) return;
  if (!existsSync(join(job.site, config.paths?.built ?? "dist", "index.html"))) { job.say("open", at(whole ? books[0] : GROUPS), "the site is not built. Run node scripts/build.mjs, then run this again"); return; }
  const copy = copyOf(job), name = config.release?.reviews;
  if (name && job.changes.has(at(name))) job.copyTo(job.staged(at(name)), join(copy.site, name));
  if (!whole && !groups(job, copy)) return;
  if (books.length && !job.by) job.say("open", at(books[0]), 'somebody has to accept the known faults by name. Add --by "<name>"');
  else if (books.length) baselines(job, copy, books);
}
