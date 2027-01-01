import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { sealRun } from "../../skills/growth/thulolab-seo/scripts/scorecard/runs.mjs";
import { digest } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { runWithInput } from "../with-input.mjs";
import { addDays } from "./seo-bundles.mjs";
import { answerRows, fault, gateRows, gateSource, linkRows, makeConfig, mark, NOW, pageRows, rating, searchRows, snapshot, source, unitRow } from "./scorecard-fixture.mjs";

const ASSURANCE = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/assurance");
const DRIVER = `
import sys
sys.path.insert(0, sys.argv[1])
import scorecard
for line in sys.stdin.read().split():
    run = line.split("/")[-1].split("_")[1]
    sys.argv = ["scorecard.py", line + "/run.json.gz", line + "/report.json", "--as-of", "2026-12-29", "--site", "example", "--name", run]
    scorecard.main()
`;

export function judge(pairs) {
  const home = mkdtempSync(join(tmpdir(), "scorecard-cases-"));
  try {
    const folders = pairs.map(([snap, report], i) => {
      const dir = join(home, `${i}_${snap.run}`);
      mkdirSync(dir);
      writeFileSync(join(dir, "run.json.gz"), sealRun({ ...snap, reportDigest: snap.reportDigest ?? digest(analyze(snap)) }));
      writeFileSync(join(dir, "report.json"), JSON.stringify(report));
      return dir;
    });
    const out = runWithInput("python3", ["-I", "-B", "-c", DRIVER, ASSURANCE], folders.join("\n"));
    if (out.status !== 0) throw new Error(out.stderr);
    return out.stdout.trim().split("\n").map((line) => JSON.parse(line));
  } finally { rmSync(home, { recursive: true }); }
}

const chance = (seed) => {
  let at = seed * 2654435761 % 4294967296;
  const next = () => { at = (Math.imul(at, 1664525) + 1013904223) >>> 0; return at / 4294967296; };
  return { some: (p) => next() < p, pick: (n) => Math.floor(next() * n), part: (list, p) => list.filter(() => next() < p) };
};
const PAGES = ["/", "/pricing", "/guide-01", "/guide-02", "/a/", "/b/", "/c.html", "/d/"];

function gate(r) {
  const routes = ["/", ...r.part(PAGES.slice(1), 0.85)], all = routes.map((_, i) => i), findings = new Map();
  const units = Array.from({ length: 5 }, (_, n) => {
    const category = ["technical", "content", "technical", "content", null][n], eligible = r.part(all, r.some(0.1) ? 0 : 0.7), whole = r.some(0.9);
    const evaluated = whole ? eligible : r.part(eligible, 0.7), crashes = r.some(0.05) ? [{ route: routes[0], error: "broke" }] : [];
    for (const i of r.part(eligible, 0.4)) for (const message of r.part(["is wrong", "is long"], 0.6)) {
      const made = fault("u" + n, routes[i], { message, severity: r.some(0.85) ? "error" : "warn", tolerated: r.some(0.3) });
      findings.set(made.id, { ...made, blocker: made.severity === "error" && r.some(0.1) });
    }
    return { ...unitRow("u" + n, category, [], { crashes, tier: 1 + r.pick(2) }), eligible, evaluated, checked: evaluated.length, predicate: r.some(0.9) ? "pages" : null };
  });
  const link = (target) => ({ source: routes[r.pick(routes.length)], target, element: "<a>", region: "main" });
  return gateRows(units, [...findings.values()], {
    routes: routes.map((route) => ({ route, source: null, title: route, type: null, lang: "en", canonical: route, noindex: false })), registry: { digest: r.some(0.85) ? "one" : "two", problems: [] },
    publication: { sources: r.part(PAGES, 0.8).map((route) => ({ route, path: route, held: r.some(0.1) })), known: ["/", "/x/*"], unserved: [], noindex: {}, retired: r.some(0.3) ? { "/old/": "/", "/d/": "/" } : {}, historical: r.part(["/old/", "/older/", "/file.pdf"], 0.5) },
    graph: { edges: [], selfLinks: 0, broken: r.part(["/gone/", "/lost/"], 0.4).map(link), redirects: r.part(["/r1/", "/r2/"], 0.4).map((target) => ({ ...link(target), hops: 1 + r.pick(3), loop: r.some(0.3), to: "/" })), fragments: [] },
    external: [{ name: "check-site", code: 0, outcome: r.some(0.7) ? "pass" : "violations", signal: null, tail: "one" }],
  });
}

function search(r, sources) {
  const total = (most) => (r.some(0.1) ? [null, null] : [r.pick(most), most + r.pick(most * 9)]);
  const pages = () => (r.some(0.9) ? pageRows(r.part(PAGES, 0.7).map((route) => [route, r.pick(40), 40 + r.pick(400)])) : null);
  const query = () => ({ rows: [["calm lock", r.pick(20), 50], ["focus app", r.pick(20), 90]].map(([text, clicks, impressions]) => ({ query: text, clicks, impressions })), truncated: false });
  const queries = { current: query(), previous: r.some(0.8) ? query() : null }, gap = { status: "partial", reasons: [{ code: "gap", text: "a count is missing", recovery: "Again." }] };
  const made = (name, scope, most, more) => { const now = total(most), then = total(most); return source(name, searchRows(scope, now, then, more), now[0] === null || then[0] === null ? gap : {}); };
  sources.push(made("search", "overall", 900, { pages: { current: pages(), previous: pages() }, queries }), made("ai", "generativeAi", r.some(0.8) ? 200 : 2000));
  const side = () => (r.some(0.2) ? { clicks: null, impressions: null } : { clicks: r.pick(400), impressions: r.pick(900) }), classes = () => ({ branded: side(), other: side() });
  sources.push(source("brand", { native: r.some(0.6) ? { current: classes(), previous: r.some(0.7) ? classes() : null } : { current: null, previous: null }, exports: { current: null, previous: null } }));
}

