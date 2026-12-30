import { POLICY, reason, ratio } from "./contract.mjs";
import { digest } from "./util.mjs";

const TOKEN = /\p{Extended_Pictographic}(?:\u200d\p{Extended_Pictographic}|[\ufe0f\u{1f3fb}-\u{1f3ff}])*|[\p{L}\p{M}\p{N}]+|[^\s]/gu;
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

export const visible = (text) => text.normalize("NFC").trim();
export function tokens(text, language) {
  const folded = visible(text).toLocaleLowerCase(language);
  return (folded.match(TOKEN) ?? []).flatMap((t) => (UNSPACED.test(t) ? [...new Intl.Segmenter(language, { granularity: "word" }).segment(t)].map((s) => s.segment) : [t]));
}
export const phraseKey = (text, language) => tokens(text, language).join("\u0000");

const spans = (words, phrase) => {
  if (!phrase.length) return [];
  const out = [];
  for (let i = 0; i + phrase.length <= words.length; i++) if (phrase.every((p, k) => words[i + k] === p)) out.push([i, i + phrase.length]);
  return out;
};

export function classifier(brand, language) {
  const aliases = brand.aliases.map((a) => ({ words: tokens(a.text, a.language ?? language), language: a.language ?? language, ambiguous: !!a.ambiguous }));
  const exclude = brand.exclude.map((text) => tokens(text, language));
  const classify = (query) => {
    const states = new Set();
    for (const a of aliases) {
      const words = tokens(query, a.language);
      const barred = exclude.flatMap((phrase) => spans(words, phrase));
      for (const [from, to] of spans(words, a.words)) if (!barred.some(([x, y]) => from >= x && to <= y)) states.add(a.ambiguous ? "unknown" : "branded");
    }
    return states.has("branded") ? "branded" : states.has("unknown") ? "unknown" : "other";
  };
  return { id: `aliases-v${POLICY.classifier}-${digest({ brand, language }, 8)}`, classify };
}

export function classifyQueries(rows, brand, language) {
  const { id, classify } = classifier(brand, language);
  const distinct = new Map();
  for (const row of rows) {
    const query = visible(row.query);
    const at = distinct.get(query) ?? { query, clicks: 0, impressions: 0 };
    at.clicks += row.clicks;
    at.impressions += row.impressions;
    distinct.set(query, at);
  }
  const out = { method: id, branded: { queries: 0, clicks: 0, impressions: 0 }, other: { queries: 0, clicks: 0, impressions: 0 }, unknown: { queries: 0, clicks: 0, impressions: 0 } };
  for (const row of distinct.values()) {
    const group = out[classify(row.query)];
    group.queries++;
    group.clicks += row.clicks;
    group.impressions += row.impressions;
  }
  return out;
}

export function split(total, branded, other, unit = "clicks") {
  const none = (code, text, recovery) => ({ total, branded, other, unknown: null, share: null, coverage: null, reason: reason(code, text, recovery) });
  if (total === null) return none("no-total", "the property total is missing", "Collect the property total for the same window and filters.");
  if (branded === null || other === null) return none("missing-class", "one brand class was not measured, which is not the same as zero", "Use a classifier that reports both classes, or add brand aliases.");
  const unknown = total - branded - other;
  if (unknown < 0) return none("negative-residual", `brand and other ${unit} add up to ${branded + other}, more than the total ${total}`, "Check that the split and the total use the same property, dates and filters.");
  return { total, branded, other, unknown, share: ratio(branded, branded + other), coverage: ratio(branded + other, total), reason: total === 0 ? reason("no-traffic", "the total is a measured zero, so no share exists", "Nothing to fix. Wait for traffic.") : null };
}
