import { join } from "node:path";
import { answerFiles, articleFiles, baselineFiles, briefFiles, groupFiles, lifecycleFiles, reportFiles } from "./bundles.mjs";

const here = import.meta.dirname;
const SEARCH_CONSOLE = "that Search Console exported these numbers, and that the file readers understood them";

const dollars = (millionths) => `${(millionths / 1e6).toFixed(6)} dollars`;
const tally = (groups) => Object.entries(Object.groupBy(groups, ({ decision }) => decision)).map(([decision, { length }]) => `${length} ${decision}`).join(", ");

const onIndex = (watch) => {
  if (!watch) return "It says nothing about pages that leave Google's index.";
  const { verdict, signals, pages } = watch.answer, { gap } = watch, named = (kind) => pages.filter((page) => page.class === kind).map((page) => page.url);
  const unknown = Object.entries(signals).filter(([, signal]) => signal.status === "UNKNOWN").map(([name, { reason }]) => `${name} ${reason}`);
  const listed = [["Left the index", named("lost")], ["Not read", named("unread")]].filter(([, urls]) => urls.length).map(([label, urls]) => ` ${label}: ${urls.join(", ")}.`);
  return `Google's index: ${verdict}.${unknown.length ? ` Not known: ${unknown.join(", ")}.` : ""}${listed.join("")} ${gap ? `${gap.pages} of ${gap.of} released pages were not inspected, so whether Google lists them is UNKNOWN` : "No build was tested, so which released pages were not inspected is UNKNOWN"}.`;
};

const byEngine = (list) => Object.entries(Object.groupBy(list, ({ engine }) => engine)).map(([engine, ones]) => `${engine} ${ones.map(({ prompt }) => prompt).join(", ")}`).join("; ");

export const answersTold = ({ engines, buyers, unanswered, open }) => ({
  asked: engines.map((engine) => `${buyers.length - unanswered.filter((one) => one.engine === engine && buyers.includes(one.prompt)).length} of ${buyers.length} buyer prompts answered on ${engine}`),
  unknown: unanswered.length ? `UNKNOWN without a first answer: ${byEngine(unanswered)}` : "",
  left: open.length ? `Open: ${[...new Set(open.map(({ engine, prompt, why }) => `${engine} ${prompt} ${why}`))].join(", ")}` : "",
});

const answersIn = ({ engines, terms, unanswered, open }) => {
  const { asked, unknown, left } = answersTold({ engines: engines.map(({ engine }) => engine), buyers: terms.buyers, unanswered, open });
  return [asked.join(", "), unknown, left].filter(Boolean).join(". ");
};

