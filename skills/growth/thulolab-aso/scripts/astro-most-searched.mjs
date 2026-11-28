import { readFileSync } from "node:fs";

const configPath = process.argv[2];
if (!configPath) {
  console.error("Usage: node astro-most-searched.mjs <config.json> > snapshot.json");
  process.exit(1);
}

const config = JSON.parse(readFileSync(configPath, "utf8"));
const { stores, genres, core, adjacent, exclude = [], limit = 1000, pauseMs = 150 } = config;
const base = "https://tryastro.app";

const normalise = (text) =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const toMatcher = (term) => new RegExp("(^|[^a-z0-9])" + escapeRegex(normalise(term)) + "($|[^a-z0-9])");
const coreMatchers = core.map((term) => [term, toMatcher(term)]);
const adjacentMatchers = adjacent.map((term) => [term, toMatcher(term)]);
const excluded = exclude.map(normalise);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const progress = (message) => console.error(message);

function classify(text) {
  const normal = normalise(text);
  if (excluded.some((phrase) => normal.includes(phrase))) return null;
  const coreHits = coreMatchers.filter(([, matcher]) => matcher.test(normal)).map(([term]) => term);
  const adjacentHits = adjacentMatchers.filter(([, matcher]) => matcher.test(normal)).map(([term]) => term);
  if (coreHits.length === 0 && adjacentHits.length === 0) return null;
  const tier = coreHits.length > 0 && adjacentHits.length > 0 ? "exact" : coreHits.length > 0 ? "core" : "adjacent";
  return { tier, matched: [...coreHits, ...adjacentHits] };
}

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await (await fetch(url)).json();
    } catch (error) {
      if (attempt === 3) throw error;
      await pause(1000 * attempt);
    }
  }
}

async function fetchGenre(store, genre) {
  const rows = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({ store, page: String(page), limit: String(limit), genre });
    const json = await fetchJson(base + "/api/most-searched?" + query);
    if (!json.success) {
      progress("skip " + store + "/" + genre + ": " + json.error);
      break;
    }
    rows.push(...json.data);
    if (!json.pagination.has_next_page) break;
    await pause(pauseMs);
  }
  return rows;
}

function record(hits, store, genre, row, found) {
  const key = store + "|" + normalise(row.text);
  const previous = hits.get(key);
  if (!previous) {
    hits.set(key, {
      keyword: row.text,
      store,
      popularity: row.popularity,
      tier: found.tier,
      matched: found.matched,
      genres: [genre],
      month: row.month,
    });
    return;
  }
  previous.popularity = Math.max(previous.popularity, row.popularity);
  if (!previous.genres.includes(genre)) previous.genres.push(genre);
}

const hits = new Map();
let scanned = 0;
for (const store of stores) {
  for (const genre of genres) {
    const rows = await fetchGenre(store, genre);
    scanned += rows.length;
    for (const row of rows) {
      const found = classify(row.text);
      if (found) record(hits, store, genre, row, found);
    }
    progress(store + " " + genre + ": " + rows.length + " rows, " + hits.size + " hits so far");
    await pause(pauseMs);
  }
}

const tierOrder = { exact: 0, core: 1, adjacent: 2 };
const keywords = [...hits.values()].sort(
  (a, b) => a.store.localeCompare(b.store) || tierOrder[a.tier] - tierOrder[b.tier] || b.popularity - a.popularity,
);
const countTier = (tier) => keywords.filter((keyword) => keyword.tier === tier).length;

const output = {
  source: "tryastro.app /api/most-searched (Apple Search Ads popularity, top 500 per genre per store)",
  pulled_at: new Date().toISOString(),
  month: keywords[0]?.month ?? null,
  stores,
  genres,
  rows_scanned: scanned,
  counts: { total: keywords.length, exact: countTier("exact"), core: countTier("core"), adjacent: countTier("adjacent") },
  keywords,
};
process.stdout.write(JSON.stringify(output, null, 2) + "\n");
