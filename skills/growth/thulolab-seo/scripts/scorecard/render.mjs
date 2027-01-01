import { CATEGORIES } from "./score.mjs";
import { daysBetween, number, plural, redactText, round, signed } from "./util.mjs";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const NAMES = { chatgpt: "ChatGPT", claude: "Claude", perplexity: "Perplexity", gemini: "Gemini", "google-ai-mode": "Google AI Mode", copilot: "Copilot" };
const LABELS = { gate: "Gate", search: "Search", ai: "Google AI", brand: "Brand", index: "Index status", links: "Links", answers: "Prompt audit" };
export const day = (moment) => (moment ? `${MONTHS[Number(moment.slice(5, 7)) - 1]} ${Number(moment.slice(8, 10))}` : "no date");
const pct = (n) => `${number(n)}%`;
const cols = (label, ...parts) => (label.length < 16 ? label.padEnd(17) : label + "   ") + parts.filter(Boolean).join("   ");
const TITLE = { technical: "Technical", content: "Content" };

function scoreLine(c) {
  if (c.value === null) return cols(TITLE[c.category], c.status === "not-applicable" ? "N/A" : "not scored", c.reasons[0]);
  return cols(TITLE[c.category], pct(c.value), c.change.matched === null ? `no matched change: ${c.change.reason}` : `${signed(c.change.matched)} pp matched`, plural(c.checks, "check"));
}

function searchLines(r) {
  const s = r.search, out = [];
  const count = (m, noun) => (m.value === null ? `${noun} unknown` : plural(m.value, noun.slice(0, -1)));
  if (!s) out.push(cols("Search", "no data", reasonOf(r, "search")));
  else out.push(cols("Search", count(s.impressions, "impressions"), count(s.clicks, "clicks"), s.ctr.value === null ? "CTR N/A" : `${pct(100 * s.ctr.value)} CTR`));
  if (r.sources.some((x) => x.source === "ai")) out.push(!r.ai || r.ai.withheld ? cols("  of which Google AI", r.ai?.withheld ? "withheld" : "no data", r.ai?.withheld ?? reasonOf(r, "ai")) : cols("  of which Google AI", count(r.ai.impressions, "impressions"), count(r.ai.clicks, "clicks")));
  if (r.sources.some((x) => x.source === "brand")) {
    const b = r.brand?.clicks.current;
    if (!b || b.unknown === null) out.push(cols("Brand clicks", "unknown", b?.reason?.text ?? reasonOf(r, "brand")));
    else out.push(cols("Brand clicks", number(b.branded), `Other ${number(b.other)}`, `Unknown ${number(b.unknown)}`, r.brand.method === "native" ? "Google" : r.brand.method === "exports" ? "filtered exports" : "local aliases", b.coverage === null ? "coverage N/A" : `${pct(100 * b.coverage)} covered`));
  }
  return out;
}
const SIGNAL = { indexed: "indexed count", inspected: "inspected pages", clicks: "clicks", impressions: "impressions" };
const WHY = { "no-reading": "not read", partial: "not read in full", unlike: "other dates or filters", "old-period": "too old", "too-small": "too few to compare", hidden: "new or removed pages could hide a loss", disagree: "counts do not agree" };
function indexLines(r) {
  if (!r.watch) return r.search && !r.policy.index ? [cols("Google index", "UNKNOWN", "this run is older than the check for pages that leave the index")] : [];
  const { answer, earlier, gap } = r.watch, signals = Object.entries(answer.signals), lost = answer.pages.filter((p) => p.class === "lost").length, unread = answer.pages.filter((p) => p.class === "unread").length;
  const falling = signals.filter(([, s]) => s.status === "falling").map(([name, s]) => `${SIGNAL[name]} ${number(s.before.low)} to ${number(s.now.high)}`);
  const unknown = signals.filter(([, s]) => s.status === "UNKNOWN").map(([name, s]) => `${SIGNAL[name]} ${WHY[s.reason]}`);
  const older = (r.tasks.find((t) => t.kind === "index-loss")?.members.length ?? 0) - lost;
  const out = [cols("Google index", answer.verdict, lost ? `${plural(lost, "page")} left since ${day(earlier)}` : earlier ? `compared with ${day(earlier)}` : "no earlier inspection to compare with", older > 0 ? `${plural(older, "page")} that ${older === 1 ? "was" : "were"} read as indexed ${older === 1 ? "is" : "are"} out` : "", unread ? `${plural(unread, "followed page")} not read` : "", ...falling)];
  if (unknown.length) out.push(cols("  not known", unknown.join(", ")));
  if (!gap) out.push(cols("  not inspected", "UNKNOWN", "no build was tested, so the released pages are not known"));
  else if (gap.pages) out.push(cols("  not inspected", `${number(gap.pages)} of ${number(gap.of)} released pages, UNKNOWN`, [gap.never ? `${number(gap.never)} never read` : "", gap.oldest ? `${gap.never ? "the others " : ""}not for up to ${plural(daysBetween(gap.oldest, r.clock), "day")}` : ""].filter(Boolean).join(", ")));
  return out;
}
function lostLines(r) {
  const task = r.tasks.find((t) => t.kind === "index-loss" && t.members.length);
  return task ? ["Out of Google's index, and were in it (cause not known)", ...task.members.slice(0, 3).map((m) => `  ${m.slice(m.indexOf("|") + 1)}   now ${r.watch.read[m.slice(m.indexOf("|") + 1)]}`), ...(task.members.length > 3 ? [`  and ${task.members.length - 3} more`] : []), ""] : [];
}
const reasonOf = (r, source) => r.gaps.find((g) => g.source === source)?.reasons[0].text ?? "";