export const KINDS = {
  opportunities: {
    id: "seo.opportunities",
    inputs: ["Pages.csv", "Dates.csv"],
    output: "opportunities.json",
    targeted: true,
    future: "SEO-OPP-009",
    fix: "Regenerate opportunities.json from the original export with opportunities.py, then issue a new certificate.",
    command: (dir, record) => [join(here, "opportunities.py"), join(dir, "Pages.csv"), join(dir, "Dates.csv"), join(dir, "opportunities.json"), "--as-of", record.asOf, "--site", record.site, ...(record.target === null ? [] : [`--target=${record.target}`])],
    covers: (list, { target }) => `${target === null ? "Covers every page in the export" : `Covers the title test for ${target} only`}, ${list.start} to ${list.end}.`,
    trusts: SEARCH_CONSOLE,
    unclaimed: "that acting on this list will change rankings, clicks or sales",
  },
  outlook: {
    id: "seo.outlook",
    inputs: ["multiTimeline.csv"],
    output: "outlook.json",
    future: "SEO-FC-001",
    fix: "Regenerate outlook.json from the original export with next-month.py, then issue a new certificate for the same --as-of date.",
    command: (dir, record) => [join(here, "forecast.py"), join(dir, "multiTimeline.csv"), join(dir, "outlook.json"), "--as-of", record.asOf],
    covers: (outlook) => `Covers ${outlook.results.length} series for ${outlook.target}, against the month before it in the last three years.`,
    trusts: "that Google Trends exported these numbers for the region and language you meant, and that the file reader understood them",
    unclaimed: "how many people will search, that the rise will come back, or that the site will rank",
  },
  experiment: {
    id: "seo.experiment",
    inputs: ["baseline/Pages.csv", "baseline/Dates.csv", "baseline/opportunities.json", "baseline/certificate.json"],
    output: "experiment.json",
    rests: { on: "opportunities", folder: "baseline", property: "SEO-EXP-002" },
    future: "SEO-EXP-002",
    fix: "Correct experiment.json, or certify a fresh list in baseline/, then issue a new certificate.",
    command: (dir, record, list) => [join(here, "experiments.py"), dir, "--as-of", record.asOf, "--site", record.site, ...(list.target === null ? [] : [`--list-target=${list.target}`])],
    covers: (plan) => `Covers one title test on ${plan.url}: ${plan.baseline.start} to ${plan.baseline.end} against the 28 days from ${plan.start}, reviewed on ${plan.review}.`,
    trusts: SEARCH_CONSOLE,
    unclaimed: "that the new title is accurate, that only the title changed, or that it caused what you will see",
  },
  "index-loss": {
    id: "seo.index-loss",
    inputs: ["baseline.json", "current.json", "changes.json"],
    output: "index-loss.json",
    future: "SEO-IL-010",
    fix: "Regenerate index-loss.json from the same readings with index-loss.py and the same --as-of date, then issue a new certificate.",
    command: (dir, record) => [join(here, "index_loss.py"), dir, "--as-of", record.asOf, "--site", record.site],
    covers: (report) => `Covers ${report.baseline} against ${report.current} and ${report.pages.length} inspected pages. The verdict is ${report.verdict}.`,
    trusts: "that Google showed these counts and states on those days, that each reading was taken in one sitting, and that the pages listed as removed were taken out on purpose",
    unclaimed: "why anything fell, that it will come back, or that Google approves of the limits",
  },
  quote: {
    id: "seo.quote",
    inputs: [],
    output: "quote.json",
    future: "SEO-QTE-004",
    fix: "Correct quote.json, or ask the owner again, before anything is paid.",
    command: (dir, record) => [join(here, "quotes.py"), join(dir, "quote.json"), "--as-of", record.asOf, "--yeses", join(dir, "../yeses.json")],
    yeses: true,
    covers: (quote) => `Covers ${quote.lookup} from ${quote.provider} for ${quote.targets.join(", ")}: ${quote.calls} calls of up to ${quote.rows} rows, at most ${dollars(quote.total)}, approved by ${quote.approval.by} on ${quote.approval.on}.`,
    trusts: "that the owner said yes to exactly this, that the provider still asks this price, and that the lookup is run inside these limits",
    unclaimed: "what the provider will really bill, or that no record outside the site's seo folder used the same yes",
  },
  keywords: {
    id: "seo.keywords",
    inputs: ["sources.json", "phrases.csv", "coverage.json"],
    output: "decisions.json",
    future: "SEO-KEY-002",
    fix: "Correct the record, or write unknown, then issue a new certificate.",
    command: (dir, record) => [join(here, "keywords.py"), dir, "--as-of", record.asOf, "--site", record.site, "--yeses", join(dir, "../yeses.json")],
    yeses: true,
    covers: (found) => `Covers ${found.phrases.length} phrases in ${found.groups.length} groups, judged by ${found.judge.by} on ${found.judge.on}: ${tally(found.groups)}.`,
    trusts: "the exports, results pages and prices as written down, the pages coverage.py read, and the judgements in the groups: fit, served, missing, needs and which phrases ask one question",
    unclaimed: "how many people will come, that a page will rank, or that no record outside the site's seo folder used the same yes",
  },
  brief: {
    id: "seo.brief",
    shape: briefFiles,
    output: "brief.json",
    future: "SEO-BRF-004",
    fix: "Correct brief.json, then issue a new certificate.",
    command: (dir, record) => [join(here, "briefs.py"), dir, "--as-of", record.asOf, "--site", record.site],
    covers: (brief) => `Covers the ${brief.page} page ${brief.url} for "${brief.search.query}", with ${brief.capabilities.length} capabilities, judged by ${brief.judge.by}, reviewed on ${brief.review}.`,
    trusts: "the evidence behind each capability, the judge's reading, and that the list an existing page stands on is the site's own",
    unclaimed: "that readers will agree, or that the page will rank or sell",
  },
  schedule: {
    id: "seo.schedule",
    inputs: ["articles.json"],
    output: "release-plan.json",
    future: "SEO-SCH-002",
    fix: "Plan again with schedule.ts or shift-release.ts, which write this folder.",
    command: (dir, record) => [join(here, "schedule.py"), join(dir, "articles.json"), join(dir, "release-plan.json"), "--as-of", record.asOf],
    covers: (plan) => `Covers ${plan.dates.length} dates ${plan.action === "shift" ? `moved by ${plan.days} days` : "given to waiting articles"}, from ${plan.from}.`,
    trusts: "that articles.json lists every article of the site as it was, with its limits",
    unclaimed: "that the articles still hold these dates, that each has passed its review, or that the site will be built on the day",
  },
  baseline: {
    id: "seo.baseline",
    shape: baselineFiles,
    output: "baseline-change.json",
    told: "baseline-change.json",
    future: "BAS-11",
    fix: "Write the baseline again with --write-baseline --by or --prune-baseline of its checker, which write this folder. Never edit the file by hand.",
    command: (dir, record) => [join(here, "baseline.py"), dir, "--as-of", record.asOf],
    covers: ({ file, action, by, on, versions, run }) => `Covers ${file}, ${action === "adopt" ? `adopted by ${by}` : "pruned"} on ${on} after a full run of ${Object.keys(versions).length} rules that found ${Object.values(run.found).flatMap((pages) => Object.values(pages).flat()).length} faults.`,
    trusts: "that the run saw the whole site and found these faults, that before.json is the file the last commit held, that two messages which differ only in a number are one fault, and that the person named said yes",
    unclaimed: "that the site passes now, that a known fault is harmless, or that somebody will fix it",
  },
  scorecard: {
    id: "seo.scorecard",
    inputs: ["run.json.gz"],
    output: "report.json",
    future: "SEO-SC-017",
    fix: "Run the scorecard again with this version of the skill. If it is refused again, report it with the run id.",
    command: (dir, record) => [join(here, "scorecard.py"), join(dir, "run.json.gz"), join(dir, "report.json"), "--as-of", record.asOf, "--site", record.site, "--name", record.run],
    covers: (report) => `Covers run ${report.run} of ${report.clock}: both scores and their page types, the change since the earlier build, gains, ${report.tasks.length} tasks and their order, the drops, search and Google AI figures, the brand split, link ratings and the named gaps. Every other value is the one the run was sealed with. ${onIndex(report.watch)}`,
    trusts: "the checks that built the run, the numbers each source sent, the stored earlier build and work list, the reviewer's marks, and that the file readers understood them",
    unclaimed: "that navigation, the gate verdict, answer figures or the count of one page were worked out right before the run was sealed, that a fix will change rankings or traffic, that a rating or an answer review is right, or that the printed text rounds well",
  },
  history: {
    id: "seo.history",
    inputs: [],
    lists: "runs",
    output: "history.json",
    future: "SEO-RUN-12",
    fix: "Run the scorecard once. It lists the stored runs again and issues a new certificate. If history.json was edited or is gone, run first: scorecard.mjs rebuild --site <folder>.",
    command: (dir, record) => [join(here, "history.py"), join(dir, "history.json"), join(dir, "runs.json"), "--as-of", record.asOf, "--site", record.site, "--name", record.run],
    covers: (history) => `Covers the stored runs of ${history.store.address} up to ${history.store.latest}, what was removed, the earlier builds and audits the next run compares with, and when the weekly and monthly jobs last ended well.${history.store.missing.length ? ` Missing from runs/ without a record: ${history.store.missing.join(", ")}.` : ""}`,
    trusts: "that one process at a time writes the folder, and that the disk keeps what was written",
    unclaimed: "what the runs say, which each report's own certificate covers, or that the link export was done on its reminder date",
  },
  spending: {
    id: "seo.spending",
    inputs: ["ledgers.json"],
    output: "spending.json",
    future: "SEO-BUD-11",
    fix: "Run: scorecard.mjs budget",
    command: (dir, record) => [join(here, "spending.py"), join(dir, "ledgers.json"), join(dir, "spending.json"), "--as-of", record.asOf, "--site", record.site, "--name", record.run],
    covers: (told) => `Covers paid asks in the 28 days before ${told.clock}: charged, held, committed, prompts used and ${told.open.length} open.`,
    trusts: "the amounts the provider reported and the owner typed in",
    unclaimed: "what the provider will bill later, or asks made outside this tool",
  },
  "public-pages": {
    id: "seo.public-pages",
    inputs: ["policy.json"],
    output: "release.json",
    future: "SEO-PUB-003",
    fix: "Fix the page or the list, build again, then run node scripts/public-pages.ts --certify.",
    command: (dir, record) => [join(here, "public_pages.py"), join(dir, "policy.json"), join(dir, "release.json"), "--as-of", record.asOf, "--site", record.site],
    covers: ({ build, pages, sitemap }) => `Covers ${pages.length} built pages, ${pages.filter(({ hidden }) => !hidden).length} of them open, and ${sitemap.length} sitemap entries, from commit ${build.commit.slice(0, 12)}${build.dirty ? " with uncommitted changes" : ""}, output ${build.output.slice(0, 12)}.`,
    trusts: "that the kit read the built files as a browser would, and that policy.json is the site's own configuration, article dates and retired addresses",
    unclaimed: "that the live host serves this build, sends these redirects or lets these crawlers in, or that Google will index a page",
  },
  "page-groups": {
    id: "seo.page-groups",
    shape: groupFiles,
    output: "group-pages.json",
    future: "GRP-06",
    fix: "Correct the page or the record it names, then run node scripts/page-groups.ts check --certify.",
    command: (dir, record) => [join(here, "page_groups.py"), dir, "--as-of", record.asOf],
    covers: ({ pages, day }) => `Covers ${pages.length} pages of the build on ${day}, with every group, approval and recorded address of the site.`,
    trusts: "that the kit read the built pages, translations, articles, moves and the last commit as they are, that the owner said yes, that the numbers in the evidence are true, and that new lines carry the real day",
    unclaimed: "that nobody removed a line or an approval since the last commit, which the gate and the commit hook compare, or that the pages are any good",
  },
  "answer-audit": {
    id: "seo.answer-audit",
    shape: answerFiles,
    output: "answer-audit.json",
    future: "SEO-AEO-011",
    fix: "Correct the file it names, then run check-answers.mjs with --certify again.",
    command: (dir, record) => [join(here, "answers.py"), dir, "--as-of", record.asOf, "--site", record.site],
    covers: (report) => `Covers audit ${report.audit}, ${report.first} to ${report.last}: ${report.prompts.length} prompts, ${report.engines.map(({ engine, models }) => `${engine} (${models.map((model) => model ?? "model not shown").join(", ") || "no answer"})`).join(", ")}, ${report.lost.length} buyer prompts lost in the first answer, $${(report.spent / 1e6).toFixed(2)} charged. ${answersIn(report)}. ${report.claims} claim${report.claims === 1 ? "" : "s"} checked against a dated source. ${report.due.length ? `Ask again: ${report.due.map(({ fix, day }) => `${fix} on ${day}`).join(", ")}. ` : ""}${report.since ? `Compared with ${report.since}: ${report.changes.map(({ engine, refused }) => `${engine} ${refused ? `not compared, the ${refused} changed` : "compared"}`).join(", ")}` : "Not compared with an earlier audit"}.`,
    trusts: "that the saved answers, links and traces are what each engine showed, that the terms are the owner's, that the reviewer and the second reader are two fresh people, and that each source says what was copied from it",
    unclaimed: "that an engine will answer the same way again, that a label is right, or that a fix will work",
  },
  lifecycle: {
    id: "seo.lifecycle",
    shape: lifecycleFiles,
    output: "lifecycle.json",
    future: "SEO-LIF-014",
    fix: "Run lifecycle.mjs report on this folder. It works the rungs out again and issues a new certificate.",
    command: (dir, record) => [join(here, "lifecycle.py"), dir, "--as-of", record.asOf, "--site", record.site],
    covers: (report) => `Covers ${report.url}, source ${report.source.slice(0, 12)}${report.output ? `, commit ${report.commit.slice(0, 12)}, build ${report.output.slice(0, 12)}` : ""}. Highest rung: ${report.reached ? `${report.reached}, read on ${report.read}` : "none"}. Open: ${report.rungs.filter(({ state }) => state !== "done" && state !== "out-of-scope").map(({ rung, due }) => (due ? `${rung} from ${due}` : rung)).join(", ") || "none"}. Out of scope: ${report.outOfScope.map(({ rung, reason }) => `${rung} (${reason})`).join(", ") || "none"}.${report.citations ? ` The site was cited in ${report.citations.cited} of the ${report.citations.answers - report.citations.unread} answers whose links could be read.${report.citations.unread ? ` Not known for ${report.citations.unread}.` : ""}` : ""}`,
    trusts: "that each command ran as recorded, that the host, Google and the engines showed what was written down, that the owner said yes, that page.json names every source of the page, and that nobody put an older build live in between",
    unclaimed: "that the page is live or indexed now, that a layout it shares is unchanged, that it will rank, or that an answer that did not cite it ever will",
  },
  report: {
    id: "seo.report",
    shape: (bundle) => reportFiles(bundle, KINDS),
    output: "owner-report.md",
    told: "owner-report.json",
    future: "SEO-RPT-010",
    fix: "Correct owner-report.json or the source it names, then run owner-report.mjs write. Never edit owner-report.md.",
    command: (dir, record) => [join(here, "reports.py"), dir, "--as-of", record.asOf, "--site", record.site],
    covers: ({ sources, facts, recommendations, judgements, unknowns }) => `Covers ${facts.length} facts from ${sources.length} certified sources, ${recommendations.length} recommendations, ${judgements.length} judgements and ${unknowns.length} typed unknowns. Every number, date, price and address in it was read from a source again.`,
    trusts: "what each source takes on trust, the fixed sentences around the values, and that a second person read the typed words for claims the word list does not know",
    unclaimed: "that the advice is useful, that the facts shown are the ones that matter most, or that following it brings a result",
  },
  article: {
    id: "seo.article",
    shape: articleFiles,
    output: "verdict.json",
    future: "SEO-ART-010",
    fix: "Correct the record it names, then run finish.mjs again.",
    command: (dir, record) => [join(here, "articles.py"), dir, "--as-of", record.asOf, "--site", record.site],
    covers: (verdict) => `Covers ${verdict.url}, text ${verdict.text}, after ${verdict.rounds} rounds. JUDGED by ${verdict.readBy.length} people in the last one: editor ${verdict.editor.score} of 100, visitors ${verdict.visitors.map(({ mark }) => mark).join(" and ")}. ${verdict.quotations} quotations matched to their passages.`,
    trusts: "that no reading was deleted or moved away, that the readers are different people who read this text with a fresh mind, that each passage was copied from its source, and that the search page was seen as written",
    unclaimed: "that the claims are true, that the rules on links, style, evidence and the rest of the saved search hold, which only finish.mjs checks, that the article helps its reader, that the built page shows this text, or that it may be published. The owner decides that",
  },
};
