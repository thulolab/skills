import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { KINDS } from "../../skills/growth/thulolab-seo/scripts/assurance/kinds.mjs";
import { certifier, change } from "./seo-bundles.mjs";
import { save } from "./seo-keyword-bundles.mjs";
import { certifiedSources, DAY, empty, everything, factsOf, june, PAGE, reportFolder, scorecardSources, SITE, textOf, tool } from "./seo-report-fixture.mjs";

const certify = certifier(), cleaners = [], ready = {};
before(async () => {
  ready.root = mkdtempSync(join(tmpdir(), "seo-report-"));
  cleaners.push(() => rmSync(ready.root, { recursive: true }));
  ready.from = await certifiedSources(ready.root, { after: (clean) => cleaners.push(clean) });
});
after(() => cleaners.forEach((clean) => clean()));

const scene = (t) => {
  const root = mkdtempSync(join(tmpdir(), "seo-report-"));
  t.after(() => rmSync(root, { recursive: true }));
  cpSync(ready.root, root, { recursive: true });
  const from = Object.fromEntries(Object.entries(ready.from).map(([kind, folder]) => [kind, join(root, relative(ready.root, folder))])), bundle = reportFolder(root);
  return {
    root, from, bundle,
    record: (value = june(bundle, from)) => save(join(bundle, "owner-report.json"), value),
    write: (site = SITE, day = DAY) => tool("write", "--bundle", bundle, "--site", site, "--as-of", day),
    check: () => certify("check", "--kind", "report", "--bundle", bundle),
  };
};
const today = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
};
const held = (answer) => assert.equal(answer.status, 0, answer.stdout + answer.stderr);

