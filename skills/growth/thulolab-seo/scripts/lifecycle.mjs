#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { buildFolder } from "./assurance/bundles.mjs";

const here = import.meta.dirname;
const RUNGS = ["staged", "settled", "seen", "deployed", "submitted", "indexed", "answered"];
const USAGE = `usage: lifecycle.mjs <step> --page <record folder> [--site <site folder>]
  start       --url <url> --source <file>... [--prompt <text>]... [--skip <rung>=<reason>]... --by <name>
  staged      [--base <ref>]
  reviewed    --article <work folder with its certified verdict>
  planned     --schedule <folder with the certified dates>
  settled     [--dist dist]
  look        [--dist dist] [-- --article]
  seen        --by <name>
  yes         --act release|submit --by <owner> [--on <moment>]
  deployed    --deployment <build url> --commit <sha> --on <moment it ended> [-- <verify-live options>]
  submitted   [--record seo/indexnow.json]
  indexed     --readings <folder> --canonical <url> [--crawled <moment>]
  answered    --audit <folder>
  report      [--need <rung>]`;
const NEXT = {
  "deployed other-text": "the host does not serve this text. Wait for the right build, or find out why it did not ship",
  "no-record": "nobody recorded this step",
  "did-not-pass": "the last run failed. Read its output, correct it and run the step again",
  "other-text": "the text is not the one this was done for. Run the step again",
  "other-build": "this belongs to another build. Run the step again for this one",
  uncommitted: "the build holds changes nobody committed. Commit them, then run settled again",
  "no-verdict": "the article has no certified verdict on this exact text. Finish its review",
  "not-built": "the build does not hold this page",
  "held-back": "the page waits for its release date or review",
  preview: "that build was a preview. Find the production build",
  "other-address": "the record names another address than this page",
  "too-early": "it happened before this text was live, or too soon after",
  "no-yes": "the owner had not said yes to this text at that moment",
  "still-waiting": "the address was refused and waits for the next run of indexnow.ts",
  "not-indexed": "Google does not show this page as indexed. Follow INDEX-LOSS.md",
  "not-asked": "a prompt of this page is missing from the audit",
};

class Usage extends Error {}
const need = (held, message) => {
  if (!held) throw new Usage(message);
};
const sha = (data) => createHash("sha256").update(data).digest("hex");
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const now = () => new Date().toISOString();
const own = (script) => join(here, script);

const parse = () => {
  const text = ["page", "site", "url", "article", "schedule", "by", "base", "dist", "act", "on", "deployment", "commit", "record", "readings", "canonical", "crawled", "audit", "need"];
  const many = ["source", "prompt", "skip"];
  const argv = process.argv.slice(2), cut = argv.indexOf("--");
  const { values, positionals } = parseArgs({ args: cut < 0 ? argv : argv.slice(0, cut), allowPositionals: true, options: { ...Object.fromEntries(text.map((name) => [name, { type: "string" }])), ...Object.fromEntries(many.map((name) => [name, { type: "string", multiple: true, default: [] }])) } });
  need(positionals.length === 1 && values.page, "name one step and the record folder with --page");
  return { step: positionals[0], o: values, more: cut < 0 ? [] : argv.slice(cut + 1) };
};

const { step, o, more } = (() => {
  try {
    return parse();
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    process.exit(2);
  }
})();
const bundle = resolve(o.page), site = resolve(o.site ?? "."), at = (name) => join(bundle, name);

