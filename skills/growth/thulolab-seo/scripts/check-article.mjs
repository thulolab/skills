#!/usr/bin/env node
import { checkSearch } from "./article-search.mjs";
import { checkEvidence, vagueLinks } from "./article-evidence.mjs";
import { toldFaults } from "./article-told.mjs";
import { openingFaults, prefaceFaults } from "./article-opening.mjs";
import { checkEditor, checkTask } from "./article-review.mjs";
import { checkPerson, question } from "./article-person.mjs";
import { checkListener, checkVoice } from "./article-voice.mjs";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    record: { type: "string" },
    readings: { type: "string", default: "readings" },
    archive: { type: "string" },
    source: { type: "string", multiple: true, default: [] },
    pages: { type: "string" },
    hash: { type: "boolean" },
    ask: { type: "boolean" },
    emergency: { type: "boolean" },
    "outside-links": { type: "boolean" },
    page: { type: "string" },
    links: { type: "string", default: "4" },
    mark: { type: "string", default: "9.25" },
    replaces: { type: "string" },
  },
});

const file = positionals[0];
if (!file) {
  console.error("usage: check-article.mjs article.md [--record record.json --readings readings/] [--source text.tsv] [--pages pages.tsv] [--archive folder/of/articles] [--outside-links --page built.html] [--emergency] | --hash article.md | --ask article.md");
  process.exit(2);
}

const split = (raw) => {
  const parts = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  return { front: parts ? parts[1] : "", body: parts ? parts[2] : raw };
};
const fieldOf = (front, name) => new RegExp(`^${name}: *"?(.*?)"?$`, "m").exec(front)?.[1] ?? "";
const hashOf = (raw) => {
  const { front, body } = split(raw);
  return createHash("sha256").update(["title", "seo_title", "description"].map((name) => fieldOf(front, name)).join("\n") + "\n" + body.trim()).digest("hex").slice(0, 16);
};
const raw = readFileSync(file, "utf8");
const { front, body } = split(raw);
const field = (name) => fieldOf(front, name);
const textHash = hashOf(raw);
if (values.hash) {
  console.log(textHash);
  process.exit(0);
}

if (values.ask) {
  console.log(question(field("title"), body));
  process.exit(0);
}

const problems = [];
const fail = (rule, message) => problems.push(`${rule}: ${message}`);
const words = (text) => text.toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const short = (text) => (text.length > 90 ? text.slice(0, 87) + "..." : text);

const quotes = [...body.matchAll(/(?:^>.*\n?)+/gm)].map((match) => match[0].replace(/^> ?/gm, "").trim());
const prose = body.replace(/^>.*$/gm, "");
const plain = prose.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "");
checkVoice(plain, prose, fail);
for (const fault of prefaceFaults(body)) fail("preface", fault);

if (values.source.length) {
  const source = words(values.source.map((path) => readFileSync(path, "utf8").split("\n").map((line) => line.split("\t").at(-1)).join(" ")).join(" "));
  for (const quote of quotes) {
    const lines = quote.split("\n").map((line) => line.trim()).filter(Boolean);
    const said = words((lines.length > 1 ? lines.slice(0, -1) : lines).join(" "));
    if (!said || !source.includes(said)) fail("quote", `not word for word in the source: "${short(lines.join(" "))}"`);
  }
} else if (quotes.length) fail("quote", `${quotes.length} quotations and no --source to compare them with`);

const links = [...body.matchAll(/(?<!!)\]\(([^)\s]+)[^)]*\)/g)].map((match) => match[1]);
const outside = links.filter((link) => /^https?:/.test(link));
const inside = links.filter((link) => !/^https?:/.test(link)).map((link) => link.split("#")[0]).filter(Boolean);
if (outside.length && !values["outside-links"]) fail("links", `leaves the site: ${outside.join(", ")}`);
for (const fault of vagueLinks(body)) fail("links", fault);
if (new Set(inside).size < Number(values.links)) fail("links", `${new Set(inside).size} pages of the site linked, the floor is ${values.links}`);
for (const link of new Set(inside.filter((one, index) => inside.indexOf(one) !== index))) fail("links", `${link} is linked twice`);
if (values.pages) {
  const known = new Set(readFileSync(values.pages, "utf8").split("\n").map((line) => line.split("\t")[0].trim()));
  for (const link of new Set(inside)) if (!known.has(link)) fail("links", `${link} is not in ${values.pages}`);
}

