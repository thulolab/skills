import { resolve } from "node:path";

export const RANKING_MIN = 3, LISTINGS_MIN = 5, FRESH_DAYS = 30, OWN_SHARE = 0.2, SEARCH_COVERED = 0.6, HEADING_COVERED = 0.5, QUESTION_COVERED = 0.75, ANSWER_WORDS = 60, QUESTION_PARTS = 3, FORUM_SEARCHES = 5, FORUM_THREADS = 10, FORUM_SITES = 3, FORUM_READ = 5, FORUM_QUESTIONS = 3, NEED_WORDS = 4, REPLY_WORDS = 6, COPIED_WORDS = 8;
export const KINDS = ["search-console", "volume", "autocomplete", "people-also-ask", "related"] as const;
export type Search = { text: string; kind: (typeof KINDS)[number]; count?: number; read?: string };
export type Ranking = { url: string; title: string; headings: string[]; read?: string };
export type Listing = { title: string; url: string; text: string; read?: string };
export type Thread = { title: string; url: string; read: "thread" | "listing"; asks: string; question?: string; date?: string; readOn?: string; posts?: number; replies?: string };
export type Forums = { searches: string[]; threads?: Thread[]; none?: string };
export type Research = { forums?: Forums; path: string; site?: string; on: string; country: string; query: string; searches: Search[]; ranking: Ranking[]; learned: string; own: Record<string, string>; listings: Listing[]; answer: string[]; covered: Record<string, string>; skipped: Record<string, string> };

const LITTLE = new Set(`a about after an and are at be being best by do does during for from good how i if in is it its me mean meaning my near of on or our s say says so that the this to us was we were what when where which who why with you your
al como con cual de del dela dice donde el en es esta este la las lo los mi para pero por que quien se segun si sin sobre son su sus tu un una uno y significa significado
ao aos as com da das do dos e em na nas no nos o os ou pelo pela qual quem sua seu um uma
am auf aus bei das dem den der die ein eine einen einer fur im ist mit sich und uber von was welche wer wie zu zum zur bedeutet bedeutung
au aux avec ce ces chez comment dans des du et est le les leur ou par pour quel quelle qui sur une veut dire signification
che chi ci come da dal dalla dei del della delle di e gli i il nel nella per piu quale questo sono significa significato
co czy do i jak jest kto na nie o od po sie w z za znaczy znaczenie
att av den det ett for fran hur i ar med och om pa som till vad varfor vem betyder betydelse
nuestro nuestra nuestros nuestras nosso nossa nossos nossas unser unsere notre nos nostro nostra nostri nostre inspire inspiring actionable awesome powerful
bible bibles biblical bibel biblia biblico biblicos bibbia biblici biblique bibeln bibelns biblii kjv verse verses scripture scriptures versiculo versiculos versetto versetti verset versets bibelvers bibelverse bibelord werset wersety wersetow`.split(/\s+/));
const QUESTION = /\?$|^(?:how|what|why|who|when|where|which|como|que|por que|quien|cuando|cual|o que|quem|qual|wie|was|warum|wer|comment|pourquoi|qui|quel|come|che cosa|cosa|perche|chi|jak|co|dlaczego|kto|hur|vad|varfor|vem) /;

export const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/ß/g, "ss").replace(/['’]s\b/g, "").replace(/[^\p{L}\p{N}?:]+/gu, " ").trim();
export const words = (text: string): string[] => [...new Set(fold(text).split(/[ ?:]+/).filter((word) => word && !LITTLE.has(word) && !/^20\d\d$/.test(word)))];
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && a.slice(0, 5).slice(0, Math.min(a.length, b.length)) === b.slice(0, 5).slice(0, Math.min(a.length, b.length)));
const shared = (a: string[], b: string[]) => a.filter((one) => b.some((two) => same(one, two))).length;

export function headingsOf(text: string): string[] {
  return [...text.replace(/^---\n[\s\S]*?\n---\n/, "").matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1].replace(/\{\{q [^|}]*\| ?([^}]*)\}\}/g, "$1").replace(/[*_]/g, "").trim());
}