const save = (name, value) => {
  const path = at(name), draft = `${path}.${process.pid}`;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(draft, typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
  renameSync(draft, path);
};
const given = (...names) => names.forEach((name) => need(o[name], `${step} needs --${name}`));
const folder = (path) => {
  need(existsSync(join(resolve(path), "certificate.json")), `${path} holds no certificate.json. Certify it first`);
  return relative(bundle, resolve(path));
};
const page = () => {
  need(existsSync(at("page.json")), `${o.page} has no page.json. Run start first`);
  return readJson(at("page.json"));
};
const sourceOf = ({ root, sources }) => sha(sources.map((path) => `${path}\0${sha(readFileSync(join(bundle, root, path)))}\n`).join(""));
const pathOf = ({ url }) => new URL(url).pathname;
const show = (command, args) => {
  const answer = spawnSync(command, args, { cwd: site, stdio: "inherit" });
  if (answer.error) throw new Usage(`${command} did not start: ${answer.error.message}`);
  return answer.status ?? 1;
};
const git = (...args) => spawnSync("git", args, { cwd: site, encoding: "utf8" });
const moment = (text, flag) => {
  need(/^\d{4}-\d\d-\d\dT\d\d:\d\d.*(?:Z|[+-]\d\d:\d\d)$/.test(text) && !Number.isNaN(Date.parse(text)), `${flag} needs a moment with its zone, such as 2027-01-01T08:10:00Z`);
  return text;
};
const ran = (rung, command, code, more) => ({ rung, command: command.join(" "), code, source: sourceOf(page()), commit: null, output: null, ...more, at: now() });
const buildOf = () => {
  const settled = existsSync(at("settled.json")) ? readJson(at("settled.json")) : null;
  need(settled?.output, "run settled first. This step is for a certified build");
  const { build, pages } = readJson(join(bundle, buildFolder(settled), "release.json"));
  const file = pages.find(({ url }) => url === pathOf(page()))?.file;
  need(file, `the certified build does not hold ${pathOf(page())}`);
  return { file, digest: build.files.find(({ path }) => path === file).sha256 };
};

const steps = {
  start() {
    given("url", "by");
    need(!existsSync(at("page.json")), `${o.page} already has a page.json. One folder follows one page`);
    need(URL.canParse(o.url) && o.source.length, "start needs a full --url and at least one --source");
    const files = o.source.map((path) => relative(site, resolve(site, path)));
    for (const path of files) need(!path.startsWith("..") && existsSync(join(site, path)), `${path} is not a file of the site`);
    const outOfScope = o.skip.map((entry) => {
      const [, rung, reason] = entry.match(/^(\w+)=\s*(\S.*)$/s) ?? [];
      need(["submitted", "indexed", "answered"].includes(rung), `--skip ${entry} must be submitted, indexed or answered with a reason, such as "indexed=no Search Console access"`);
      return { rung, reason, by: o.by, on: now() };
    });
    need(o.prompt.length > 0 !== outOfScope.some(({ rung }) => rung === "answered"), 'name the prompts to ask again with --prompt, or say why none with --skip "answered=<reason>"');
    save("page.json", { version: 1, url: o.url, root: relative(bundle, site), sources: files, article: null, schedule: null, prompts: o.prompt, outOfScope, authorised: [] });
  },
  staged() {
    const { sources } = page(), range = o.base ? [`${o.base}...HEAD`] : ["--cached"];
    const changed = git("diff", ...range, "--name-only", "-z", "--relative").stdout.split("\0");
    need(sources.some((path) => changed.includes(path)), `none of ${sources.join(", ")} is ${o.base ? `changed since ${o.base}` : "staged, so the check would look at nothing. Stage it, or pass --base <ref> after the commit"}`);
    need(git("diff", "--quiet", ...(o.base ? ["HEAD"] : []), "--", ...sources).status === 0, "the file on disk is not the one the check would read. Stage or commit it first");
    const command = ["node", ...(o.base ? ["scripts/check-seo.ts", "--base", o.base] : ["scripts/check-staged.ts"])];
    save("staged.json", ran("staged", command, show(command[0], command.slice(1))));
  },
  reviewed() {
    given("article");
    save("page.json", { ...page(), article: folder(o.article) });
  },
  planned() {
    given("schedule");
    save("page.json", { ...page(), schedule: folder(o.schedule) });
  },
  settled() {
    const before = sourceOf(page()), command = ["bun", "run", "verify"], code = show(command[0], command.slice(1));
    const from = join(site, "seo/public-pages"), record = ran("settled", command, code, {});
    if (code) return save("settled.json", record);
    need(record.source === before, "a source changed while verify ran. Run settled again");
    need(existsSync(join(from, "certificate.json")), "verify left no certificate in seo/public-pages. Add certify:pages to it");
    const { build, pages } = readJson(join(from, "release.json")), made = { ...record, commit: build.commit, output: build.output, build: [build.output.slice(0, 12), build.commit.slice(0, 12), ...(build.dirty ? ["dirty"] : [])].join("-") };
    const kept = join(bundle, buildFolder(made));
    if (spawnSync(process.execPath, [own("certify.mjs"), "check", "--kind", "public-pages", "--bundle", kept]).status !== 0) cpSync(from, kept, { recursive: true });
    save("settled.json", made);
    const file = pages.find(({ url }) => url === pathOf(page()))?.file;
    if (file) copyFileSync(join(site, o.dist ?? "dist", file), at("built.html"));
  },
  look() {
    const { digest } = buildOf(), code = show(process.execPath, [own("view-page.mjs"), o.dist ?? "dist", pathOf(page()), "--record", at("look.json"), ...more]);
    need(existsSync(at("look.json")), `view-page.mjs left no pictures and ended with ${code}`);
    need(readJson(at("look.json")).pages[0].built === digest, "the page on disk is not the one in the certified build. Run settled again, then look");
    console.log("Open the pictures, dark ones too when the site has them. Then run seen with the name of the person or reader who looked.");
  },
  seen() {
    given("by");
    need(existsSync(at("look.json")), "run look first and open its pictures");
    save("seen.json", { by: o.by, at: now(), look: sha(readFileSync(at("look.json"))) });
  },
  yes() {
    given("act", "by");
    need(["release", "submit"].includes(o.act), "--act is release or submit");
    const held = page();
    save("page.json", { ...held, authorised: [...held.authorised, { act: o.act, by: o.by, on: o.on ? moment(o.on, "--on") : now(), source: sourceOf(held) }] });
  },
  deployed() {
    given("deployment", "commit", "on");
    need(/^[0-9a-f]{40}$/.test(o.commit), "--commit needs the full commit of that build");
    const { digest } = buildOf(), { url } = page();
    need(existsSync(at("built.html")) && sha(readFileSync(at("built.html"))) === digest, "built.html is not the page of the certified build. Run settled again");
    save("deployment.json", { id: o.deployment, commit: o.commit, at: moment(o.on, "--on") });
    show(process.execPath, [own("verify-live.mjs"), new URL(url).origin, "--same", `${pathOf(page())}=${at("built.html")}`, "--record", at("live.json"), ...more]);
  },
  submitted() {
    const { url } = page(), path = resolve(site, o.record ?? "seo/indexnow.json");
    need(existsSync(path), `${path} is missing. It is the record indexnow.ts keeps`);
    const raw = readFileSync(path), record = JSON.parse(raw), mine = (rows) => (rows[url] ? { [url]: rows[url] } : {});
    save("submission.json", { from: relative(site, path), sha256: sha(raw), sent: mine(record.sent), waiting: mine(record.waiting) });
  },
  indexed() {
    given("readings", "canonical");
    save("index.json", { readings: folder(o.readings), url: page().url, canonical: o.canonical, crawled: o.crawled ? moment(o.crawled, "--crawled") : null });
  },
  answered() {
    given("audit");
    save("answers.json", { audit: folder(o.audit) });
  },
  report() {
    need(!o.need || RUNGS.includes(o.need), `--need is one of ${RUNGS.join(", ")}`);
  },
};

const judge = () => {
  const { url } = page(), host = new URL(url).hostname, day = new Date(), asOf = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
  const draft = spawnSync("python3", ["-I", "-B", join(here, "assurance/lifecycle.py"), bundle, "--as-of", asOf, "--site", host, "--draft"], { encoding: "utf8", maxBuffer: 1 << 24 });
  if (draft.status !== 0) {
    const told = draft.stdout.trim().startsWith("{") ? JSON.parse(draft.stdout) : { message: draft.stderr || draft.error?.message };
    console.error(`FAIL ${told.property ?? "record"}\n${told.message}`);
    return null;
  }
  save("lifecycle.json", draft.stdout);
  const issued = spawnSync(process.execPath, [own("certify.mjs"), "issue", "--kind", "lifecycle", "--bundle", bundle, "--site", host, "--run", sourceOf(page()).slice(0, 12), "--as-of", asOf], { encoding: "utf8" });
  if (issued.status !== 0) console.error(issued.stderr.trim());
  return issued.status === 0 ? JSON.parse(draft.stdout) : null;
};

const tell = ({ url, reached, read, rungs, outOfScope, citations }) => {
  console.log(`${url}: highest rung ${reached ? `${reached}, read on ${read}` : "none"}`);
  for (const { rung, basis, state, why, due } of rungs) {
    const note = state === "out-of-scope" ? `out of scope, ${outOfScope.find((one) => one.rung === rung).reason}` : state === "waits-for-earlier" ? "recorded, but an earlier rung is open" : why ? NEXT[`${rung} ${why}`] ?? NEXT[why] : basis;
    console.log(`  ${state === "done" ? "done" : state === "out-of-scope" ? "left" : "OPEN"} ${rung}: ${note}${due ? `, from ${due}` : ""}`);
  }
  if (citations) console.log(`  The site was cited in ${citations.cited} of the ${citations.answers - citations.unread} answers whose links could be read.${citations.unread ? ` Not known for ${citations.unread}. Capture those again with their sources.` : ""}`);
};

try {
  need(steps[step], `${step} is not a step`);
  steps[step]();
  const report = judge();
  if (report) tell(report);
  const wanted = o.need ?? (RUNGS.includes(step) ? step : null);
  const held = report && (!wanted || report.rungs.find(({ rung }) => rung === wanted).state === "done");
  process.exitCode = held ? 0 : 1;
} catch (error) {
  console.error(error instanceof Usage ? `${error.message}\n${step in steps ? "" : USAGE}`.trim() : `${step}: ${error.message}`);
  process.exitCode = error instanceof Usage ? 2 : 1;
}
