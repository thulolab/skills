import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkRounds, joinParts, readingsIn, verdictOf } from "../../skills/growth/thulolab-article/scripts/finish.mjs";
import { fixture, url } from "./article-work.mjs";
import { addDays, certifier } from "./seo-bundles.mjs";

const certify = certifier(), home = mkdtempSync(join(tmpdir(), "article-certificates-"));
after(() => rmSync(home, { recursive: true, force: true }));
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const put = (path, value) => writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
const edit = (path, change) => { const value = json(path); change(value); put(path, value); };
const work = fixture({ after });
const finished = work.finish();
let copies = 0;

const copy = (change = () => {}) => {
  const dir = join(home, String(copies += 1));
  cpSync(work.write.folder, dir, { recursive: true });
  rmSync(join(dir, "build"), { recursive: true });
  const at = (...names) => join(dir, ...names);
  const bundle = {
    at,
    record: (change) => edit(at("record.json"), change),
    reading: (name, change) => edit(at("readings", name), change),
    issue: (site = "site.example") => certify("issue", "--kind", "article", "--bundle", dir, "--site", site, "--run", "r"),
    check: () => certify("check", "--kind", "article", "--bundle", dir),
    rounds: () => {
      const readings = readingsIn(at("readings")), record = joinParts(json(at("record.json")), dir);
      const drafts = record.rounds.map((_, index) => { const body = readFileSync(at("rounds", `${index + 1}.md`), "utf8"); return { body, hash: hash(body) }; });
      checkRounds(record, readings, drafts, readFileSync(at("article.md"), "utf8"));
      return verdictOf(record, readings, json(at("quotes.json")).quotes.length);
    },
  };
  change(bundle);
  return bundle;
};
const hash = (text) => {
  const [, front, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/), head = (name) => front.match(new RegExp(`^${name}: *"?(.*?)"?$`, "m"))?.[1] ?? "";
  return createHash("sha256").update([head("title"), head("seo_title"), head("description")].join("\n") + "\n" + body.trim()).digest("hex").slice(0, 16);
};
const refused = (answer, code, pattern) => {
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  assert.match(answer.stderr, pattern);
};

test("finish.mjs writes the verdict, and it passes only with its certificate", () => {
  assert.equal(finished.code, 0, finished.out);
  assert.match(finished.out, /CERTIFIED seo\.article for site\.example[\s\S]*Article checks passed/);
  const one = copy(), verdict = json(one.at("verdict.json"));
  assert.equal(one.check().status, 0);
  assert.deepEqual(verdict, one.rounds());
  assert.equal(verdict.url, url);
  assert.equal(verdict.readBy.length, 7);
  const told = certify("explain", "--bundle", one.at()).stdout;
  assert.match(told, /after 2 rounds\. JUDGED by 7 people[\s\S]*1 quotations matched/);
  assert.match(told, /Not claimed: that the claims are true/);
});

const withFinding = (bundle) => {
  const text = readFileSync(bundle.at("article.md"), "utf8"), earlier = text.replace("If the soil is damp, wait until it dries. ", ""), id = hash(earlier);
  put(bundle.at("rounds", "1.md"), earlier);
  bundle.record((record) => {
    Object.assign(record.rounds[0], { text: id, findings: [{ id: "wet", quote: "Wet roots can rot.", problem: "What should I do now?" }] });
    for (const file of record.rounds[0].panel) bundle.reading(file, (one) => { if (!file.startsWith("facts")) one.text = id; });
    record.rounds[1].retests = [{ id: "wet", change: "Said what to do", by: json(bundle.at("readings", record.rounds[1].panel[0])).by, outcome: "Chose to wait", quote: "If the soil is damp, wait until it dries.", result: "resolved" }];
  });
};
const last = (bundle, role) => json(bundle.at("record.json")).rounds[1].panel.filter((file) => file.startsWith(role))[0];

const harsh = (bundle) => ({ ...json(bundle.at("readings", last(bundle, "visitor"))), by: "a harsh reader", mark: 2, blockers: ["Wrong about damp soil"] });