const linkLines = (r) => (r.links ? r.links.providers.map((p) => cols("Linking domains", `${p.good} good / ${p.reviewed} reviewed / ${p.sampled} sampled`, `${p.pending} pending`, r.links.providers.length > 1 ? p.provider : "")) : r.sources.some((s) => s.source === "links") ? [cols("Linking domains", "no data", reasonOf(r, "links"))] : []);

function measure(name, m) {
  if (m.value === null) return `${name} unknown (${m.counts.planned} planned)`;
  return `${name} ${m.counts.yes}/${m.counts.observable}${m.counts.unknown ? ` (${m.counts.unknown} unknown)` : ""}`;
}
const answerLines = (r) => (r.answers ? r.answers.engines.map((e) => cols("Prompt audit", NAMES[e.engine] ?? e.engine, ...["retrieved", "cited", "named", "recommended"].map((m) => measure(m, e.unbranded[m])))) : r.sources.some((s) => s.source === "answers") ? [cols("Prompt audit", "no data", reasonOf(r, "answers"))] : []);

const FRIENDLY = { "meta.description": "Descriptions", "meta.title": "Titles", "a11y.headings": "Headings", "a11y.images.alt": "Image text", "links.internal": "Internal links", "links.external": "Outside links", "meta.canonical": "Canonicals", "content.readability": "Readability" };
export function taskLine(t) {
  const title = FRIENDLY[t.title] ?? t.title, clicks = t.exposure && t.tier === 0 ? exposureText(t.exposure) : "";
  const what = t.what + (t.kind === "batch" && t.known ? `, ${t.known} known` : "");
  const lift = Object.entries(t.gain ?? {}).filter(([, v]) => v !== null && round(v) > 0).map(([k, v]) => `${signed(v)} ${k} points if all clear.`).join(" ");
  return [`P${t.tier}  ${title}`, what, clicks, t.kind === "batch" ? lift || t.condition : t.fix].filter(Boolean).join("   ");
}
const exposureText = (e) => ((e.previous ?? 0) >= (e.current ?? 0) && e.previous !== null ? plural(e.previous, "prior click") : plural(e.current, "click"));