export const isQuestion = (text: string) => QUESTION.test(fold(text));

export function searchFor(heading: string, searches: Search[], query: string): Search | undefined {
  const own = words(heading), main = words(query), subject = own.filter((word) => !main.some((one) => same(one, word)));
  if (!own.length) return undefined;
  return searches.map((search) => {
    const asked = words(search.text), hit = shared(asked, own);
    const enough = asked.length > 0 && hit >= (asked.length <= 2 ? asked.length : asked.length * SEARCH_COVERED) && shared(own, asked) > 0 && shared(subject, asked) >= subject.length * HEADING_COVERED;
    return { search, score: enough ? hit / asked.length + shared(own, asked) / own.length + (isQuestion(heading) && isQuestion(search.text) ? 0.5 : 0) : 0 };
  }).filter((one) => one.score > 0).sort((a, b) => b.score - a.score || (b.search.count ?? 0) - (a.search.count ?? 0))[0]?.search;
}

export function answerTo(question: string, text: string): string[] {
  const asked = words(question), blocks = text.replace(/^\{\{\/?faq\}\}$/gm, "").replace(/^(#{1,6} .*)$/gm, "$1\n").split(/\n[ \t]*\n/).map((block) => block.trim());
  return blocks.flatMap((block, i) => {
    const heading = /^#{2,3} (.+)$/.exec(block)?.[1];
    return heading && isQuestion(heading) && shared(asked, words(heading)) >= asked.length * QUESTION_COVERED ? [blocks[i + 1] ?? ""] : [];
  });
}

const FURNITURE = /comment|comentario|coment[aá]rio|commentaire|kommentar|commento|komentarz|respuesta|cancel|newsletter|bolet[ií]n|subscri|suscr|sign up|share|related|relacionad|trending|popular|recient|recent|author|autor|transcript|video|podcast|download|descarga|categor|sidebar|search|buscar|free |gratis|copyright|©|software|giving|church|iglesia/i;

export function expected(research: Research, text: string): string[] {
  const about = words(research.query ?? ""), said = words(text), told = (asked: string[]) => shared(asked, said) === asked.length;
  const sites = new Map<string, Set<string>>();
  const pages = [...(research.ranking ?? []).flatMap((one) => (one.headings ?? []).map((heading) => [one.url, heading])), ...(research.listings ?? []).map((one) => [one.url, one.title])];
  for (const [url, heading] of pages) {
    if (FURNITURE.test(heading)) continue;
    for (const word of words(heading)) if (!/^\d+$/.test(word) && word.length > 3 && !shared([word], about)) {
      const known = [...sites.keys()].find((one) => same(one, word)) ?? word;
      sites.set(known, (sites.get(known) ?? new Set()).add(host(url)));
    }
  }
  const common = [...sites].filter(([word, on]) => on.size >= 2 && !told([word])).map(([word]) => word);
  const asked = (research.searches ?? []).filter((one) => one.kind === "people-also-ask").map((one) => one.text);
  const related = (research.searches ?? []).filter((one) => one.kind === "related" && !told(words(one.text))).map((one) => one.text);
  const needs = (research.forums?.threads ?? []).map((one) => one.asks?.trim()).filter(Boolean);
  return [...new Set([...asked, ...(research.answer ?? []), ...needs, ...related, ...common])];
}

const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (value = "") => DAY.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
const pastDay = (value?: string) => isDay(value) && Date.parse(value!) <= Date.now() + 86400000;
const isDate = (value = "") => /^\d{4}(?:-\d{2}){0,2}$/.test(value) && isDay(value + "-01-01".slice(value.length - 4));

export function sharedRun(text: string, other: string): string {
  const list = (one: string) => fold(one).split(/[ ?:]+/).filter(Boolean);
  const own = ` ${list(text.replace(/\]\([^)]*\)/g, "]")).join(" ")} `, said = list(other);
  return said.slice(0, 1 - COPIED_WORDS).map((_, i) => said.slice(i, i + COPIED_WORDS).join(" ")).find((run) => own.includes(` ${run} `)) ?? "";
}

export const pagesNamed = (why: string): string[] => [...why.matchAll(/(?:^|\s)((?:\/[\w-]+)+\/)/g)].map((match) => match[1]);

function forumProblems(forums: Forums | undefined, site: string, skipped: Record<string, string>, pages?: Set<string>): string[] {
  if (!forums) return ["nobody read what people say to each other. Follow FORUMS.md and add it with --forums"];
  const out: string[] = [], searches = new Set((forums.searches ?? []).map(fold).filter(Boolean)), threads = forums.threads ?? [];
  if (searches.size < FORUM_SEARCHES) out.push(`forums needs ${FORUM_SEARCHES} different searches, it has ${searches.size}`);
  if (!threads.length) return (forums.none ?? "").trim().length < 40 ? [...out, "forums has no threads. Say in none what was tried and what came back"] : out;
  for (const one of threads) {
    const asks = fold(one.asks ?? "");
    if (!host(one.url) || !one.title?.trim() || !["thread", "listing"].includes(one.read)) out.push(`forum thread "${one.title || one.url}" needs its title, its address, and whether the thread or only the listing was read`);
    else if (host(one.url) === site) out.push(`forum thread ${one.url} is on our own site`);
    if (one.read === "thread" && (!Number.isInteger(one.posts) || one.posts! < 2)) out.push(`forum thread "${one.title}" is marked as read. Write in posts how many posts you read, the first one included, or call it a listing`);
    if (one.read === "thread" && fold(one.replies ?? "").split(" ").length < REPLY_WORDS) out.push(`forum thread "${one.title}" is marked as read. Say in replies, in your own words, what the others answered`);
    if (!pastDay(one.readOn)) out.push(`forum thread "${one.title}" needs readOn, the day you opened it, YYYY-MM-DD`);
    if (one.read === "thread" ? !isDate(one.date) : one.date && !isDate(one.date)) out.push(`forum thread "${one.title}" needs date, when its first post was written: YYYY, YYYY-MM or YYYY-MM-DD`);
    else if (one.date && one.readOn && one.date > one.readOn.slice(0, one.date.length)) out.push(`forum thread "${one.title}" was read on ${one.readOn}, before it was written`);
    if (asks.split(" ").length < NEED_WORDS) out.push(`forum thread "${one.title}" does not say what the person needs`);
    else if (fold(one.title ?? "").includes(asks)) out.push(`forum thread "${one.title}" repeats its title in asks. Say in your own words what the person needs`);
  }
  const addresses = new Set(threads.map((one) => one.url)).size, sites = new Set(threads.map((one) => host(one.url)).filter(Boolean)).size;
  if (addresses < FORUM_THREADS || sites < FORUM_SITES) out.push(`forums has ${addresses} threads from ${sites} sites, it needs ${FORUM_THREADS} from ${FORUM_SITES}`);
  const read = new Set(threads.filter((one) => one.read === "thread").map((one) => one.url)).size, questions = new Set(threads.map((one) => fold(one.question ?? "")).filter(isQuestion)).size;
  if (read < FORUM_READ) out.push(`${read} forum threads were read to the end, it needs ${FORUM_READ}. A title does not show what the others answered`);
  if (questions < FORUM_QUESTIONS) out.push(`${questions} questions were taken from the forums, it needs ${FORUM_QUESTIONS}. Put the question a person would type in question`);
  for (const need of new Set(threads.map((one) => one.asks?.trim()))) {
    if (!(need in skipped) || new Set(threads.filter((one) => one.asks?.trim() === need).map((one) => one.url)).size < 2) continue;
    const named = pagesNamed(skipped[need]);
    if (named.length && pages && !named.some((page) => pages.has(page))) out.push(`the article leaves "${need}" to ${named.join(" and ")}, which is not in the list of pages`);
    if (!named.length) out.push(`several forum threads ask "${need}" and the article skips it. Answer it, or name the page of ours that does`);
  }
  return out;
}

const counted = (one: Search) => (one.kind === "search-console" || one.kind === "volume") && Number(one.count) > 0;

function lastNeeded(rows: { site: string; read?: string }[], least: number, today: string): string | undefined {
  const newest = new Map<string, string>();
  for (const { site, read } of rows) if (site) newest.set(site, [newest.get(site) ?? "", isDay(read) && read! <= today ? read! : ""].sort()[1]);
  return [...newest.values()].sort().reverse()[least - 1];
}

export function ageProblems(research: Research, today: string): string[] {
  const placed = (rows: { url: string; read?: string }[] = []) => rows.map(({ url, read }) => ({ site: host(url), read }));
  const needed: [string, string, string | undefined][] = [
    ["the results page", "--results", isDay(research.on) ? research.on : undefined],
    ["a search result", "--results", lastNeeded(placed(research.listings), LISTINGS_MIN, today)],
    ["a ranking page", "--page", lastNeeded(placed(research.ranking).filter(({ site }) => site !== host(research.site ?? "")), RANKING_MIN, today)],
    ["a count", "--volume", lastNeeded((research.searches ?? []).filter(counted).map(({ read }) => ({ site: "count", read })), 1, today)],
  ];
  return needed.filter(([, , read]) => read !== undefined).flatMap(([what, flag, read]) => {
    const again = `Read it again with search-page.ts article.md --record search-page.json --lang <language> ${flag}`, age = (Date.parse(today) - Date.parse(read!)) / 86400000;
    if (!read) return [`${what} has no day it was read, or one that has not come. A record of an older release has none. ${again}`];
    return age >= 0 && age <= FRESH_DAYS ? [] : [`the research is dated ${read}, the day ${what} was read, and it must be from the last ${FRESH_DAYS} days. ${again}`];
  });
}

export function researchProblems(research: Research, path: string, text: string, pages?: Set<string>): string[] {
  const out: string[] = [], searches = research.searches ?? [], own = research.own ?? {}, headings = headingsOf(text);
  if (resolve(String(research.path ?? "")) !== resolve(path)) out.push(`it is about ${research.path}, not ${path}. Both are read from the folder you run in`);
  if (!isDay(research.on)) out.push("on must be the day the results page was read, YYYY-MM-DD");
  if (!/^[a-z]{2}$/.test(research.country ?? "") || !words(research.query ?? "").length) out.push("it needs the country and the search the ranking pages were found with");
  for (const one of searches) if (!one.text?.trim() || !KINDS.includes(one.kind)) out.push(`search "${one.text}" does not say where it was seen: ${KINDS.join(", ")}`);
  if (!searches.some(counted)) out.push("no search has a count. Record impressions from Search Console or a monthly volume");
  const about = words(research.query ?? "");
  const ranking = (research.ranking ?? []).filter((one) => {
    const site = host(one.url), onTopic = shared(about, words([one.title, ...(one.headings ?? [])].join(" "))) > 0;
    if (!site || !one.title?.trim() || !one.headings?.length) out.push(`ranking page ${one.url} needs its address, title and headings`);
    else if (!onTopic) out.push(`ranking page ${one.url} is not about "${research.query}"`);
    else return !research.site || site !== host(research.site);
    return false;
  });
  const sites = new Set(ranking.map((one) => host(one.url))).size;
  if (sites < RANKING_MIN) out.push(`${sites} other sites that rank were read, it needs ${RANKING_MIN}`);
  if ((research.learned ?? "").trim().length < 40) out.push("learned must say how the ranking pages word their headings and what ours take from that");
  const listings = (research.listings ?? []).filter((one) => host(one.url) && one.title?.trim() && one.text?.trim());
  if (new Set(listings.map((one) => host(one.url))).size < LISTINGS_MIN) out.push(`${listings.length} search results are on file with their title and description as Google shows them, it needs ${LISTINGS_MIN} sites`);
  if (!Array.isArray(research.answer)) out.push("answer must list the topics of Google's AI answer, or be empty when Google showed none");
  out.push(...forumProblems(research.forums, host(research.site ?? ""), research.skipped ?? {}, pages));
  const covered = research.covered ?? {}, skipped = research.skipped ?? {}, wanted = expected(research, text);
  for (const item of wanted) {
    if (item in covered ? !text.includes(covered[item]) || covered[item].length < 15 : (skipped[item] ?? "").trim().length < 25) out.push(item in covered ? `covered says the article answers "${item}", but those words are not in it` : `people are shown "${item}" and the article does not say where it answers it. Write it in and quote it in covered, or say in skipped why not`);
  }
  const parts = headingsOf(text.replace(/^### .*$/gm, "")), asks = parts.filter(isQuestion), few = Math.max(QUESTION_PARTS, Math.floor(parts.length / 4));
  if (asks.length > few) out.push(`${asks.length} of ${parts.length} parts have a question for a title, so the page reads like a list of searches. Keep ${few}, name the others with a search that is not a question, and answer those questions at the end`);
  const questions = [...searches.filter((one) => one.kind === "people-also-ask").map((one) => ({ question: one.text, key: one.text, from: "People also ask shows" })), ...(research.forums?.threads ?? []).filter((one) => one.question?.trim()).map((one) => ({ question: one.question!, key: one.asks.trim(), from: "a forum asks" }))];
  for (const { question, key, from } of [...new Map(questions.map((one) => [one.from + one.question, one])).values()].filter((one) => one.key in covered && text.includes(covered[one.key]))) {
    const answers = answerTo(question, text), direct = answers.find((one) => one.includes(covered[key]));
    if (!answers.length) out.push(`${from} "${question}", and no heading in the article asks it. Give it one, in the text or in the questions at the end`);
    else if (!direct || /^(?:\{\{|>|!|[-*] |\d+\. )/.test(direct)) out.push(`the answer to "${question}" has to stand in the first paragraph under its heading, so that it can be shown on its own`);
    else if (direct.split(/\s+/).length > ANSWER_WORDS) out.push(`the answer to "${question}" has ${direct.split(/\s+/).length} words, Google shows about ${ANSWER_WORDS}. Answer first, then tell the rest`);
  }
  for (const heading of Object.keys(own)) if (!headings.includes(heading)) out.push(`own names "${heading}", which is not a heading in the article`);
  const unsearched = headings.filter((heading) => !searchFor(heading, searches, research.query ?? ""));
  for (const heading of unsearched) if ((own[heading] ?? "").trim().length < 25) out.push(`nobody searches for "${heading}". Word it like a recorded search, or say in own why it has to stay`);
  const kept = unsearched.length, most = Math.max(1, Math.floor(headings.length * OWN_SHARE));
  if (kept > most) out.push(`${kept} of ${headings.length} headings match no search, the limit is ${most}`);
  if (headings.length > 2 && !headings.some((heading) => isQuestion(heading) && isQuestion(searchFor(heading, searches, research.query ?? "")?.text ?? ""))) out.push("no heading is a question people ask. Take a what, why or how from the searches");
  return out;
}

export type Change = { path: string; now: string; before: string | null; research: Research | null; had: boolean };

export function headingProblems(one: Change, changed: (before: string, now: string) => boolean, today: string): string[] {
  const edited = one.before === null || changed(one.before, one.now);
  if (!one.research) return edited ? ["its headings were never researched. Run heading-research.ts --collect on it"] : one.had ? ["its heading research was removed"] : [];
  const out = researchProblems(one.research, one.path, one.now);
  if (one.research.on > today) out.push(`the research is dated ${one.research.on}, which has not come yet`);
  else if (edited) out.push(...ageProblems(one.research, today));
  return out;
}