const rounds = {
  "one round": ["002", (b) => b.record((r) => { r.rounds.pop(); })],
  "a panel without a listener": ["002", (b) => b.record((r) => { r.rounds[1].panel = r.rounds[1].panel.filter((file) => !file.startsWith("listener")); })],
  "a visitor who came alone": ["002", (b) => b.record((r) => { r.rounds[1].panel = r.rounds[1].panel.filter((file) => file !== last(b, "visitor")); })],
  "a reading nobody mentions": ["002", (b) => put(b.at("readings", "visitor-99.json"), { ...json(b.at("readings", last(b, "visitor"))), by: "forgotten" })],
  "a low mark under a name without a number": ["002", (b) => put(b.at("readings", "visitor9.json"), harsh(b))],
  "a low mark under a name that starts with another word": ["002", (b) => put(b.at("readings", "rejected-visitor-9.json"), harsh(b))],
  "a low mark in a file that is not JSON by name": ["002", (b) => put(b.at("readings", "visitor-9.json.bak"), harsh(b))],
  "a low mark in a folder below the readings": ["002", (b) => { mkdirSync(b.at("readings", "old")); put(b.at("readings", "old", "visitor-9.json"), harsh(b)); }],
  "two visitors with one task": ["002", (b) => { for (const file of json(b.at("record.json")).rounds[1].panel.filter((one) => one.startsWith("visitor"))) b.reading(file, (one) => { one.task.scenario = "The same plant"; }); }],
  "a reader of another text": ["002", (b) => b.reading(last(b, "editor"), (one) => { one.text = "0123456789abcdef"; })],
  "one person in two roles": ["003", (b) => b.reading(last(b, "listener"), (one) => { one.by = json(b.at("readings", last(b, "person"))).by.toUpperCase(); })],
  "the writer as a reader": ["003", (b) => b.reading(last(b, "visitor"), (one) => { one.by = "Writer"; })],
  "one person whose name has another space": ["003", (b) => { b.reading(last(b, "visitor"), (one) => { one.by = "Sam Lee"; }); b.reading(last(b, "listener"), (one) => { one.by = "sam\u00a0 lee"; }); }],
  "a finding nobody retested": ["004", (b) => { withFinding(b); b.record((r) => { r.rounds[1].retests = []; }); }],
  "a finding still open at the end": ["004", (b) => { withFinding(b); b.record((r) => { r.rounds[1].retests[0].result = "open"; r.rounds[1].findings = r.rounds[0].findings; }); }],
  "a retest by somebody outside the panel": ["004", (b) => { withFinding(b); b.record((r) => { r.rounds[1].retests[0].by = "a friend"; }); }],
  "a retest of words that are not there": ["004", (b) => { withFinding(b); b.record((r) => { r.rounds[1].retests[0].quote = "Water it every morning."; }); }],
  "a failed draft nobody changed": ["004", (b) => { withFinding(b); const text = readFileSync(b.at("article.md"), "utf8"); put(b.at("rounds", "1.md"), text); b.record((r) => { r.rounds[0].text = hash(text); for (const file of r.rounds[0].panel) b.reading(file, (one) => { if (!file.startsWith("facts")) one.text = hash(text); }); }); }],
  "a visitor who failed the task in the last round": ["004", (b) => b.reading(last(b, "visitor"), (one) => { one.task.passed = false; })],
  "a visitor below 8 in the last round": ["004", (b) => b.reading(last(b, "visitor"), (one) => { one.mark = 7.9; })],
  "an editor who holds the page": ["004", (b) => b.reading(last(b, "editor"), (one) => { one.blockers = ["The ending is missing"]; })],
  "a draft edited after the last panel": ["001", (b) => put(b.at("article.md"), readFileSync(b.at("article.md"), "utf8").replace("Choose a bright sill.", "Choose a bright sill. Turn it weekly."))],
};
for (const [name, [property, harm]] of Object.entries(rounds)) test(`${name} is refused by the proved checker and by finish.mjs`, () => {
  const one = copy(harm);
  refused(one.issue(), 1, new RegExp(`FAIL SEO-ART-${property}`));
  refused(one.check(), 1, new RegExp(`FAIL SEO-ART-${property}`));
  assert.throws(one.rounds);
});

test("the answer is looked for in the article and never in its front matter", () => {
  const tagged = (bundle) => { for (const file of ["article.md", "rounds/1.md", "rounds/2.md"]) put(bundle.at(file), readFileSync(bundle.at(file), "utf8").replace("---\n", `---\ntags: [${"plant care, ".repeat(70)}basil]\n`)); };
  const long = copy(tagged).issue();
  assert.equal(long.status, 0, long.stderr);
  const meta = readFileSync(work.write.folder + "/article.md", "utf8").match(/^description: *"?(.*?)"?$/m)[1], body = readFileSync(work.write.folder + "/article.md", "utf8").split("\n---\n")[1];
  assert.ok(meta.length > 11 && !body.includes(meta), meta);
  refused(copy((b) => b.record((r) => { r.answer = meta; })).issue(), 1, /FAIL SEO-ART-008/);
  refused(copy((b) => b.record((r) => { r.moment = meta; })).issue(), 1, /FAIL SEO-ART-008/);
  refused(copy((b) => b.reading(last(b, "editor"), (one) => { one.questions[0].where = meta; })).issue(), 1, /FAIL SEO-ART-006/);
});

