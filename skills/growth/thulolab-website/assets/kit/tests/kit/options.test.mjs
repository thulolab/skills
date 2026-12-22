import test from "node:test";
import assert from "node:assert/strict";
import { withConfig } from "./with-config.mjs";

const print = (expression) => "process.stdout.write(JSON.stringify(" + expression + "));";
const HELPERS = 'import { make, messages } from "./tests/kit/content-helpers.mjs"; import { EDITORIAL_RULES, overlap, floorFor } from "./scripts/lib/content-editorial.ts";';

test("a rule with a start date skips older pages and does not count them", () => {
  const code = HELPERS + 'const rule = EDITORIAL_RULES.find((r) => r.id === "md.boilerplate"); const body = (i) => "## Same heading\\n\\nWords " + i + "\\n";'
    + 'const old = Array.from({ length: 9 }, (_, i) => make("old" + i, body(i), { published: "2026-01-01" })); const now = Array.from({ length: 2 }, (_, i) => make("new" + i, body(i), { published: "2026-12-20" })); const all = [...old, ...now];'
    + print("all.flatMap((s) => messages(rule.check, s, all)).length");
  assert.ok(withConfig({}, code) > 0);
  assert.equal(withConfig({ editorial: { from: { "md.boilerplate": "2026-12-01" } } }, code), 0);
});

test("reference pages are named by any front matter field, and pairs of them have their own overlap limit", () => {
  const over = { editorial: { referenceMatch: { slug: "-meaning$" }, overlapReference: [2, 0.5], overlapGuide: [10, 0.9], quoteShortcode: "kjv|bible" } };
  const code = HELPERS + 'const body = "{{kjv 1 Corinthians 13:4-7}}\\n\\n{{bible Juan 3:16}}\\n"; const pair = (a, b) => { const all = [make(a, body), make(b, body)]; return messages(overlap, all[0], all).length; };'
    + print('[floorFor(make("hope-meaning", "")), floorFor(make("hope", "")), pair("a-meaning", "b-meaning"), pair("a-guide", "b-guide")]');
  assert.deepEqual(withConfig(over, code), [700, 1000, 1, 0]);
});

test("a rule can be switched off only with a reason and something else to hold its checklist items", () => {
  const code = 'import { RULE_IDS } from "./scripts/check-content.ts"; import { coverageProblems } from "./scripts/lib/seo/gate-coverage.ts";' + print('[RULE_IDS.includes("md.pace"), coverageProblems().filter((p) => p.includes("md.pace"))]');
  assert.equal(withConfig({}, code)[0], true);
  const [listed, problems] = withConfig({ rulesOff: { "md.pace": "no" } }, code);
  assert.equal(listed, false);
  assert.ok(problems.some((p) => p.includes("has no real reason")));
  assert.ok(problems.some((p) => p.includes("seo/coverage-overrides.json")));
});

test("only the Tailwind plug-ins and variants the site names are allowed", () => {
  const code = 'import { stylesheetErrors } from "./scripts/lib/style-rules.ts";' + print('stylesheetErrors("g.css", "@import \\"tailwindcss\\"; @plugin \\"@tailwindcss/typography\\"; @custom-variant dark (&:is(.dark *));").length');
  assert.equal(withConfig({}, code), 2);
  assert.equal(withConfig({ style: { plugins: ["@tailwindcss/typography"], variants: ["dark"] } }, code), 0);
});

test("a footer that sends Privacy to an unknown host fails, and an allowed host passes", () => {
  const code = 'import { errors, GOOD } from "./tests/kit/seo-helpers.mjs"; const foot = (host) => errors("trust.footer", GOOD.replace("<footer></footer>", "<footer><a href=\\"" + host + "/privacy/\\">P</a><a href=\\"/support/\\">S</a></footer>")).length;' + print('["", "https://thulolab.com", "https://elsewhere.example"].map(foot)');
  assert.deepEqual(withConfig({}, code), [0, 0, 1]);
});

test("a hidden outside link fails unless the site lists that exact link", () => {
  const code = 'import { Doc } from "./scripts/lib/content-doc.ts"; import { externalLinks } from "./scripts/lib/content-pages.ts";' + print('externalLinks(new Doc("/x/", "<main><div aria-hidden=\\"true\\"><a href=\\"https://badge.example/a\\">b</a></div></main>"), {}).length');
  assert.equal(withConfig({}, code), 1);
  assert.equal(withConfig({ hiddenLinks: ["https://badge.example/a"] }, code), 0);
});

test("a description is measured as readers see it, not as it is escaped", () => {
  const code = 'import { Doc } from "./scripts/lib/content-doc.ts"; import { head } from "./scripts/lib/content-pages.ts"; const page = (n) => new Doc("/x/", "<head><title>A fair title</title><meta name=\\"description\\" content=\\"" + "&#39;".repeat(n) + "\\"></head>");' + print("[130, 156].map((n) => head(page(n), { articles: {} }).length)");
  assert.deepEqual(withConfig({}, code), [0, 1]);
});
