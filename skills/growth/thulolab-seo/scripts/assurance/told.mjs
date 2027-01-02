export const dollars = (millionths) => `${(millionths / 1e6).toFixed(6)} dollars`;
export const tally = (groups) => Object.entries(Object.groupBy(groups, ({ decision }) => decision)).map(([decision, { length }]) => `${length} ${decision}`).join(", ");

export const onIndex = (watch) => {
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

export const answersIn = ({ engines, terms, unanswered, open }) => {
  const { asked, unknown, left } = answersTold({ engines: engines.map(({ engine }) => engine), buyers: terms.buyers, unanswered, open });
  return [asked.join(", "), unknown, left].filter(Boolean).join(". ");
};