const title = field("seo_title") || field("title");
if (!title || title.length > 60) fail("title", `${title.length} characters, keep 1 to 60`);
if (!field("description") || field("description").length > 155) fail("description", `${field("description").length} characters, keep 1 to 155`);

const start = words(plain).split(" ").slice(0, 150).join(" ");
if (!values.emergency && /\b(911|999|112|988|suicide|stroke|heart attack)\b/.test(start)) fail("care", "an emergency in the first 150 words frightens the reader who has none. Link to a calm section further down, or pass --emergency for a page about one");
for (const match of plain.matchAll(/before you (?:judge|decide what)[^.]*|(?:this|that|it) (?:one )?(?:can|may|might) sting[^.]*|a real [a-z]+ would(?: not|n.t)[^.]*/gi)) fail("care", `hands the reader a hurt they did not bring: "${short(match[0])}"`);
if (/[\u{2013}\u{2014}]/u.test(prose.replace(/\d\u{2013}\d/gu, ""))) fail("language", "long dash");

for (const match of plain.matchAll(/(?:imagine|picture|think of|meet|take|say|consider|suppose) (?:an?|the) [^.]{0,40}?(?:named|called) [A-Z][a-z]+/gi)) fail("invented", `a person nobody knows: "${short(match[0])}". Speak to the reader about the same moment`);
const opening = plain.split(/\n\s*\n/).map((part) => part.trim()).find((part) => part && !/^(?:#|\||!)/.test(part)) ?? "";
if (/\b(?:below you|this (?:article|page|guide|post) (?:is|will|covers|explains|gathers|looks)|in this (?:article|guide|post)|we will (?:look|explore|cover))/i.test(opening)) fail("opening", `talks about the page: "${short(opening)}". Give the reader something to use`);
if ((opening.match(/\d+:\d+/g) ?? []).length > 2) fail("opening", "packs three or more references into the first paragraph. Give one, then a table");
for (const match of plain.matchAll(/\b(?:in )?(?:one|a|some|several|many) (?:recent )?(?:stud(?:y|ies)|experiments?) (?:found|shows?|showed|suggests?|suggested|,)|\bin (?:one|a) study\b|\b(?:studies|experts|scientists) (?:show|say|agree|found)\b/gi)) if (!/\b(?:19|20)\d\d\b/.test(plain.slice(Math.max(0, match.index - 60), match.index + 160))) fail("evidence", `an unnamed study: "${short(plain.slice(match.index, match.index + 80).replace(/\s+/g, " "))}". Say who and when, or leave it out`);
const studies = (plain.match(/\bstud(?:y|ies)\b/gi) ?? []).length;
if (studies > 4) fail("evidence", `studies are named ${studies} times, so it reads like a report. Keep one or two`);
for (const match of prose.matchAll(/\(\[[^\]]+\]\([^)]+\)[^)]{0,30}\)/g)) fail("links", `dropped into brackets: ${short(match[0])}. Make it part of the sentence`);
let beat = 0;
let longest = 0;
let before = "";
for (const block of body.split(/\n[ \t]*\n/).map((part) => part.trim()).filter((part) => part && !/^(?:#|!)/.test(part))) {
  const kind = block.startsWith(">") ? "quote" : "comment";
  if (kind === "quote") beat = before === "comment" || !before ? beat + 1 : 1;
  else if (before === "comment") beat = 0;
  longest = Math.max(longest, beat);
  before = kind;
}
const blocks = body.split(/\n[ \t]*\n/).map((part) => part.trim()).filter(Boolean);
for (const [index, block] of blocks.entries()) if (index && block.startsWith(">") && blocks[index - 1].startsWith(">")) fail("quotes", `two quotations with nothing between them: "${short(block.replace(/^> ?/gm, "").replace(/\s+/g, " "))}". Say in a line of your own who it is for or what it adds, join parts of one passage, or make a list to pick from`);
const cited = quotes.filter((quote) => quote.split("\n").filter((line) => line.trim()).length > 1).length;
for (const name of ["title", "seo_title"]) {
  const promised = /(?<![\d:.,-])(\d{1,3}) (?:\p{L}+ ){0,2}?(?:verses|quotes|quotations|sayings|versículos|citas|citações|versets|citations|versetti|citazioni|wersetów|cytatów|verser|citat|bibelverse|zitate)(?!\p{L})/iu.exec(field(name))?.[1];
  if (promised && Number(promised) !== cited) fail("count", `${name} promises ${promised} and the page shows ${cited} with a source. Correct it, also in the text and on every picture`);
}
if (longest > 5) fail("rhythm", `quotation, one comment, quotation, one comment, ${longest} times in a row. Lead into some, pair two, leave one alone`);

const labels = [...prose.matchAll(/^\*\*(.+?)\*\*/gm)].map((match) => words(match[1]));
for (const label of new Set(labels)) if (labels.filter((one) => one === label).length > 2) fail("repeat", `the label "${label}" stands ${labels.filter((one) => one === label).length} times`);
const list = words(plain.replace(/^\|.*$/gm, "")).split(" ");
const grams = new Map();
for (let index = 0; index + 5 <= list.length; index++) {
  const gram = list.slice(index, index + 5).join(" ");
  grams.set(gram, (grams.get(gram) ?? 0) + 1);
}
for (const [gram, count] of grams) if (count > 2) fail("repeat", `"${gram}" stands ${count} times`);

const FILLER = /\b(?:in today.s (?:fast-paced |digital |modern )*world|ever-(?:evolving|changing) landscape|whether you.re (?:an? )?(?:beginner|new)|(?:it.s|it is) (?:important|worth) (?:to note|noting)|let.s (?:dive|delve)|dive (?:deep|in(?:to)?)|delve|unlock (?:the|your)|next level|game[- ]changer|(?:a|the|this) comprehensive guide|navigat(?:e|ing) the complexit|seamless(?:ly)?|harness(?:ing)? the power|key takeaways?|the choice is yours|depends on your (?:specific|unique) needs|in conclusion|embrace the|when it comes to|plays? a (?:crucial|vital|key) role)\b/gi;
for (const match of plain.matchAll(FILLER)) console.log(`look: "${match[0]}" often says nothing. Delete it if the meaning survives`);

const shape = (text) => {
  const own = split(text).body;
  const said = own.replace(/^>.*$/gm, "").replace(/\{\{[^}]*\}\}/g, "").replace(/\]\([^)]*\)/g, "]");
  return { heads: [...own.matchAll(/^## (.+)$/gm)].map((match) => words(match[1])), list: words(said.replace(/^#.*$/gm, "")).split(" ") };
};
if (values.archive) {
  const mine = shape(raw);
  const own = [file, values.replaces].filter(Boolean).map((path) => realpathSync(path));
  const runs = new Set(mine.list.slice(0, -9).map((_, index) => mine.list.slice(index, index + 10).join(" ")));
  for (const name of readdirSync(values.archive, { recursive: true }).map(String).filter((one) => one.endsWith(".md"))) {
    const path = join(values.archive, name);
    if (own.includes(realpathSync(path))) continue;
    const text = readFileSync(path, "utf8");
    const other = shape(text);
    const copied = other.list.slice(0, -9).map((_, index) => other.list.slice(index, index + 10).join(" ")).find((run) => runs.has(run) && !/\d{3}/.test(run));
    if (copied) fail("archive", `${name} already says "${copied}". If this draft is its new version, pass --replaces with its path`);
    const same = mine.heads.filter((head) => other.heads.includes(head));
    if (same.length > 2) fail("archive", `${name} has the same sections: ${same.join(", ")}. Let the subject choose the structure`);
  }
}

const BAR = 9.25;
const TARGET = 10;
if (!(Number(values.mark) >= BAR)) fail("visitor", `the bar is ${BAR} and can only be raised`);

const checkable = /\b(?:1[0-9]|20)\d\d\b|\d+ ?(?:%|percent)|\b(?:stud(?:y|ies)|research(?:ers)?|scientists?|doctors? (?:say|recommend|advise)|according to|Greek|Hebrew|Latin|originally|the first|the oldest|the longest|the shortest|most people|people most often|(?:[Ww]e|I) (?:have )?(?:tested|tried|surveyed|measured|interviewed|worked with|helped)|[Ii]n (?:our|my) experience|[Oo]ur (?:readers|users|customers) (?:say|tell|told|report))\b/i;
const metadata = ["title", "seo_title", "description"].map(field);
const sentences = [...metadata, ...plain.split("\n").flatMap((line) => line.replace(/^#+\s*/, "").split("|").map(part => part.trim()))].flatMap((line) => line.split(/(?<=[.!?]["”]?)\s+/)).filter((line) => checkable.test(line));

if (values.record) {
  const record = JSON.parse(readFileSync(values.record, "utf8"));
  const inText = (quote) => typeof quote === "string" && quote.trim().length > 11 && body.includes(quote);
  checkSearch(record.search ?? {}, fail, inText, { path: file, text: raw });
  checkEvidence({ record, body, outside, page: values.page, fail });
  for (const fault of toldFaults({ evidence: record.evidence, parts: body.split(/^(?=## )/m) })) fail("evidence", fault);
  if (!inText(record.answer) || body.indexOf(record.answer) > 700) fail("answer", "the exact words that answer the search must stand near the top");
  if (!inText(record.moment)) fail("moment", "the exact words that meet the reader are not in the article");
  for (const fault of openingFaults({ opening: record.opening, background: record.background, body })) fail("opening", fault);
  const claims = record.claims ?? [];
  if (claims.length < 5) fail("claims", `${claims.length} claims checked, the floor is 5`);
  const bare = (text) => String(text).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").trim();
  const claimText = (quote) => inText(quote) || (typeof quote === "string" && sentences.includes(bare(quote)) && [body, ...metadata].some(part => part.includes(quote)));
  const seenClaims = new Set();
  for (const claim of claims) {
    const key = String(claim.quote).trim().replace(/\s+/g, " ").toLowerCase();
    if (seenClaims.has(key)) fail("claims", `duplicate claim: "${short(key)}"`);
    seenClaims.add(key);
    if (!claimText(claim.quote)) fail("claims", `not in the article: "${short(String(claim.quote))}"`);
    if (claim.verdict !== "confirmed") fail("claims", `${claim.verdict ?? "no verdict"}: "${short(String(claim.quote))}"`);
    for (const [name, what] of [["opened", "the source that was opened"], ["says", "what the source says"], ["against", "what was looked for that would prove it wrong"]]) if (typeof claim[name] !== "string" || claim[name].trim().length < 8) fail("claims", `"${short(String(claim.quote))}" lacks ${what}`);
  }
  for (const line of sentences) if (!claims.some((claim) => claimText(claim.quote) && bare(claim.quote) === line.trim())) fail("claims", `nobody checked: "${short(line)}"`);
  const readings = (kind) => (existsSync(values.readings) ? readdirSync(values.readings).filter((name) => name.startsWith(kind) && name.endsWith(".json")).sort((one, two) => one.localeCompare(two, "en", { numeric: true })).map((name) => JSON.parse(readFileSync(join(values.readings, name), "utf8"))) : []);
  const planted = record.planted ?? [];
  const distinct = (key) => new Set(planted.map(row => words(String(row[key])))).size === planted.length;
  if (!distinct("real") || !distinct("false") || planted.some(row => words(String(row.real)) === words(String(row.false)))) fail("facts", "plant distinct changes in separate passages");
  let copy = raw;
  for (const { real, false: wrong } of planted) {
    if (!real || !wrong || !copy.includes(real)) fail("facts", `a planted mistake does not stand on real words: "${short(String(real))}"`);
    else copy = copy.replace(real, () => wrong);
  }
  if (planted.length < 2) fail("facts", `${planted.length} mistakes planted, plant 2 to test the reader`);
  const id = (name) => typeof name === "string" ? name.trim().toLowerCase() : "";
  const editor = readings("editor").at(-1);
  const facts = readings("facts").at(-1);
  const staff = [record.writer, editor?.by, facts?.by].map(id);
  checkEditor({ editor, writer: record.writer, directory: values.readings, textHash, readings, inText, fail, words, short, id });
  const same = readings("visitor").filter((one) => one.text === textHash);
  for (const one of same) {
    if (!id(one.by) || staff.includes(id(one.by))) fail("visitor", "each mark needs an independent visitor");
    if (!Number.isFinite(one.mark) || one.mark < 0 || one.mark > 10) fail("visitor", "mark must be a number from 0 to 10");
    else if (one.mark < 8) fail("visitor", `${one.by} gave ${one.mark}, individual floor is 8`);
    checkTask(one.task, "visitor task", inText, fail);
    if (!inText(one.remember)) fail("memory", `${one.by} could not name a line they would remember`);
    if (String(one.send ?? "").trim().length < 15) fail("memory", `${one.by} would send it to nobody`);
  }
  checkListener({ listener: readings("listener").at(-1), staff: [...staff, ...same.map((one) => id(one.by))], textHash, heads: [...body.matchAll(/^## (.+)$/gm)].map((match) => match[1]), directory: values.readings, fail, id, words });
  checkPerson({ person: readings("person").at(-1), staff: [...staff, ...same.map((one) => id(one.by))], textHash, body, directory: values.readings, fail, id, words });
  const names = new Set(same.map((one) => id(one.by)));
  if (names.size !== same.length) fail("visitor", "duplicate visitor on this text");
  if (names.size < 2) fail("visitor", `${names.size} visitors read this exact text, 2 are needed, so one kind reader cannot pass it`);
  const mean = same.reduce((sum, one) => sum + Number(one.mark), 0) / same.length;
  if (names.size > 1 && !(mean >= Number(values.mark))) fail("visitor", `${same.map((one) => one.mark).join(", ")} on this text, the bar for all of them together is ${values.mark}`);
  if (names.size > 1) console.log(`visitors: ${mean.toFixed(2)} (bar ${values.mark}, target ${TARGET})${mean >= Number(values.mark) && mean < TARGET ? ". Passes, but below the target: try the changes they named" : ""}`);
  for (const [kind, text] of [["facts", hashOf(copy)], ["visitor", textHash]]) {
    const reading = kind === "facts" ? facts : readings(kind).at(-1);
    if (!reading) {
      fail(kind, `no ${kind}*.json in ${values.readings}. The reader writes it`);
      continue;
    }
    if (!id(reading.by) || !id(record.writer) || id(reading.by) === id(record.writer)) fail(kind, "the reader is the writer, or one of them has no name");
    if (reading.text !== text) fail(kind, `read another text (${reading.text}); this one is ${text}. Read it again`);
    if (kind === "facts") {
      if (id(reading.by) === id(editor?.by)) fail(kind, "the fact reader is the editor");
      const found = new Set();
      for (const finding of reading.wrong ?? []) {
        if (!id(finding.opened) || !id(finding.why)) fail(kind, "each finding needs its source and reason");
        if (!id(finding.quote) || !copy.includes(finding.quote)) fail(kind, "quote the exact altered copy");
        else found.add(finding.quote);
      }
      for (const { false: wrong } of planted) {
        const hit = [...found].find(quote => quote.includes(wrong));
        if (hit) found.delete(hit);
        else fail(kind, `the reader missed a planted mistake, so the reading proves nothing: "${short(String(wrong))}"`);
      }
      for (const one of reading.wrong ?? []) if (String(one.quote ?? "").trim().length > 7 && body.includes(one.quote) && !(record.answered ?? []).some((answer) => answer.quote === one.quote && String(answer.why ?? "").trim().length > 20)) fail(kind, `still in the text: "${short(one.quote)}". Fix it, or say in "answered" why it is right`);
    }
  }
} else console.log(`draft check: ${sentences.length} sentences need a source in the record`);

for (const problem of problems) console.log(problem);
console.log(problems.length ? `${problems.length} to fix. Not verified.` : values.record ? `verified: ${textHash}` : "text rules pass. Not verified without --record.");
process.exitCode = problems.length ? 1 : 0;