function sourceLines(r) {
  return r.sources.map((s) => `  ${(LABELS[s.source] ?? s.source).padEnd(14)}${s.status}, ${s.observedAt ? "observed " + day(s.observedAt) : "not observed"}${s.window ? `, ${s.window.start} to ${s.window.end}` : ""}${s.scope ? `, scope ${s.scope}` : ""}, ${s.method}`);
}

function changeLines(r) {
  const out = [];
  const moved = (label, m) => {
    if (!m || m.value === null || m.comparison.value === null) return;
    const c = m.comparison;
    out.push(`  ${label}: ${number(c.previous)} to ${number(m.value)}, ${c.relative === null ? c.note ?? "no rate from zero" : `${signed(100 * c.relative)}%`}`);
  };
  if (r.search) { moved("Clicks", r.search.clicks); moved("Impressions", r.search.impressions); if (r.search.ctr.comparison.value !== null) out.push(`  CTR: ${signed(r.search.ctr.comparison.value)} pp`); }
  if (r.ai && !r.ai.withheld) { moved("Google AI clicks", r.ai.clicks); moved("Google AI impressions", r.ai.impressions); }
  const b = r.brand?.clicks;
  if (b && b.branded.value !== null) out.push(`  Brand clicks: ${number(b.branded.previous)} to ${number(b.current.branded)}, brand share ${b.current.share === null ? "N/A" : pct(100 * b.current.share)}${b.share.value === null ? "" : ` (${signed(b.share.value)} pp)`}`);
  for (const name of CATEGORIES) { const c = r.categories[name]?.change; if (c && c.matched !== null) out.push(`  ${TITLE[name]}: repairs ${signed(c.repairs)}, regressions ${signed(c.regressions)}, raw ${signed(c.raw)} pp${c.entrants.length || c.departures.length ? `, ${plural(c.entrants.length, "page")} newly tested by a check and ${c.departures.length} no longer` : ""}`); }
  if (r.pageChanges && r.pageChanges.added.length + r.pageChanges.removed.length) out.push(`  Pages: ${r.pageChanges.added.length} added, ${r.pageChanges.removed.length} removed`);
  for (const e of r.answers?.engines ?? []) if (e.comparison.reason === null) out.push(`  ${NAMES[e.engine] ?? e.engine} since ${e.comparison.since}${e.comparison.model === undefined ? "" : e.comparison.model ? `, model ${e.comparison.model}` : ", model not recorded, so the engine itself may have changed"}: ` + Object.entries(e.comparison.measures).map(([m, c]) => `${m} +${c.gained.length} -${c.lost.length} of ${c.joint}`).join(", "));
  return out.length ? ["", "Changes against the window or run before", ...out] : [];
}

