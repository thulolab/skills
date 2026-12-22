import { resolve } from "node:path";
import { Context } from "../../scripts/lib/content-context.ts";
import { parse } from "../../scripts/lib/content-text.ts";

export const ROOT = resolve(import.meta.dirname, "../..");
export const LEDE = "Praying before you scroll gives your attention a moment to catch up with your thumb, and it costs nothing at all, so anyone can start today with one short line.";
export const DESCRIPTION = "How to pray before you scroll on iPhone, with the steps Apple documents and a plan for the days you tap past every reminder you set.";
export const BODY = "## First section\n\nPraying before you scroll starts with a short plain sentence about the habit and why it matters to people today.\n\n## Second section\n\nMore plain words about the second part of the same subject.\n\n## Questions\n\n### Is it hard to start?\n\nNot really, because one short line before the app opens is enough to begin with. You can lengthen it later.\n\n### Does it need an app?\n\nNo, the built in tools can remind you of a prayer, although they cannot hold the app shut for you.\n\n### Will it work every day?\n\nNot every day, and that is fine, because the aim is a habit you can pick up again after a miss.\n";

export function textOf(meta, body) {
  const head = Object.entries(meta).map(([k, v]) => k + ": " + v).join("\n");
  return "---\n" + head + "\n---\n\n" + body;
}

export function make(slug = "pray-first", body = BODY, over = {}) {
  const meta = {
    title: "Praying before you scroll | Example",
    h1: "Praying before you scroll",
    lede: LEDE,
    description: DESCRIPTION,
    path: "/" + slug + "/",
    published: "2026-12-20",
    updated: "2026-12-20",
    updated_text: "20 December 2026",
    section: "phone",
    ...over,
  };
  for (const key of Object.keys(meta)) if (meta[key] === null || meta[key] === undefined) delete meta[key];
  return parse("content/" + slug + ".md", textOf(meta, body));
}

export function context(sources, today = "2026-12-21", root = undefined) {
  return new Context(sources, { root: root ?? ROOT, today });
}

export function messages(rule, src, sources = undefined) {
  const list = sources ?? [src];
  const ctx = context(list);
  return rule(src, ctx).map(([, message]) => message);
}