function index(r, known) {
  const answers = [["PASS", "Submitted and indexed"], ["PASS", "Submitted and indexed"], ["NEUTRAL", "Discovered - currently not indexed"], ["NEUTRAL", "Crawled - currently not indexed"], ["NEUTRAL", "URL is unknown to Google"], [null, null]];
  const urls = [...new Set([...r.part(known, 0.95), ...r.part(PAGES, 0.5).map((route) => "https://example.com" + route)])];
  const rows = urls.map((url) => { const [verdict, coverage] = answers[r.some(0.6) ? 0 : r.pick(answers.length)]; return { url, verdict, coverage, robots: "ALLOWED", indexing: "INDEXING_ALLOWED", fetch: "SUCCESSFUL" }; });
  return source("index", rows, { window: null, scope: "url-inspection", ...(r.some(0.25) ? { status: "partial", reasons: [{ code: "quota", text: "stopped", recovery: "Wait." }] } : {}) });
}

function links(r) {
  const names = ["one.org", "two.org", "three.org", "host.net"], marks = ["good", "ok", "bad", "unrated"];
  const ratings = r.part([...names, ...names], 0.6).map((name) => rating(name, marks[r.pick(4)], ["2026-12-01", "2026-12-20", "2026-07-02", "2026-07-03", "2026-05-01"][r.pick(5)], r.some(0.3) ? { fingerprint: "other" } : {}));
  const pages = ["https://ana.host.net/p", "https://ben.host.net/p"].map((url) => ({ ...rating("host.net", marks[r.pick(4)]), scope: { source: url } }));
  return linkRows(names.map((name, i) => [name, i + 1, name === "host.net" ? { host: "ana.host.net", source: "https://ana.host.net/p" } : {}]), [...ratings, ...r.part(pages, 0.5)]);
}

export function world(seed, steps = 3) {
  const r = chance(seed), watcher = chance(seed + 1000), made = [];
  let prior = {};
  for (let step = 0; step < steps; step += 1) {
    const rows = r.some(0.93) ? gate(r) : null, open = Object.values(prior.ledger ?? {}).flatMap((task) => Object.keys(task.members)).filter((member) => member.startsWith("index|"));
    if (open.length && rows && watcher.some(0.4)) rows.publication.retired[new URL(open[0].slice(6)).pathname] = "/";
    const sources = [rows ? gateSource(rows) : source("gate", null, { status: "unavailable", reasons: [{ code: "failed", text: "the build failed", recovery: "Again." }] })];
    search(r, sources);
    if (watcher.some(0.85)) sources.push(index(watcher, Object.keys(prior.index?.at(-1)?.pages ?? {})));
    sources.push(source("links", links(r), { observedAt: r.some(0.8) ? "2026-12-20" : "2026-11-01" }));
    const marks = () => mark("yes", ["yes", "no"][r.pick(2)], ["yes", "no"][r.pick(2)], ["yes", "no"][r.pick(2)]);
    const fact = { id: "f1", span: "It is free", truth: { status: r.some(0.5) ? "wrong" : "true", evidenceUrl: "https://example.com", date: "2026-12-01" }, correction: "Say so", owner: "ana", capture: "c1", citations: [] };
    sources.push(source("answers", answerRows(marks, { more: { facts: r.some(0.6) ? [fact] : [] } }), { observedAt: "2026-12-20T10:00:00Z" }));
    const exceptions = r.part(["u0", "u1"], 0.3).map((unit) => ({ unit, route: PAGES[r.pick(4)], reason: "known", expires: r.some(0.7) ? "2027-02-01" : "2026-01-01" }));
    const config = makeConfig({ exceptions, links: { ...makeConfig().links, sharedHosts: ["host.net"] }, types: { guide: ["/guide-01", "/guide-02"], [r.some(0.5) ? "short" : "guide-b"]: ["/a/", "/b/"] } });
    const snap = JSON.parse(JSON.stringify(snapshot(sources, { config, prior, run: `20261229T12000${step}Z-${digest([seed, step], 6)}` }))), report = analyze(snap);
    made.push([snap, report]);
    prior = { gate: rows ? { rows, types: config.types, run: snap.run } : prior.gate ?? null, links: report.next.links, ledger: report.next.ledger, index: report.next.index.map((seen) => ({ ...seen, day: addDays(seen.day, -7) })), seen: Object.fromEntries(Object.entries(report.next.seen ?? {}).map(([url, { read, indexed }]) => [url, { read: addDays(read, -7), indexed: indexed && addDays(indexed, -7) }])) };
  }
  return made;
}
