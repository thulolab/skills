#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const covered = join(import.meta.dirname, "../../../skills/growth/thulolab-seo/scripts/article-evidence.mjs");
const source = readFileSync(covered, "utf8");
const subsets = (list) => list.reduce((all, one) => [...all, ...all.map((set) => [...set, one])], [[]]);

const TOKENS = ["nofollow", "sponsored", "ugc", "dofollow", "follow", "noopener", "noreferrer", "external"];
const GUIDANCE = {
  cited: (has) => !has("nofollow") && !has("sponsored") && !has("ugc"),
  paid: (has) => has("sponsored") || has("nofollow"),
  visitor: (has) => has("ugc") || has("nofollow"),
  distrusted: (has) => has("nofollow"),
};
const marks = ({ relFault, renderedRels }) => {
  let count = 0;
  for (const [relation, right] of Object.entries(GUIDANCE)) for (const set of subsets(TOKENS)) for (const gap of [" ", ",", " , "]) for (const shout of [false, true]) for (const mark of ['"', "'"]) for (const first of [false, true]) {
    count++;
    const rel = shout ? set.join(gap).toUpperCase() : set.join(gap);
    const attributes = [`rel=${mark}${rel}${mark}`, 'href="https://source.example/?a=1&amp;b=2"', 'data-rel="nofollow"'];
    const tag = `<a ${(first ? attributes : attributes.toReversed()).join(" ")}>the source</a>`;
    const read = renderedRels(tag).get("https://source.example/?a=1&b=2");
    const expected = right((one) => set.includes(one)) && !set.includes("dofollow") && !set.includes("follow");
    const accepted = read?.length === 1 && relFault(relation, read[0]) === "";
    if (accepted !== expected) return { count, broken: `a ${relation} link served as ${tag} is ${accepted ? "accepted and must be refused" : "refused and must be accepted"}` };
  }
  return { count };
};

const FLAWS = ["words not in the article", "link not in the article", "link in another part", "nobody named", "nothing opened", "no limit given"];
const KINDS = ["story", "study", "figures", "opinion"];
const ONE = "https://one.example/";
const TWO = "https://two.example/";
const EXTRA = "https://extra.example/";
const WORDS = ["The first thing that happened.", "The second thing, measured."];
const gate = ({ evidenceFaults }) => {
  let count = 0;
  const shapes = KINDS.flatMap((kind) => subsets(FLAWS).map((flaws) => ({ kind, flaws, sound: kind !== "opinion" && !flaws.length })));
  const item = ({ kind, flaws }, index, link) => ({
    kind,
    quote: flaws.includes(FLAWS[0]) ? "Words that stand nowhere." : flaws.includes(FLAWS[2]) ? "Words in the far part." : WORDS[index],
    link: flaws.includes(FLAWS[1]) ? "https://missing.example/" : link,
    who: flaws.includes(FLAWS[3]) ? "" : "the person named",
    opened: flaws.includes(FLAWS[4]) ? "" : "the page itself",
    limits: flaws.includes(FLAWS[5]) ? "" : "one person only",
  });
  for (const one of shapes) for (const two of shapes) for (const same of [false, true]) for (const relation of ["", "cited", "paid", "visitor", "distrusted"]) for (const extra of ["absent", "undeclared", "cited", "paid", "friend"]) {
    count++;
    const evidence = [item(one, 0, ONE), item(two, 1, same ? ONE : TWO)];
    const outside = [ONE, ...(same ? [] : [TWO]), ...(extra === "absent" ? [] : [EXTRA])];
    const links = [...(relation ? [{ link: ONE, relation }] : []), ...(["absent", "undeclared"].includes(extra) ? [] : [{ link: EXTRA, relation: extra }])];
    const parts = [`${WORDS.join(" ")} ${outside.map((link) => `[a source](${link})`).join(" ")}`, "Words in the far part."];
    const kinds = [one.kind, two.kind];
    const expected = one.sound && two.sound && kinds.includes("story") && kinds.some((kind) => ["study", "figures"].includes(kind)) && !same && ["", "cited"].includes(relation) && ["absent", "cited", "paid"].includes(extra);
    const accepted = !evidenceFaults({ evidence, links, outside, parts }).length;
    if (accepted !== expected) {
      const tell = ({ kind, flaws }) => `${kind} (${flaws.join(", ") || "sound"})`;
      return { count, broken: `${tell(one)} and ${tell(two)}, ${same ? "one shared source" : "two sources"}, first source ${relation || "not listed"}, extra link ${extra}: ${accepted ? "accepted and must be refused" : "refused and must be accepted"}` };
    }
  }
  return { count };
};

const exceptions = ({ evidenceFaults }) => {
  let count = 0;
  for (const length of [0, 1, 19, 20, 21]) for (const padding of ["", "  "]) for (const extra of ["absent", "cited", "undeclared"]) {
    const evidence = { none: padding + "x".repeat(length) + padding };
    const links = extra === "cited" ? [{ link: EXTRA, relation: "cited" }] : [];
    const outside = extra === "absent" ? [] : [EXTRA];
    const accepted = !evidenceFaults({ evidence, links, outside, parts: [] }).length;
    const expected = length >= 20 && extra !== "undeclared";
    count++;
    if (accepted !== expected) return { count, broken: `reason of length ${length}, padding ${padding.length}, extra link ${extra}, accepted ${accepted}` };
  }
  return { count };
};

