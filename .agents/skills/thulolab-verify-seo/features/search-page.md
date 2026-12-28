# The results page

## Sub-features

- each heading matches a recorded search, beyond the page's main phrase,
- each question, related search and AI answer topic is answered or skipped with a reason,
- a question from People also ask has its own heading, with the answer in the first paragraph below, 60 words at most,
- ten forum threads from five searches and three sites, three of them read to the end, each need answered or skipped with a reason,
- three questions taken from the forums, each answered in the first paragraph under a heading that asks it, and a need several threads share is only skipped for another page of ours,
- the research is at most 30 days old, with five listings and three ranking pages,
- two quotations never touch.

## How to get to it (user POV)

Follow steps 1 and 5 of ARTICLE.md, then name the file in `search.page` of the record.

## Driving it with verify.py

Run the helper and read `search-page.test.mjs` in the log. It plants a record without forums, repeated searches, too few threads or sites, a thread marked as read without its posts or its replies, a need copied from its title, a thread on our own site, an unanswered need, a shared need skipped, a forum question without a heading, a missing file, an old date, no listings, an unsearched heading, an unanswered question, a question without a heading, an answer that comes too late, a false `covered` quote and two touching quotations.

## Gotchas

The tests make no network calls. Google's suggestions, Search Console and the ranking pages are only read when `search-page.ts` collects for a real article. The script cannot tell a real thread, volume or question from a made-up one.