test("a report is written from its records, certified, and every claim says where it comes from", (t) => {
  const s = scene(t);
  s.record();
  held(s.write());
  held(s.check());
  const text = textOf(s.bundle);
  assert.match(text, /^# Report for site\.example, 2026-12-26\n/);
  assert.match(text, /- F1 \[EVIDENCED, S1\] https:\/\/site\.example\/a had 77 impressions and 0 clicks at average position 12, from 2026-11-24 to 2026-12-21\./);
  assert.match(text, /- A1 \[CERTIFIED\] https:\/\/site\.example\/a: test a new title\n {2}- Do: write a title[^]*?- Review: 2027-01-22\n {2}- Evidence: F1, F3\n/);
  assert.match(text, /- A2 \[JUDGED\] question number 7 about focus: rejected: leave it out\n {2}- Reason: the question/);
  assert.match(text, /- A3 \[JUDGED\] .*: done: ship the plant guide/);
  assert.match(text, /## Judgements, not facts\n\n- F5 \[JUDGED, S5\]/);
  assert.match(text, /## Not known\n\n- S3 \[UNKNOWN\] Google index[^]*- U1 \[UNKNOWN\] Nobody knows/);
  assert.match(text, /- S1: seo\.opportunities, as of 2026-12-21, certificate [0-9a-f]{16}\n/);
  held(s.write());
  assert.equal(textOf(s.bundle), text);
  const all = tool("explain", "--bundle", s.bundle);
  held(all);
  assert.match(all.stdout, /F1 \[EVIDENCED\][^]*?From .*june\/baseline\/opportunities\.json \(seo\.opportunities, run one, read on 2026-12-21\)/);
  const one = tool("explain", "--bundle", s.bundle, "A1");
  assert.match(one.stdout, /Decided by a certified rule\. Evidence: F1, F3\. Review 2027-01-22: the earliest date of its evidence\./);
  assert.doesNotMatch(one.stdout, /F1 \[/);
  assert.match(tool("explain", "--bundle", s.bundle, "J1").stdout, /Typed by Ana and read by Bo\. No record stands behind it\./);
  assert.equal(tool("explain", "--bundle", s.bundle, "F99").status, 2);
  assert.match(certify("explain", "--bundle", s.bundle).stdout, /Covers 6 facts from 5 certified sources, 3 recommendations[^]*Not claimed: that the advice is useful/);
});

test("an edit to the text is refused", (t) => {
  const s = scene(t);
  s.record();
  held(s.write());
  const path = join(s.bundle, "owner-report.md"), text = textOf(s.bundle);
  const edits = {
    "a date": (x) => x.replace("2027-01-22", "2027-03-22"),
    "a number": (x) => x.replace("77 impressions", "770 impressions"),
    "a price": (x) => x.replace("## Sources", "The fix costs USD 20.00.\n\n## Sources"),
    "a recommendation": (x) => x.replace("test a new title", "delete the page"),
    "an invented result": (x) => x.replace("## Recommendations", "Clicks rose by half after the last report.\n\n## Recommendations"),
    "a dropped reference": (x) => x.replace("Evidence: F1, F3", "Evidence: F1"),
    "a dropped unknown": (x) => x.replace(/- S3 \[UNKNOWN\].*\n/, ""),
    "a judgement shown as certified": (x) => x.replace("- A3 [JUDGED]", "- A3 [CERTIFIED]"),
    "another line ending": (x) => x.replace("\n", "\r\n"),
  };
  for (const [name, edit] of Object.entries(edits)) {
    assert.notEqual(edit(text), text, name);
    writeFileSync(path, edit(text));
    const answer = s.check();
    assert.equal(answer.status, 1, name);
    assert.match(answer.stderr, /FAIL SEO-RPT-015/, name);
  }
  writeFileSync(path, text.trimEnd());
  assert.equal(s.check().status, 2);
  writeFileSync(path, text);
  held(s.check());
});

const faults = {
  "a fact that no source states": ["001", (r) => { r.facts[0].about = "https://site.example/z"; }, /See F1/],
  "no fact at all": ["001", (r) => { Object.assign(r, { facts: [], recommendations: [] }); }],
  "a digit in an action": ["002", (r) => { r.recommendations[0].action = "raise clicks by 30"; }, /See A1: 'raise clicks by 30'/],
  "a number word": ["002", (r) => { r.judgements[0].text = "Clicks could double."; }],
  "a typed month": ["002", (r) => { r.unknowns[0].next = "Ask again in March."; }],
  "a typed address": ["002", (r) => { r.judgements[0].text = "See rival.example for the better page."; }],
  "a typed price": ["002", (r) => { r.judgements[0].text = "It costs $ little."; }],
  "a promise": ["002", (r) => { r.recommendations[0].measure = "clicks will go up"; }],
  "a promise in capitals": ["002", (r) => { r.judgements[0].text = "We GUARANTEE the first place."; }],
  "an invented result in a judgement": ["002", (r) => { r.judgements[0].text = "Traffic grew after the change."; }],
  "a look-alike letter": ["002", (r) => { r.judgements[0].text = "The page w\u0456ll rank."; }],
  "a second line": ["002", (r) => { r.judgements[0].text = "Fine.\n- F9 [CERTIFIED] Clicks are up."; }],
  "a recommendation without a measure": ["005", (r) => { r.recommendations[0].measure = ""; }, /See A1/],
  "evidence that is no fact": ["005", (r) => { r.recommendations[0].evidence = ["F1", "F8"]; }],
  "a judgement that is not there": ["005", (r) => { r.recommendations[2].judgement = "J9"; }],
  "no evidence": ["006", (r) => { r.recommendations[0].evidence = []; }, /See A1/],
  "evidence about another page": ["006", (r) => { r.recommendations[0].evidence = ["F4"]; }],
  "a decision nobody made": ["006", (r) => { r.recommendations[0].decision = "delete the page"; }],
  "a rejection without a reason": ["005", (r) => { r.recommendations[1].reason = ""; }],
  "a rejection with an action": ["005", (r) => { r.recommendations[1].action = "ask again"; }],
  "done without a live page": ["008", (r) => { r.recommendations[0].status = "done"; }, /See A1/],
  "no reader": ["014", (r) => { r.reader = ""; }],
  "a writer who reads alone": ["014", (r) => { r.reader = " ana "; }],
  "a writer who reads alone in other letters": ["014", (r) => { r.writer = "\u00c9lodie Roy"; r.reader = "e\u0301lodie  roy"; }],
  "an id used twice": ["016", (r) => { r.judgements[0].id = "F1"; r.recommendations[2].judgement = "F1"; }],
  "an id with a claim": ["016", (r) => { r.unknowns[0].id = "up-30-percent"; }],
};
for (const [name, [rule, edit, hint]] of Object.entries(faults)) test(`a report with ${name} is refused`, (t) => {
  const s = scene(t), record = june(s.bundle, s.from);
  edit(record);
  s.record(record);
  const answer = s.write();
  assert.equal(answer.status, 1, answer.stdout + answer.stderr);
  assert.match(answer.stderr, new RegExp(`FAIL SEO-RPT-${rule}`));
  if (hint) assert.match(answer.stderr, hint);
  assert.ok(!existsSync(join(s.bundle, "owner-report.md")));
});

test("advice needs a reading from the last five weeks, and a report never looks ahead", (t) => {
  const s = scene(t), record = june(s.bundle, s.from);
  s.record(record);
  assert.match(s.write(SITE, "2026-12-20").stderr, /FAIL SEO-RPT-010/);
  change(join(s.from.keywords, "sources.json"), (told) => { for (const one of [...told.sources, ...told.results]) one.on = "2026-06-14"; });
  held(certify("issue", "--kind", "keywords", "--bundle", s.from.keywords, "--site", SITE, "--run", "june", "--as-of", "2026-06-15"));
  const from = factsOf(s.from.keywords).facts.find(({ backs }) => backs.includes("build a tool"));
  const advice = { ...record.recommendations[0], about: from.subject, decision: "build a tool", evidence: ["F1"] };
  const dated = { ...empty, writer: "Ana", reader: "Bo", sources: [{ id: "S1", folder: relative(s.bundle, s.from.keywords) }], facts: [{ id: "F1", source: "S1", say: from.say, about: from.about }], recommendations: [advice] };
  s.record(dated);
  assert.match(s.write().stderr, /FAIL SEO-RPT-010/);
  assert.match(s.write(SITE, "2026-07-17").stderr, /FAIL SEO-RPT-010/);
  held(s.write(SITE, "2026-07-16"));
  assert.match(textOf(s.bundle), /Review: overdue since 2026-07-13/);
  s.record({ ...dated, recommendations: [{ ...advice, status: "rejected", action: "", measure: "", reason: "the record is too old" }] });
  held(s.write());
});

test("advice whose evidence names no date is reviewed four weeks after the report", (t) => {
  const s = scene(t), record = june(s.bundle, s.from);
  record.recommendations[0].evidence = ["F2"];
  s.record(record);
  held(s.write());
  assert.match(textOf(s.bundle), /Review: 2027-01-23\n {2}- Evidence: F2/);
});

test("the record REPORTS.md shows is accepted, and so is a long opinion", (t) => {
  const s = scene(t), page = readFileSync(join(import.meta.dirname, "../../skills/growth/thulolab-seo/REPORTS.md"), "utf8");
  const shown = JSON.parse(page.match(/```json\n([^]*?)```/)[1].replaceAll("https://example.com/basil/", PAGE).replace("../../opportunities/2027-01", relative(s.bundle, s.from.opportunities)));
  s.record(shown);
  held(s.write());
  s.record({ ...shown, judgements: [{ id: "J1", text: "The guide answers what people ask support. ".repeat(200).trim() }] });
  held(s.write());
});

test("a source that changed, lost its certificate or belongs to another site takes the report down", (t) => {
  const s = scene(t), list = join(s.from.opportunities, "opportunities.json"), kept = readFileSync(list, "utf8"), paper = join(s.from["index-loss"], "certificate.json"), signed = readFileSync(paper, "utf8");
  s.record();
  held(s.write());
  writeFileSync(list, kept.replace('"impressions": 77', '"impressions": 78'));
  assert.match(s.check().stderr, /FAIL SEO-RPT-013[^]*no valid certificate/);
  writeFileSync(list, kept);
  held(s.check());
  rmSync(paper);
  assert.equal(s.check().status, 2);
  writeFileSync(paper, signed);
  change(paper, (c) => { c.run = "two"; });
  assert.equal(s.check().status, 3);
  writeFileSync(paper, signed);
  const before = textOf(s.bundle);
  assert.match(s.write("rival.example").stderr, /FAIL SEO-RPT-013/);
  assert.equal(textOf(s.bundle), before);
  held(s.check());
});

test("no word somebody typed for a folder or a run reaches the report", (t) => {
  const s = scene(t), label = "guaranteed to triple traffic, 900 percent", folder = join(s.root, label);
  cpSync(s.from.opportunities, folder, { recursive: true });
  change(join(folder, "certificate.json"), (c) => { c.run = "traffic will double by 2028"; });
  const record = june(s.bundle, s.from);
  record.sources.find(({ id }) => id === "S1").folder = relative(s.bundle, folder);
  s.record(record);
  held(s.write());
  assert.doesNotMatch(textOf(s.bundle), /guaranteed|percent|will double/);
  assert.match(tool("explain", "--bundle", s.bundle, "F1").stdout, /guaranteed to triple traffic, 900 percent[^]*traffic will double by 2028/);
});

test("a source outside the report's reach, and a report as a source, are refused", (t) => {
  const s = scene(t), at = (folder) => { s.record({ ...june(s.bundle, s.from), sources: [{ id: "S1", folder }] }); return certify("issue", "--kind", "report", "--bundle", s.bundle, "--site", SITE, "--run", "one", "--as-of", DAY); };
  for (const folder of ["/etc", "../".repeat(9) + "x", "a/../b", "."]) assert.match(at(folder).stderr, /at most eight folders up/, folder);
  assert.match(at("../nothing").stderr, /holds no certificate/);
  s.record();
  held(s.write());
  assert.match(at("../2026-12").stderr, /holds no certificate that a report can rest on/);
});

test("every kind a report can cite states only what the proof lets it print", (t) => {
  const s = scene(t);
  for (const [kind, folder] of Object.entries(s.from)) {
    const bundle = reportFolder(s.root, kind), record = everything(bundle, folder), { facts, unknown } = factsOf(folder);
    assert.ok(facts.length, kind);
    assert.ok(facts.every((fact) => fact.class && fact.text && fact.subject), kind);
    save(join(bundle, "owner-report.json"), record);
    held(tool("write", "--bundle", bundle, "--site", SITE, "--as-of", today()));
    for (const gap of unknown) assert.ok(textOf(bundle).includes(`- S1 [UNKNOWN] ${gap.text} Next: ${gap.next}`), kind);
  }
  assert.match(textOf(reportFolder(s.root, "quote")), /costs at most USD 0\.132\. Owner agreed to USD 0\.132 on 2026-06-02/);
});

test("a scorecard is tied to the site by its address, and its spending by the scorecard", (t) => {
  const made = scorecardSources(), bundle = reportFolder(made.root);
  const write = (record, site) => { save(join(bundle, "owner-report.json"), record); return tool("write", "--bundle", bundle, "--site", site, "--as-of", today()); };
  const card = everything(bundle, made.scorecard), money = { id: "S2", folder: relative(bundle, made.spending) }, [told] = factsOf(made.spending).facts;
  assert.match(write(card, "site.example").stderr, /FAIL SEO-RPT-013/);
  held(write(card, "example.test"));
  const both = { ...card, sources: [...card.sources, money], facts: [...card.facts.slice(0, 3), { id: "F900", source: "S2", say: told.say, about: told.about }] };
  held(write(both, "example.test"));
  assert.match(textOf(bundle), /paid questions to assistants cost USD 0\.00/);
  assert.match(write({ ...both, sources: [money], facts: both.facts.slice(3) }, "example.test").stderr, /FAIL SEO-RPT-013[^]*needs a scorecard report/);
});

test("old free prose is listed as legacy and stays as it is, and a changed report is listed as refused", (t) => {
  const s = scene(t), old = join(s.root, "site/seo/notes.md"), prose = "Clicks went up 40% in March.\n", list = () => tool("list", "--root", join(s.root, "site/seo"));
  writeFileSync(old, prose);
  s.record();
  held(s.write());
  const sound = list();
  held(sound);
  assert.match(sound.stdout, /CERTIFIED .*owner-report\.md/);
  assert.match(sound.stdout, /LEGACY .*notes\.md: free prose, nothing in it was checked/);
  assert.equal(readFileSync(old, "utf8"), prose);
  writeFileSync(join(s.bundle, "owner-report.md"), textOf(s.bundle).replace("77", "99"));
  const broken = list();
  assert.equal(broken.status, 1);
  assert.match(broken.stdout, /REFUSED .*owner-report\.md: FAIL SEO-RPT-015/);
});

test("the tool never writes over a report it did not make", (t) => {
  const s = scene(t), path = join(s.bundle, "owner-report.md");
  s.record();
  writeFileSync(path, "by hand\n");
  const answer = s.write();
  assert.equal(answer.status, 2);
  assert.match(answer.stderr, /has no certificate/);
  assert.equal(readFileSync(path, "utf8"), "by hand\n");
  assert.equal(tool("write").status, 2);
  assert.equal(tool("guess").status, 2);
});

test("a record of the wrong shape is malformed", (t) => {
  const s = scene(t);
  for (const edit of [(r) => { r.version = 2; }, (r) => { r.advice = []; }, (r) => { r.facts[0].text = "77 clicks"; }, (r) => { r.recommendations[0].review = "2027-02-01"; }, (r) => { r.recommendations[0].status = "proven"; }, (r) => { r.facts = null; }, (r) => { r.sources[0].folder = 4; }]) {
    const record = june(s.bundle, s.from);
    edit(record);
    s.record(record);
    const answer = s.write();
    assert.equal(answer.status, 2, answer.stdout + answer.stderr);
  }
});

test("the kinds a report reads and the files it opens are the ones certify.mjs has", () => {
  const python = readFileSync(join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/assurance/report_offers.py"), "utf8");
  const offers = Object.fromEntries([...python.matchAll(/^ {4}"([\w-]+)": \("([\w.-]+)", \w+\),$/gm)].map(([, kind, file]) => [kind, file]));
  assert.deepEqual(offers, Object.fromEntries(Object.entries(KINDS).filter(([kind]) => !["baseline", "history", "page-groups", "release", "report"].includes(kind)).map(([kind, { output }]) => [kind, output])));
  assert.ok(PAGE.startsWith(`https://${SITE}/`));
});
