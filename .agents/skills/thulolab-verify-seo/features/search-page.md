# The results page

## Sub-features

- headings match searches beyond the main phrase, with documented original headings allowed up to 20% rounded down or one, whichever is greater,
- each question, related search and AI answer topic is answered or skipped with a reason,
- a covered question from People also ask has its own heading, with the answer in the first paragraph below, 60 words at most,
- ten forum threads from five searches and three sites, five of them read to the end, each need answered or skipped with a reason,
- three questions taken from the forums. Each one whose need is in `covered` is answered in the first paragraph under a heading that asks it. A need several threads share is only skipped for another page of ours,
- at most three question headings, or a quarter of the H2s if that is more, and at least one that matches a recorded question once the page has three headings,
- a word that two or more sites share in their headings or listings is in the article, covered or skipped with a reason,
- five listing sites, three external ranking sites and a positive count, each read in the last 30 days by the day in its own row, and a note on what changed. A page read again changes only its own row,
- the record is about this article, and both commands refuse one made for another,
- each thread was read in the last 30 days. One read to the end, and one that carries a question, has the date of its first post and 6 to 15 words of the person in `said`. The article never repeats them,
- a need left to another page of ours and shared by several threads names one that is in `--pages`. Both commands check it, and `search-page.ts` prints `not checked` without the option,
- two quotations never touch.

## How to get to it (user POV)

Follow steps 1 and 5 of ARTICLE.md, then name the file in `search.page` of the record.

## Driving it with verify.py

Run `verify.py search-page`. Besides the checks below it collects a record: a local server plays Google's suggestions and three ranking pages, and a page that answers 404 stops the collection and leaves no record.

It runs `search-page.ts --check` on a complete record, on one with no ranking pages and on one made for another article. Then read `search-page.test.mjs` and `search-page-forums.test.mjs` in the log. They plant a record without forums, repeated searches, too few threads or sites, a thread marked as read without its posts or its replies, a question without its date or the person's words, 16 of those words, a thread read 31 days ago, an article that repeats those words, a need copied from its title, a thread on our own site, an unanswered need, a shared need skipped, a forum question without a heading, a missing file, an old date, an old ranking row, listing or count, a row without a day, one page read again on an old record, no listings, an unsearched heading, an unanswered question, a question without a heading, an answer that comes too late, a false `covered` quote and two touching quotations. "the limits on answers" holds the 60 words, the 20% of original headings and the positive count at their edges.

## Gotchas

If five different searches return no threads, record what happened in `forums.none` (40 trimmed characters minimum). Check "a subject nobody talks about". The tests make no network calls. Google's suggestions, Search Console and the ranking pages are only read when `search-page.ts` collects for a real article. Paths are read from the folder a command runs in, so a record made from elsewhere with a relative path is refused. Eight words in a row shared with a forum record print `look:` and pass. The script cannot tell a real thread, volume or question from a made-up one.
