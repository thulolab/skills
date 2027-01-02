import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { inFolder, source } from "./seo-bundles.mjs";
import { SITE, coverage, evidence, html, save, writeKeywords } from "./seo-keyword-bundles.mjs";

const HEADER = "phrase,country,language,source,value,position,page\n";
const match = (phrases, build) => inFolder((dir) => {
  save(join(dir, "phrases.csv"), HEADER + phrases.map(([phrase, language]) => `"${phrase}",us,${language},s,,,\n`).join(""));
  for (const [name, text] of Object.entries(build)) save(join(dir, "dist", name), text);
  const answer = coverage("match", join(dir, "phrases.csv"), join(dir, "dist"), "--site", SITE);
  return { ...answer, found: answer.status === 0 ? JSON.parse(answer.stdout) : null };
});
const places = (phrases, build) => Object.fromEntries(match(phrases, build).found.phrases.map(({ phrase, place, pages }) => [phrase, [place, ...pages.map((url) => new URL(url).pathname)]]));

test("the three places add up to the phrases", () => {
  const { found, stderr } = match([["Meal planner", "en"], ["shopping list", "en"], ["catering", "en"]], { "plan/index.html": html({ title: "The Meal-Planner", body: "With a <b>shop</b>ping list." }) });
  assert.deepEqual(found.phrases.map(({ place }) => place), ["head", "body", "nowhere"]);
  assert.match(stderr, /1 head, 1 body, 1 nowhere, 3 phrases on 1 pages, 0 unread/);
});

test("words match whole, without accents or case, and in their own language", () => {
  const build = { "a/index.html": html({ title: "Crème brûlée planner" }), "b/index.html": html({ title: "Planner", lang: "es-MX" }), "c/index.html": html({ title: "献立の計画表", lang: "ja" }), "d/index.html": html({ title: "खाना योजना", lang: "ne" }) };
  assert.deepEqual(places([["creme brulee", "en"], ["plan", "en"], ["planner", "es"], ["計画表", "ja"], ["खाना", "ne"], ["खान", "ne"]], build), { "creme brulee": ["head", "/a/"], plan: ["nowhere"], planner: ["head", "/b/"], 計画表: ["head", "/c/"], खाना: ["head", "/d/"], खान: ["nowhere"] });
});

test("the title, h1 and description count as the head, never across two of them", () => {
  const head = '<meta name="description" content="Cook for five">';
  assert.deepEqual(places([["for five", "en"], ["soup pan", "en"], ["pan", "en"], ["icon name", "en"]], { "index.html": html({ title: "Soup", h1: "Pan", head, body: "<svg><title>Icon name</title></svg>" }) }), { "for five": ["head", "/"], "soup pan": ["nowhere"], pan: ["head", "/"], "icon name": ["nowhere"] });
});

test("pages that search may not index are left out, and unreadable ones are named", () => {
  const meta = (content) => `<meta name="robots" content="${content}">`;
  const { found } = match([["soup", "en"]], {
    "open/index.html": html({ title: "Soup", head: meta("max-image-preview:none, index") }),
    "shut/index.html": html({ title: "Soup", head: meta("NOINDEX, follow") }),
    "copy/index.html": html({ title: "Soup", head: '<link rel="canonical" href="https://site.example/open/">' }),
    "moved/index.html": html({ title: "Soup", head: '<meta http-equiv="refresh" content="0;url=/open/">' }),
    "odd/index.html": "<html><body>no language</body></html>",
  });
  assert.deepEqual(found.pages.map(({ url }) => url), ["https://site.example/open/"]);
  assert.deepEqual(found.unread, ["odd/index.html"]);
});

test("an empty build or a phrase list with other columns is refused", () => {
  assert.equal(match([["soup", "en"]], { "shut.html": html({ title: "Soup", head: '<meta name="robots" content="none">' }) }).status, 2);
  inFolder((dir) => {
    save(join(dir, "phrases.csv"), "keyword\nsoup\n");
    save(join(dir, "dist/index.html"), html({ title: "Soup" }));
    assert.match(coverage("match", join(dir, "phrases.csv"), join(dir, "dist"), "--site", SITE).stderr, /needs the columns/);
  });
});

test("exports are collected with their source, and a zero becomes unknown", () => inFolder((dir) => {
  save(join(dir, "sources.json"), evidence());
  save(join(dir, "Queries.csv"), "\ufeffTop queries,Clicks,Impressions,CTR,Position\nmeal planner,4,\"1,120\",3%,8.2\n");
  save(join(dir, "rival.csv"), "Keyword,Search Volume,Rank,URL\nfree app,0,5,https://rival.example/app\n");
  const answer = coverage("collect", join(dir, "sources.json"));
  assert.equal(answer.status, 0, answer.stderr);
  assert.equal(answer.stdout, HEADER + "meal planner,us,en,gsc,1120,8.2,\nfree app,us,en,rival,,5,https://rival.example/app\n");
  assert.match(answer.stderr, /rival: 1 rows, sources\.json says 3/);
  assert.match(answer.stderr, /thread: .* Add its phrases by hand/);
  save(join(dir, "rival.csv"), "Keyword,Volume,Impressions\nx,1,2\n");
  assert.match(coverage("collect", join(dir, "sources.json")).stderr, /two columns could be the value/);
}));

test("running the command leaves nothing behind in the skill", () => inFolder((home) => {
  const scripts = join(home, "scripts");
  cpSync(source, scripts, { recursive: true, filter: (path) => !path.endsWith("__pycache__") });
  const before = readdirSync(scripts, { recursive: true }).length;
  save(join(home, "phrases.csv"), HEADER);
  save(join(home, "dist/index.html"), html({ title: "Soup" }));
  assert.equal(spawnSync("python3", [join(scripts, "coverage.py"), "match", join(home, "phrases.csv"), join(home, "dist"), "--site", SITE]).status, 0);
  assert.equal(readdirSync(scripts, { recursive: true }).length, before);
}));

test("the draft holds every phrase once with its demand, and no group", () => inFolder((dir) => {
  writeKeywords(dir);
  const draft = JSON.parse(coverage("draft", dir).stdout), sound = JSON.parse(readFileSync(join(dir, "decisions.json"), "utf8"));
  assert.deepEqual(draft.phrases, sound.phrases.map((line) => ({ ...line, group: null })));
  assert.deepEqual(draft.groups, []);
}));
