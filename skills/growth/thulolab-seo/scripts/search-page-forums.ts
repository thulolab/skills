import { daysOld, fold, FRESH_DAYS, host, isDate, isDay, isQuestion, pastDay, sharedRun } from "./search-page-words.ts";

const FORUM_SEARCHES = 5, FORUM_THREADS = 10, FORUM_SITES = 3, FORUM_READ = 5, FORUM_QUESTIONS = 3, NEED_WORDS = 4, REPLY_WORDS = 6, SAID_LEAST = 6, SAID_MOST = 15;
export type Thread = { title: string; url: string; read: "thread" | "listing"; asks: string; question?: string; date?: string; readOn?: string; said?: string; posts?: number; replies?: string };
export type Forums = { searches: string[]; threads?: Thread[]; none?: string };

export const pagesNamed = (why: string): string[] => [...why.matchAll(/(?:^|\s)((?:\/[\w-]+)+\/)/g)].map((match) => match[1]);

export function forumProblems(forums: Forums | undefined, site: string, skipped: Record<string, string>, pages?: Set<string>): string[] {
  if (!forums) return ["nobody read what people say to each other. Follow FORUMS.md and add it with --forums"];
  const out: string[] = [], searches = new Set((forums.searches ?? []).map(fold).filter(Boolean)), threads = forums.threads ?? [];
  if (searches.size < FORUM_SEARCHES) out.push(`forums needs ${FORUM_SEARCHES} different searches, it has ${searches.size}`);
  if (!threads.length) return (forums.none ?? "").trim().length < 40 ? [...out, "forums has no threads. Say in none what was tried and what came back"] : out;
  for (const one of threads) {
    const asks = fold(one.asks ?? ""), heard = one.read === "thread" || !!one.question?.trim();
    if (!host(one.url) || !one.title?.trim() || !["thread", "listing"].includes(one.read)) out.push(`forum thread "${one.title || one.url}" needs its title, its address, and whether the thread or only the listing was read`);
    else if (host(one.url) === site) out.push(`forum thread ${one.url} is on our own site`);
    if (one.read === "thread" && (!Number.isInteger(one.posts) || one.posts! < 2)) out.push(`forum thread "${one.title}" is marked as read. Write in posts how many posts you read, the first one included, or call it a listing`);
    if (one.read === "thread" && fold(one.replies ?? "").split(" ").length < REPLY_WORDS) out.push(`forum thread "${one.title}" is marked as read. Say in replies, in your own words, what the others answered`);
    if (!pastDay(one.readOn)) out.push(`forum thread "${one.title}" needs readOn, the day you opened it, YYYY-MM-DD`);
    if (heard ? !isDate(one.date) : one.date && !isDate(one.date)) out.push(`forum thread "${one.title}" needs date, when its first post was written: YYYY, YYYY-MM or YYYY-MM-DD`);
    else if (one.date && one.readOn && one.date > one.readOn.slice(0, one.date.length)) out.push(`forum thread "${one.title}" was read on ${one.readOn}, before it was written`);
    const count = [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(one.said ?? "")].filter((part) => part.isWordLike).length;
    if ((heard || count) && !(count >= SAID_LEAST && count <= SAID_MOST)) out.push(`forum thread "${one.title}" needs said, ${SAID_LEAST} to ${SAID_MOST} words in a row as the person wrote them. They stay in the record and never go into the article`);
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

export const forumAge = (forums: Forums | undefined, today: string): string[] => (forums?.threads ?? []).filter((one) => isDay(one.readOn) && daysOld(one.readOn!, today) > FRESH_DAYS)
  .map((one) => `forum thread "${one.title}" was read on ${one.readOn}, and it must be from the last ${FRESH_DAYS} days. Open it again or take it out of forums.json, then run search-page.ts with --forums`);

export const forumCopies = (forums: Forums | undefined, text: string): string[] => (forums?.threads ?? []).flatMap((one) => {
  const run = sharedRun(text, one.said ?? "");
  return run ? [`the article repeats "${run}" from the forum thread "${one.title}". Nobody there agreed to be in it, so say it in your own words`] : [];
});
