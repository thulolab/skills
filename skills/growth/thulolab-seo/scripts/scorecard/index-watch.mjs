import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stateOf, trafficOf } from "../index-snapshot.mjs";
import { pageUrl, routeOf } from "./search.mjs";
import { byText, InvalidData } from "./util.mjs";

const SCRIPT = join(import.meta.dirname, "../index-loss.py");
const MARK = "index|", UNREAD = "not-read";
const unique = (list) => [...new Set(list)];

export const memberOf = (url) => MARK + url;
export const urlIn = (member) => (member.startsWith(MARK) ? member.slice(MARK.length) : null);
const waitingIn = (ledger) => unique(Object.values(ledger ?? {}).flatMap((task) => Object.keys(task.members)).map(urlIn).filter(Boolean));

export function baseline(stored, day) {
  const earlier = (stored ?? []).filter((seen) => seen.day < day).sort((a, b) => byText(a.day, b.day));
  return earlier.filter((seen) => seen.whole).at(-1) ?? earlier.at(-1) ?? null;
}

export const followed = (history, day) => unique([...waitingIn(history.ledger), ...Object.keys(baseline(history.index, day)?.pages ?? {})]);
export const remembered = (history) => Object.entries(history.seen ?? {}).sort(([, a], [, b]) => byText(a.read, b.read)).map(([url]) => url);
export const followLimit = (config) => config.search.inspect - Math.floor(config.search.inspect / 4);

function compare(site, asOf, files) {
  const folder = mkdtempSync(join(tmpdir(), "scorecard-index-"));
  try {
    for (const [name, value] of Object.entries(files)) writeFileSync(join(folder, `${name}.json`), JSON.stringify(value));
    const out = spawnSync("python3", ["-I", "-B", SCRIPT, folder, "--site", site, "--as-of", asOf], { encoding: "utf8", maxBuffer: 1 << 26 });
    if (out.status !== 0) throw new InvalidData(`the index readings could not be compared: ${(out.stderr || out.error?.message || "python3 did not finish").trim().split("\n").at(-1)}`);
    return JSON.parse(out.stdout);
  } finally { rmSync(folder, { recursive: true }); }
}

export function watchIndex(snapshot, gate) {
  const { config, clock, prior } = snapshot;
  if (!snapshot.policy.index || !config.search) return null;
  const index = snapshot.sources.find((e) => e.source === "index" && e.rows), day = (index?.observedAt ?? clock).slice(0, 10);
  const base = baseline(prior.index, day), waiting = waitingIn(prior.ledger), retired = gate?.publication.retired ?? {}, seen = prior.seen ?? {};
  const read = index ? Object.fromEntries(index.rows.map((row) => [row.url, stateOf(row)])) : null;
  const removed = unique([...Object.keys(base?.pages ?? {}), ...Object.keys(read ?? {}), ...Object.keys(seen), ...waiting]).filter((url) => retired[routeOf(url, config.origins)]).sort(byText);
  const site = new URL(config.origins[0]).hostname.replace(/^www\./, "");
  const reading = (date, pages, period) => ({ site, date, index: null, pages: pages && { method: "URL Inspection", readings: Object.entries(pages).map(([url, state]) => ({ url, state, published: null })) }, traffic: trafficOf(snapshot, period) });
  const before = base?.day ?? new Date(Date.parse(day) - 86400000).toISOString().slice(0, 10);
  const answer = compare(site, clock.slice(0, 10), { baseline: reading(before, base?.pages ?? null, "previous"), current: reading(day, read, "current"), changes: { removed: removed.map((url) => ({ url, date: day, reason: "listed in seo/retired-urls.json" })), events: [], recovery: null } });
  const gone = new Set(removed), fateOf = (url) => (gone.has(url) ? "superseded" : { indexed: "closed", [UNREAD]: "carried" }[read?.[url] ?? UNREAD] ?? "open");
  const open = unique([...answer.pages.filter((page) => page.class === "lost").map((page) => page.url), ...[...waiting, ...Object.keys(seen).filter((url) => seen[url].indexed)].filter((url) => fateOf(url) === "open")]).sort(byText);
  const unread = answer.pages.filter((page) => page.class === "unread").map((page) => page.url);
  const unknown = Object.fromEntries(Object.entries(answer.signals).filter(([, signal]) => signal.status === "UNKNOWN").map(([name, signal]) => [name, signal.reason]));
  return { shown: { earlier: base?.day ?? null, removed, read, answer, gap: uninspected() }, open, unread, unknown, fateOf, next: nextReadings(), seen: memory() };

  function uninspected() {
    if (!gate) return null;
    const released = gate.routes.filter((r) => !r.noindex && !retired[r.route]).map((r) => pageUrl(r.route, config)), missed = released.filter((url) => (read?.[url] ?? UNREAD) === UNREAD);
    return { of: released.length, pages: missed.length, never: missed.filter((url) => !seen[url]).length, oldest: missed.filter((url) => seen[url]).map((url) => seen[url].read).sort()[0] ?? null };
  }

  function memory() {
    const now = Object.entries(read ?? {}).filter(([, state]) => state !== UNREAD).map(([url, state]) => [url, { read: day, indexed: state === "indexed" ? day : seen[url]?.indexed ?? null }]);
    return Object.fromEntries([...Object.entries(seen), ...now].filter(([url]) => !gone.has(url)));
  }

  function nextReadings() {
    if (!read) return prior.index ?? [];
    const old = Object.keys(base?.pages ?? {}), must = new Set([...old, ...waiting, ...config.routes.priority.map((route) => pageUrl(route, config))]);
    const own = Object.entries(read).filter(([url]) => !gone.has(url)), first = own.filter(([url]) => must.has(url));
    const more = own.filter(([url]) => !must.has(url)).slice(0, Math.max(0, followLimit(config) - first.length));
    const whole = index.status === "complete" && Object.values(read).every((state) => state !== UNREAD) && old.every((url) => read[url] || gone.has(url));
    return [...(base ? [base] : []), { day, whole, pages: Object.fromEntries([...first, ...more]) }];
  }
}
