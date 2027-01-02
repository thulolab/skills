import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const script = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/check-article.mjs");
export const article = `---
title: "How to Grow Basil on a Windowsill"
description: "Basil on a windowsill needs light, a pot that drains and a pinch above the leaves."
---

Water basil when the top of the soil feels dry, and not before.

If yours keeps dying, you are probably being too kind to it. Wet roots can rot. If the soil is damp, wait until it dries. Choose a bright sill.

> Basil likes warm feet and a dry collar.
>
> Garden Book, page 12

A 2019 study found that basil on a bright sill grew twice as fast.

See [pots](/pots/), [light](/light/), [herbs](/herbs/) and [soil](/soil/).
`;

const needs = [
  { asks: "whether damp soil means waiting" },
  { asks: "how bright the windowsill has to be", question: "How bright should the sill be?" },
  { asks: "if roots recover once they rot", question: "Will rotten roots recover?" },
  { asks: "how to cut it without killing it", question: "Where do I cut basil?" },
];
export const heard = {
  covered: { [needs[0].asks]: "If the soil is damp, wait until it dries." },
  skipped: { [needs[1].asks]: "Our page on light answers this, see /basil-light/ for it", [needs[2].asks]: "Our page on repotting answers this, see /repot-basil/ for it", [needs[3].asks]: "Our page on cutting answers this, see /cut-basil/ for it" },
};

const today = new Date().toISOString().slice(0, 10);

export const forums = {
  searches: ["my basil keeps dying", "\"overwatered basil\"", "site:garden.example basil", "basil yellow leaves after:2026-01-01", "is damp soil bad for basil"],
  threads: Array.from({ length: 12 }, (_, index) => ({ title: `Basil, thread ${index}`, url: `https://${["garden", "herbs", "kitchen"][index % 3]}.example/${index}`, read: "thread", date: "2025-06", readOn: today, said: "I keep watering mine and the leaves still fall off", posts: 4, replies: "they say to feel the soil before you water", ...needs[index % 4] })),
};

const dated = (rows) => rows?.map((one) => ({ read: today, ...one }));