test("a finding that was fixed and retested, and a third round, are accepted by both", () => {
  const closed = copy(withFinding);
  put(closed.at("verdict.json"), closed.rounds());
  assert.equal(closed.issue().status, 0);
  const third = copy((b) => b.record((record) => {
    const panel = record.rounds[1].panel.map((file, index) => {
      const name = file.replace(/-\d+/, `-${index + 20}`);
      put(b.at("readings", name), { ...json(b.at("readings", file)), by: `third reader ${index}` });
      return name;
    });
    record.readers = record.readers.map((one, index) => ({ ...one, by: json(b.at("readings", panel.filter((file) => file.startsWith("visitor"))[index])).by }));
    record.rounds.push({ ...record.rounds[1], panel });
    cpSync(b.at("rounds", "2.md"), b.at("rounds", "3.md"));
  }));
  refused(third.issue(), 1, /FAIL SEO-ART-001/);
  put(third.at("verdict.json"), third.rounds());
  assert.equal(third.issue().status, 0);
});

const facts = {
  "a frozen question the editor dropped": ["006", (b) => b.reading(last(b, "editor"), (one) => { one.questions.shift(); })],
  "a frozen question the editor reworded": ["006", (b) => b.reading(last(b, "editor"), (one) => { one.questions[0].question = "Is basil nice?"; })],
  "a question answered in part": ["006", (b) => b.reading(last(b, "editor"), (one) => { one.questions[0].score = 2; })],
  "an answer that is not in the text": ["006", (b) => b.reading(last(b, "editor"), (one) => { one.questions[0].where = "Water it every morning."; })],
  "a part rated 2": ["007", (b) => b.reading(last(b, "editor"), (one) => { one.ratings.economy = 2; })],
  "a total of 89": ["007", (b) => b.reading(last(b, "editor"), (one) => { Object.assign(one.ratings, { coverage: 3, evidence: 3, explanation: 4, payoff: 4, promise: 4, limits: 4, contribution: 3, economy: 4 }); })],
  "four claims": ["008", (b) => b.record((r) => { r.claims.pop(); })],
  "a claim the article does not make": ["008", (b) => b.record((r) => { r.claims[0].quote = "Water basil every morning"; })],
  "a claim nobody confirmed": ["008", (b) => b.record((r) => { r.claims[0].verdict = "unclear"; })],
  "one claim told twice": ["008", (b) => b.record((r) => { r.claims[0] = r.claims[1]; })],
  "a quotation with another word": ["009", (b) => edit(b.at("quotes.json"), (q) => { q.quotes[0].source.passage = "Basil likes cold feet and a dry collar."; })],
  "a quotation read tomorrow": ["009", (b) => edit(b.at("quotes.json"), (q) => { q.quotes[0].source.read = "2999-01-01"; })],
  "a search for another query": ["010", (b) => edit(b.at("search-page.json"), (s) => { s.query = "grow mint"; })],
  "a search page of last year": ["010", (b) => edit(b.at("search-page.json"), (s) => { s.on = "2025-01-01"; })],
  "two ranking sites": ["010", (b) => b.record((r) => { r.search.ranking[2].site = r.search.ranking[1].site; })],
  "a fact reader who found neither planted error": ["013", (b) => b.reading(last(b, "facts"), (one) => { one.wrong = []; })],
  "a fact reader who found one planted error": ["013", (b) => b.reading(last(b, "facts"), (one) => { one.wrong.pop(); })],
  "one finding told twice for two planted errors": ["013", (b) => b.reading(last(b, "facts"), (one) => { one.wrong = [one.wrong[0], one.wrong[0]]; })],
  "a fact reader of an unchanged copy": ["013", (b) => b.reading(last(b, "facts"), (one) => { one.text = json(b.at("verdict.json")).text; })],
  "a record that plants no overstatement": ["013", (b) => b.record((r) => { r.planted[1].kind = "context"; })],
  "a planted error that replaces nothing": ["013", (b) => b.record((r) => { r.planted[0].real = "words nobody wrote"; })],
  "claims of one letter": ["008", (b) => b.record((r) => { r.claims = ["W", "a", "t", "e", "r"].map((quote) => ({ ...r.claims[0], quote })); })],
  "a claim cut out of a sentence": ["008", (b) => b.record((r) => { r.claims[0].quote = "Wet roots"; })],
  "a quotation while quotes.json is gone": ["009", (b) => { rmSync(b.at("quotes.json")); edit(b.at("verdict.json"), (v) => { v.quotations = 0; }); }],
  "a search page with a date, a country and a query alone": ["010", (b) => edit(b.at("search-page.json"), (s) => { for (const key of Object.keys(s)) if (!["on", "country", "query"].includes(key)) delete s[key]; })],
  "a ranking site that the search page does not show": ["010", (b) => b.record((r) => { r.search.ranking[2].site = "https://typed.example/basil"; })],
  "a ranking page read last year": ["010", (b) => edit(b.at("search-page.json"), (s) => { s.ranking[0].read = "2025-01-01"; })],
  "a search result read last year": ["010", (b) => edit(b.at("search-page.json"), (s) => { s.listings[0].read = "2025-01-01"; })],
  "a search volume read last year": ["010", (b) => edit(b.at("search-page.json"), (s) => { s.searches[0].read = "2025-01-01"; })],
  "four search results": ["010", (b) => edit(b.at("search-page.json"), (s) => { s.listings.pop(); })],
  "an older search page without a day in its rows": ["010", (b) => edit(b.at("search-page.json"), (s) => { for (const one of s.ranking) delete one.read; })],
  "a verdict with a higher score": ["001", (b) => edit(b.at("verdict.json"), (v) => { v.editor.score += 1; })],
  "a verdict with a kinder mark": ["001", (b) => edit(b.at("verdict.json"), (v) => { v.visitors[0].mark = 10; v.visitors[1].mark = 10; v.visitors[0].by = "nobody"; })],
  "a verdict that leaves a reader out": ["001", (b) => edit(b.at("verdict.json"), (v) => { v.readBy.pop(); })],
};
for (const [name, [property, harm]] of Object.entries(facts)) test(`${name} is refused by SEO-ART-${property}`, () => {
  const one = copy(harm);
  refused(one.issue(), 1, new RegExp(`FAIL SEO-ART-${property}`));
  refused(one.check(), 1, new RegExp(`FAIL SEO-ART-${property}`));
});