const sections = ({ evidenceFaults }) => {
  let count = 0;
  const PARTS = ["", "#results", "#method"];
  for (const one of PARTS) for (const two of PARTS) for (const same of [false, true]) for (const relation of ["", "cited", "paid", "visitor", "distrusted"]) for (const listed of PARTS) {
    count++;
    const evidence = [[ONE + one, "story"], [(same ? ONE : TWO) + two, "study"]].map(([link, kind], index) => ({ kind, link, quote: WORDS[index], who: "the person named", opened: "the page itself", limits: "one person only" }));
    const links = relation ? [{ link: ONE + listed, relation }] : [];
    const outside = [...new Set([...evidence, ...links].map(({ link }) => link))];
    const parts = [`${WORDS.join(" ")} ${outside.map((link) => `[a source](${link})`).join(" ")}`];
    const expected = !same && ["", "cited"].includes(relation);
    const accepted = !evidenceFaults({ evidence, links, outside, parts }).length;
    if (accepted !== expected) return { count, broken: `${evidence.map(({ link }) => link).join(" and ")}, with ${ONE + listed} ${relation || "not listed"}: ${accepted ? "accepted and must be refused" : "refused and must be accepted"}` };
  }
  return { count };
};

const naming = ({ vagueLinks }) => {
  let count = 0;
  const things = ["page", "site", "website", "link", "source", "article", "study", "survey", "report", "post"];
  const bare = ["here", "this", "read more", ...["", "a ", "an ", "the ", "this ", "that ", "one "].flatMap((which) => things.map((thing) => which + thing))];
  for (const words of bare) for (const named of [false, true]) for (const shout of [false, true]) {
    count++;
    const text = (shout ? words.toUpperCase() : words) + (named ? " of 40 basil pots" : "");
    const accepted = !vagueLinks(`See [${text}](${ONE}).`).length;
    if (accepted !== named) return { count, broken: `a link on "${text}" is ${accepted ? "accepted and must be refused" : "refused and must be accepted"}` };
  }
  return { count };
};

const PROPERTIES = { "a reason for omitting evidence still requires declared outside links": exceptions, "every link carries the mark its relation calls for": marks, "two evidence records require distinct sources for a story and a study or figures": gate, "two parts of one page are one source": sections, "link words name more than the kind of thing": naming };
const check = async (text, folder, name) => {
  const file = join(folder, `${name}.mjs`);
  writeFileSync(file, text);
  const code = await import(pathToFileURL(file));
  return Object.entries(PROPERTIES).map(([property, prove]) => ({ property, ...prove(code) }));
};

const BREAKS = [
  ["a short reason passes", "said(evidence?.none, 20)", "said(evidence?.none, 19)"],
  ["a sufficient reason fails", "said(evidence?.none, 20)", "said(evidence?.none, 21)"],
  ["an exception hides an undeclared link", "if (!cited.includes(link) &&", "if (items.length && !cited.includes(link) &&"],
  ["a cited source may carry any mark", ": !marks.length", ": true"],
  ["a paid link needs no mark", 'needs: ["sponsored", "nofollow"]', "needs: []"],
  ["dofollow is accepted", 'const INVENTED = ["dofollow", "follow"]', "const INVENTED = []"],
  ["capitals hide a mark", ".toLowerCase().split", ".split"],
  ["a comma hides a mark", "split(/[\\s,]+/)", "split(/\\s+/)"],
  ["data-rel is read as rel", "(?:^|\\\\s)${name}", "${name}"],
  ["no story needed", 'item?.kind === "story"', "true"],
  ["no study needed", '["study", "figures"].includes(item?.kind)', "true"],
  ["one source counted twice", ".size < items.length", ".size < 1"],
  ["the source may stand in another part", "parts.some((part) => part.includes(item.quote) && part.includes(`](${item.link})`))", "parts.some((part) => part.includes(item.quote))"],
  ["limits not asked for", ', ["limits", "what it does not show"]', ""],
  ["a paid link may be the evidence", 'row.relation !== "cited"', "false"],
  ["two parts of one page count as two sources", "items.map((item) => source(item?.link))", "items.map((item) => item?.link)"],
  ["a paid link to another part of the evidence page passes", "cited.map(source).includes(source(row?.link))", "cited.includes(row?.link)"],
  ['"a study" passes as link words', "(?:an?|the|this|that|one) ", "(?:the|this) "],
  ["an unexplained link passes", "!links.some((row) => row?.link === link)", "false"],
];

const folder = mkdtempSync(join(tmpdir(), "article-sources-"));
let failed = false;
try {
  for (const { property, count, broken } of await check(source, folder, "code")) {
    console.log(broken ? `BROKEN  ${property}\n        ${broken}` : `holds   ${property}, in all ${count.toLocaleString("en")} cases`);
    failed ||= Boolean(broken);
  }
  for (const [index, [name, from, to]] of BREAKS.entries()) {
    if (source.split(from).length !== 2) {
      console.log(`STALE   "${name}" no longer matches the code. Rewrite this break`);
      failed = true;
      continue;
    }
    const hit = (await check(source.replace(from, () => to), folder, `break-${index}`)).find(({ broken }) => broken);
    console.log(hit ? `caught  ${name}: ${hit.broken}` : `MISSED  ${name}`);
    failed ||= !hit;
  }
} finally {
  rmSync(folder, { recursive: true });
}
const now = createHash("sha256").update(source).digest("hex").slice(0, 16);
const confirmed = /Confirmed content: `([0-9a-f]{16})`/.exec(readFileSync(join(import.meta.dirname, "SKILL.md"), "utf8"))?.[1];
if (now !== confirmed) {
  console.log(`CHANGED article-evidence.mjs is ${now}, last confirmed at ${confirmed}. Read the change, then follow "After a change"`);
  failed = true;
}
console.log(failed ? "Not proved." : "Proved.");
process.exitCode = failed ? 1 : 0;