export function renderReport(r) {
  const g = r.gate, lines = [];
  lines.push([new URL(r.origin).host, g.verdict ? `${day(r.sources.find((s) => s.source === "gate").observedAt)} build` : "no build tested", `Gate ${g.verdict ?? "UNKNOWN"}`, `Report ${r.status}`].join("   "));
  for (const name of CATEGORIES) lines.push(scoreLine(r.categories[name]));
  lines.push(...searchLines(r), ...indexLines(r), ...linkLines(r), ...answerLines(r), "", ...lostLines(r));
  if (r.tasks.length) {
    lines.push("Fix first", ...r.tasks.slice(0, 3).map(taskLine));
    const more = r.tasks.length - Math.min(3, r.tasks.length);
    lines.push(more ? `${plural(more, "more task")}. All of them: make scorecard-detail RUN=${r.run}` : `Every task and finding: make scorecard-detail RUN=${r.run}`);
  } else lines.push(r.status === "complete" && !r.carried.length ? `No task is open. ${plural(g.completed, "check")} completed on ${plural(g.pages, "page")}.` : "No task is listed, and the run is not complete, so this does not show that the site is clean.", `Details: make scorecard-detail RUN=${r.run}`);
  if (r.carried.length) lines.push(`${plural(r.carried.length, "earlier item")} could not be checked again and ${r.carried.length === 1 ? "stays" : "stay"} open.`);
  if (r.closed.length) lines.push(`${plural(r.closed.length, "item")} closed after a new test.`);
  if (r.drops.length) lines.push("", "Lost clicks to look into (cause not known)", ...r.drops.slice(0, 3).map((d) => `  ${d.page}   ${number(d.previous)} to ${d.current === null ? "no row" : number(d.current)}   ${d.inspection ? d.inspection.coverage ?? d.inspection.verdict : "index status not checked"}`));
  if (r.misses.length) lines.push("", "Buyer prompts an assistant answered without recommending us", ...r.misses.slice(0, 3).map((m) => `  ${plural(m.prompts.length, "prompt")}   ${m.fix ? `${m.fix.type}: ${m.fix.action}, ${m.fix.owner}` : m.plan}   ${m.prompts.join(", ")}`));
  lines.push(...changeLines(r), "", "Sources", ...sourceLines(r));
  if (r.brand) lines.push(`  Brand classifier: ${r.brand.method}`);
  if (r.search?.pages) lines.push(`  Pages joined to ${r.search.pages.join.current?.basis ?? "no inventory"}`);
  if (r.gaps.length) lines.push("", "Missing or incomplete", ...r.gaps.flatMap((x) => x.reasons.map((why) => `  ${LABELS[x.source] ?? x.source} (${x.status}): ${why.text}\n    Next: ${why.recovery}`)));
  return redactText(lines.join("\n")) + "\n";
}

export function renderDetail(r, { task, unit } = {}) {
  const out = [`Run ${r.run}   ${new URL(r.origin).host}   ${r.clock}`, ""];
  const tasks = r.tasks.filter((t) => (!task || t.id === task) && (!unit || t.unit === unit));
  if (!task) for (const name of CATEGORIES) {
    const own = r.categories[name].units.filter((u) => !unit || u.unit === unit);
    if (!own.length) continue;
    out.push(`${TITLE[name]}   ${r.categories[name].value === null ? "not scored" : pct(r.categories[name].value)}   ${plural(r.categories[name].affected.length, "affected page")}`);
    for (const u of own) out.push(`  ${u.value === null ? "incomplete" : pct(u.value).padEnd(10)} ${u.unit}   ${u.passed} pass, ${u.failed} fail of ${u.eligible}   known ${u.known}, new ${u.fresh}, mixed ${u.mixed}${u.warned ? `, ${plural(u.warned, "warning")}` : ""}   ${u.condition}`);
    out.push("");
  }
  const others = (task ? [] : r.gate.others ?? []).filter((u) => !unit || u.unit === unit);
  if (others.length) out.push("Outside both scores", ...others.map((u) => `  ${(u.crashed ? "crashed" : u.idle ? "idle" : !u.checked ? "not run" : u.failed ? `${u.failed} fail` : u.warned ? "warn" : "pass").padEnd(10)} ${u.unit}   ${u.exclusion}   checked ${u.checked}${u.idle ? `, ${u.idle}` : ""}   ${u.condition}`), "");
  if (!task) for (const x of (r.gate.external ?? []).filter((x) => !unit || unit === "external." + x.name)) out.push(`  ${x.outcome.padEnd(10)} external.${x.name}`);
  for (const t of tasks) {
    out.push(`${t.id}   ${taskLine(t)}`, `  owner ${t.owner}   evidence ${day(t.evidenceDate)}   edits ${t.edits ?? "unknown"} (${t.editsBasis ?? "not grouped"})   ${plural(t.routes.length, "page")}`);
    if (t.kind === "batch") out.push(`  check: ${t.condition}`);
    if (t.exposure) out.push(`  clicks: ${t.exposure.previous ?? "unknown"} before, ${t.exposure.current ?? "unknown"} now, ${t.exposure.coverage}${t.exposureRanked ? "" : ", not used for order"}`);
    if (t.routes.length) out.push(`  pages: ${t.routes.join(" ")}`);
    for (const e of t.examples) out.push(`  example: ${e}`);
    out.push(`  findings: ${t.findings.join(" ") || "none"}`);
    out.push(`  check again: ${t.rerun.join(", then ")}`);
  }
  if ((task || unit) && !tasks.length && out.length <= 2) return null;
  if (!task && !unit) out.push("", ...sampleLines(r));
  return redactText(out.join("\n")) + "\n";
}