export const run = (change = {}) => {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "article-")));
  const at = (name, text) => (writeFileSync(join(folder, name), text), join(folder, name));
  const path = at("article.md", (change.article ?? ((one) => one))(article));
  const record = {
    writer: "writer",
    evidence: { none: "A watering rule. The Garden Book is quoted and claimed below." },
    search: { experiment: { action: "refresh", url: "https://site.example/basil", basis: "Readers ask when they should stop watering", quote: "If the soil is damp, wait until it dries.", start: "2025-02-01", review: "2025-03-01", metric: "clicks on the same queries" }, query: "grow basil indoors", country: "United States", language: "en", why: "When to skip watering", trends: { mode: "evergreen", check: `${new Date().toISOString().slice(0, 10)}: no recurring lift`, evidence: "Year-round watering queries in site search" }, ranking: ["a", "b", "c"].map((site) => ({ title: "Growing Basil", site: "https://" + site + ".example/basil" })) },
    answer: "Water basil when the top of the soil feels dry",
    moment: "you are probably being too kind to it",
    opening: { what: "Water basil when the top of the soil feels dry", why: "Wet roots can rot.", who: "If yours keeps dying", trust: "See [pots](/pots/), [light](/light/)" },
    background: { none: "A watering rule. It has no history the reader needs before watering a pot." },
    claims: ["Water basil when the top", "Wet roots can rot.", "Basil likes warm feet", "A 2019 study found that basil on a bright sill grew twice as fast.", "Choose a bright sill."].map((quote) => ({ quote, opened: "Garden Book page 12", says: "the same, in the same strength", against: "looked for a second study", verdict: "confirmed" })),
    planted: [{ kind: "context", real: "feels dry", false: "feels soaked" }, { kind: "overstatement", real: "twice as fast", false: "ten times as fast" }],
  };
  const page = { path, on: today, country: "us", query: "grow basil indoors", learned: "They head each part with the words people type, and so does this page.", own: {}, skipped: {}, answer: [],
    searches: [{ text: "grow basil indoors", kind: "volume", count: 900 }],
    ranking: ["a", "b", "c"].map((site) => ({ url: `https://${site}.example/basil`, title: "Growing basil", headings: ["Water and light"] })),
    listings: ["a", "b", "c", "d", "e"].map((site) => ({ url: `https://${site}.example/basil`, title: "Growing basil", text: "What the page says" })),
    forums, ...change.page, covered: { ...heard.covered, ...change.page?.covered }, skipped: { ...heard.skipped, ...change.page?.skipped } };
  record.search.page = at("search-page.json", JSON.stringify({ ...page, searches: dated(page.searches), ranking: dated(page.ranking), listings: dated(page.listings) }));
  const text = readFileSync(path, "utf8");
  const copy = at("copy.md", record.planted.reduce((all, { real, false: wrong }) => all.replace(real, wrong), text));
  const hashOf = (one) => spawnSync("node", [script, "--hash", one], { encoding: "utf8" }).stdout.trim();
  const water = "Water basil when the top of the soil feels dry";
  const wait = "If the soil is damp, wait until it dries.";
  const light = "Choose a bright sill.";
  const rot = "Wet roots can rot.";
  const ordinary = { scenario: "dry topsoil", quote: water, outcome: "water the pot", passed: true };
  const exception = { scenario: "still damp", quote: wait, outcome: "wait and check again", passed: true };
  const questions = ["When do I water?", "Why does it die?", "How much light?"].map(question => ({ question, critical: true }));
  const readings = {
    "facts-1.json": { by: "reader one", text: hashOf(copy), wrong: [
      { quote: "the top of the soil feels soaked", why: "Watering rule reversed", opened: "Garden Book p12" },
      { quote: "grew ten times as fast", why: "The comparison says twice", opened: "Growth trial p2" },
    ] },
    "editor-1.json": {
      by: "editor", verdict: "READY FOR EDITOR", text: hashOf(path),
      questions: questions.map((q, i) => ({ ...q, score: 3, where: [water, rot, light][i] })),
      ratings: { promise: 4, coverage: 4, evidence: 3, explanation: 3, payoff: 4, limits: 4, contribution: 4, economy: 4 },
      reasons: {
        promise: { quote: water, why: "Starts with a test the grower can perform" },
        coverage: { quote: light, why: "The location closes the last open question" },
        evidence: { quote: "A 2019 study found", why: "The trial is limited to a bright sill" },
        explanation: { quote: rot, why: "Gives the mechanism for root loss" },
        payoff: { quote: wait, why: "The reader can decide whether to pause" },
        limits: { quote: wait, why: "The damp case reverses the action" },
        contribution: { quote: "you are probably being too kind to it", why: "Identifies how extra care can cause damage" },
        economy: { quote: rot, why: "One short line explains why waiting helps" },
      },
      ordinary, exception,
      style: { approach: "practical answer", quote: water, effect: "The condition is visible before the explanation", decision: "Keep the direct opening" },
      contribution: { quote: wait, why: "The reader gets a specific stopping condition for watering instead of a fixed schedule." },
      blockers: [],
    },
    "questions-1.json": { by: "questioner", questions },
    "listener-1.json": { by: "somebody new", text: hashOf(path), twice: [], retold: [] },
    "person-1.json": { by: "a windowsill grower", text: hashOf(path), came: "When do I water it?", answer: "Water basil when the top of the soil feels dry, and not before.", open: [], parts: [{ part: "the page", mine: "you are probably being too kind to it.", helps: "Wet roots can rot. If the soil is damp, wait until it dries.", now: "I can leave it alone without feeling that I neglect it" }] },
    "visitor-1.json": { by: "reader two", text: hashOf(path), mark: 9, task: ordinary, remember: water, send: "my sister, whose basil always dies" },
    "visitor-2.json": { by: "reader three", text: hashOf(path), mark: 10, task: exception, remember: wait, send: "a neighbour with a new kitchen" },
  };
  change.record?.(record, at);
  change.readings?.(readings);
  mkdirSync(join(folder, "readings"));
  for (const [name, reading] of Object.entries(readings)) at(join("readings", name), JSON.stringify(reading));
  const result = spawnSync("node", [script, path, "--readings", join(folder, "readings"), "--record", at("record.json", JSON.stringify(record)), "--source", at("source.tsv", "GB\t12\tBasil likes warm feet and a dry collar."), "--pages", at("pages.tsv", "/pots/\tPots\n/light/\tLight\n/herbs/\tHerbs\n/soil/\tSoil\n/basil-light/\tLight for basil\n/repot-basil/\tRepotting\n/cut-basil/\tCutting\n"), ...(change.args?.(at) ?? [])], { encoding: "utf8" });
  return { code: result.status, out: result.stdout + result.stderr };
};
export const caught = (change, message) => {
  const { code, out } = run(change);
  assert.equal(code, 1, out);
  assert.match(out, message);
};
export const swap = (from, to) => ({ article: (text) => { assert.ok(text.includes(from)); return text.replace(from, () => to); } });