test("an old row that nothing rests on does not stop a certificate", () => {
  const one = copy((b) => edit(b.at("search-page.json"), (s) => {
    for (const key of ["ranking", "listings"]) s[key].push({ ...s[key][0], url: "https://older.example/basil", read: "2025-01-01" });
    s.ranking.unshift({ ...s.ranking[0], read: "2025-01-01" });
    s.searches.push({ text: "basil", kind: "autocomplete" }, { ...s.searches[0], text: "basil care", read: "2025-01-01" });
  })).issue();
  assert.equal(one.status, 0, one.stderr);
});

test("a search dated one day ahead passes, and two days ahead is refused with the allowance", () => {
  const today = new Date().toLocaleDateString("sv-SE");
  const dated = (days) => copy((b) => edit(b.at("search-page.json"), (s) => { for (const one of s.ranking) one.read = addDays(today, days); })).issue();
  assert.equal(dated(1).status, 0);
  refused(dated(2), 1, /FAIL SEO-ART-010\n.*or is dated after tomorrow.*days count in UTC/);
});

test("a short claim is accepted when it is a whole sentence", () => {
  const one = copy((b) => {
    const text = readFileSync(b.at("article.md"), "utf8").replace("Wet roots can rot.", "Wet roots can rot. Feel it."), id = hash(text);
    const planted = json(b.at("record.json")).planted.reduce((all, { real, false: wrong }) => all.replace(real, wrong), text);
    for (const file of ["article.md", "rounds/1.md", "rounds/2.md"]) put(b.at(file), text);
    b.record((r) => { for (const round of r.rounds) round.text = id; r.claims[0].quote = "Feel it."; });
    for (const file of json(b.at("record.json")).rounds.flatMap(({ panel }) => panel)) b.reading(file, (r) => { r.text = file.startsWith("facts") ? hash(planted) : id; });
    edit(b.at("verdict.json"), (v) => { v.text = id; });
  }).issue();
  assert.equal(one.status, 0, one.stderr);
});

test("another site, an unreadable record and a missing file issue nothing", () => {
  refused(copy().issue("rival.example"), 1, /FAIL SEO-ART-011/);
  for (const harm of [
    (b) => b.record((r) => { r.rounds[1].panel.push("friend-1.json"); }),
    (b) => edit(b.at("verdict.json"), (v) => { v.decision = "published"; }),
    (b) => b.reading(last(b, "visitor"), (one) => { one.mark = "10"; }),
    (b) => put(b.at("record-claims.json"), { claims: [] }),
    (b) => put(b.at("record.json"), "{"),
    (b) => put(b.at("rounds", "1.md"), "another text"),
  ]) refused(copy(harm).issue(), 2, /FAIL record/);
  refused(copy((b) => rmSync(b.at("search-page.json"))).issue(), 5, /FAIL bundle/);
  const stale = copy((b) => b.record((r) => { r.note = "added later"; }));
  refused(stale.check(), 3, /inputs/);
  assert.equal(existsSync(stale.at("certificate.json")), true);
});

test("a later reading added to the folder makes the certificate wrong, and the mark of a folder view does not", () => {
  const one = copy((b) => put(b.at("readings", "notes.json"), { text: "x" }));
  refused(one.check(), 1, /FAIL SEO-ART-002/);
  assert.equal(copy((b) => put(b.at("readings", ".DS_Store"), "x")).check().status, 0);
});