function sampleLines(r) {
  const out = (r.watch?.answer.pages ?? []).filter((p) => p.step !== "none").map((p) => `Google index: ${p.url} ${r.watch.read?.[p.url] ?? "not-read"}, ${p.class}, next ${p.step}`);
  for (const p of r.links?.providers ?? []) {
    out.push(`${p.provider}: review queue`, ...p.queue.map((q) => `  ${q.domain}   ${q.targets ?? "unknown"} targets   ${q.why}${q.last ? `, last ${q.last}` : ""}   fingerprint ${q.fingerprint}`));
    const c = p.changes;
    out.push(...p.domains.filter((d) => d.rating).map((d) => `  ${d.rating.padEnd(5)} ${d.domain}   ${d.placement}   ${d.targetCount ?? "unknown"} targets`));
    out.push(c.reason ? `  changes: ${c.reason}` : `  first seen ${c.firstSeen.length}, returned ${c.returned.length}, absent from this sample ${c.absent.length} (not proof of loss), ratings changed ${c.transitions.length}`);
  }
  for (const e of r.answers?.engines ?? []) out.push(`${NAMES[e.engine] ?? e.engine}: branded prompts ${["retrieved", "cited", "named", "recommended"].map((m) => measure(m, e.branded[m])).join(", ")}`, `  repeats agreeing: ${Object.entries(e.agreement).map(([m, a]) => `${m} ${a.agree}/${a.pairs}`).join(", ")}`, `  outside fresh discovery: ${e.outside.length}`);
  for (const c of r.answers?.samples ?? []) out.push(`  ${c.engine} ${c.prompt} sample ${c.sample}   retrieved ${c.retrieved}, cited ${c.cited}, named ${c.named}, recommended ${c.recommended}   ${c.id}   ${c.file}`);
  if (r.navigation) out.push(`Navigation: ${r.navigation.orphans.length} pages without a link, ${r.navigation.islands.length} linked only from unreachable pages, ${r.navigation.fragments.length} jump links to a missing part`);
  if (r.publication) out.push(`Publication: ${r.publication.missing.length} intended pages missing, ${r.publication.unknown.length} built pages whose intent is not recorded${r.publication.unknown.length ? ": " + r.publication.unknown.slice(0, 10).join(" ") : ""}, ${r.publication.historical.length} once listed and gone`);
  for (const x of r.exceptions.open) out.push(`Excepted, still failing: ${x.member} since ${x.since}`);
  for (const x of r.exceptions.expired) out.push(`Exception expired ${x.expires}: ${x.unit} ${x.route}`);
  for (const x of [...r.carried.map((c) => ["open, not checked again", c]), ...r.superseded.map((c) => ["superseded", c])]) out.push(`${x[0]}: ${x[1].task} ${x[1].member} since ${x[1].since}`);
  return out;
}

export function figures(r) {
  const out = [];
  const add = (id, m) => out.push({ id, value: m.value === null ? null : round(m.value, 6), counts: m.counts, denominator: m.denominator, coverage: m.coverage === null ? null : round(m.coverage, 6), evidence: m.evidence, reason: m.reason });
  for (const name of CATEGORIES) add(name, r.categories[name].metric);
  for (const [key, part] of [["search", r.search], ["ai", r.ai]]) if (part) for (const m of ["clicks", "impressions", "ctr"]) add(`${key}.${m}`, part[m]);
  for (const p of r.links?.providers ?? []) add(`links.${p.provider}.good`, p.quality);
  for (const e of r.answers?.engines ?? []) for (const [m, v] of Object.entries(e.unbranded)) add(`answers.${e.engine}.${m}`, v);
  return out;
}
