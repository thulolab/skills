import { existsSync, readFileSync } from "node:fs";

export const RELATIONS = {
  cited: { needs: [], means: "a source we read and trust. Leave the link plain" },
  paid: { needs: ["sponsored", "nofollow"], means: "money or a gift is behind it. Mark it sponsored" },
  visitor: { needs: ["ugc", "nofollow"], means: "a visitor wrote it. Mark it ugc" },
  distrusted: { needs: ["nofollow"], means: "we name it and do not vouch for it. Mark it nofollow" },
};
const QUALIFIERS = ["nofollow", "sponsored", "ugc"];
const INVENTED = ["dofollow", "follow"];
const KINDS = ["story", "study", "figures"];
const VAGUE = /^(?:here|click here|this|this (?:page|site|link|article|study|report|post)|(?:the )?(?:link|source|article|study|report|website)|read more|learn more|more|https?:.*)$/i;
const said = (value, least) => typeof value === "string" && value.trim().length >= least;

const source = (link) => String(link).split("#")[0];

export const relFault = (relation, rel) => {
  if (!Object.hasOwn(RELATIONS, relation)) return `"${relation}" is not a relation. Choose ${Object.keys(RELATIONS).join(", ")}`;
  const tokens = String(rel ?? "").toLowerCase().split(/[\s,]+/).filter(Boolean);
  const invented = tokens.find((token) => INVENTED.includes(token));
  if (invented) return `rel="${invented}" does not exist. A link without a mark is already followed`;
  const { needs, means } = RELATIONS[relation];
  const marks = tokens.filter((token) => QUALIFIERS.includes(token));
  if (needs.length ? marks.some((mark) => needs.includes(mark)) : !marks.length) return "";
  return `rel="${tokens.join(" ")}" is wrong for ${relation}: ${means}`;
};

export const evidenceFaults = ({ evidence, links = [], outside, parts }) => {
  const faults = [];
  const items = Array.isArray(evidence) ? evidence : [];
  if (!Array.isArray(evidence) && !said(evidence?.none, 20)) faults.push('nothing recorded. Name one true story and one study or set of figures, or say in "none" why this page needs neither');
  for (const item of items) {
    const name = `"${String(item?.quote).slice(0, 60)}"`;
    if (!KINDS.includes(item?.kind)) faults.push(`${name} is no ${KINDS.join(", ")}`);
    if (!said(item?.quote, 12) || !outside.includes(item?.link) || !parts.some((part) => part.includes(item.quote) && part.includes(`](${item.link})`))) faults.push(`${name} and the link to its source do not stand in one part of the article`);
    for (const [field, what] of [["who", "who it happened to, or who measured it"], ["opened", "what was opened and read"], ["limits", "what it does not show"]]) if (!said(item?.[field], 8)) faults.push(`${name} lacks ${what}`);
  }
  if (Array.isArray(evidence)) {
    if (!items.some((item) => item?.kind === "story")) faults.push("no true story of a person the reader can look up");
    if (!items.some((item) => ["study", "figures"].includes(item?.kind))) faults.push("no study and no figures");
    if (new Set(items.map((item) => source(item?.link))).size < items.length) faults.push("one source stands in for two. Find another");
  }
  const cited = items.map((item) => item?.link);
  for (const row of links) {
    if (!Object.hasOwn(RELATIONS, row?.relation)) faults.push(relFault(row?.relation));
    if (cited.map(source).includes(source(row?.link)) && row.relation !== "cited") faults.push(`${row.link} is evidence and ${row.relation}. Evidence comes from a source we trust and were not paid to name`);
  }
  for (const link of new Set(outside)) if (!cited.includes(link) && !links.some((row) => row?.link === link)) faults.push(`nobody said what ${link} is. Add it to evidence, or to outside with its relation`);
  return faults;
};

const attribute = (tag, name) => new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(tag)?.slice(1).find((value) => value !== undefined);

export const renderedRels = (html) => {
  const rels = new Map();
  for (const [, tag] of html.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<a\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)) {
    const href = attribute(tag, "href")?.replaceAll("&amp;", "&").replaceAll("&#38;", "&");
    if (href) rels.set(href, [...(rels.get(href) ?? []), attribute(tag, "rel") ?? ""]);
  }
  return rels;
};

export const vagueLinks = (body) => [...body.matchAll(/(?<!!)\[([^\]]*)\]\((https?:[^)\s]+)[^)]*\)/g)].filter(([, text]) => VAGUE.test(text.trim()) || !text.trim()).map(([, text, link]) => `"${text}" does not say what ${link} holds. Link the words that name it`);

export const checkEvidence = ({ record, body, outside, page, fail }) => {
  const links = record.outside ?? [];
  for (const fault of evidenceFaults({ evidence: record.evidence, links, outside, parts: body.split(/^(?=## )/m) })) fail("evidence", fault);
  if (!outside.length) return;
  if (!page || !existsSync(page)) return fail("links", "the page as it is served was not read. Pass its built HTML with --page, because a site can add marks to a link that the text never shows");
  const rels = renderedRels(readFileSync(page, "utf8"));
  for (const link of new Set(outside)) {
    if (!rels.has(link)) fail("links", `${link} is not in ${page}`);
    const relation = links.find((row) => row?.link === link)?.relation ?? "cited";
    for (const rel of rels.get(link) ?? []) if (relFault(relation, rel)) fail("links", `${link}: ${relFault(relation, rel)}`);
  }
};
