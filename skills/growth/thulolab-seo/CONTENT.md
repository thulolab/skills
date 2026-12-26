# Writing pages

The gate enforces the numbers ([RULES.md](RULES.md)). This page covers what a script cannot judge.

## Before writing

Write five lines in the draft or the issue: the search or prompt it answers, who is asking and what is happening to them, the source that shows demand, what this page gives that the site's nearest page does not, and what it gives that the pages ranking today do not. Without the last two there is no page. Merge a weak page into a stronger one and redirect it before writing another beside it.

## The title comes from the search

Pick no title by judgement. Observed: of 47 titles rewritten that way, about half changed again once the results were read.

1. Leave the title alone when the page already ranks in the first 20 for its main search.
2. Read the live results for the search in the reader's country and language, the search suggestions, and the page's own Search Console queries.
3. Follow the words the ranking pages share, and add one true thing they do not say.
4. Keep the evidence: the search, the country, three or more ranking titles from different sites, and the reason for the choice.

A search page that asks whether you are a robot is a stop. Use a search service or the site's own data, never a way around it.

## Shape

- The title and h1 hold the question in the reader's words. The first paragraph (30 words or more) answers it completely, because that is what gets quoted.
- Then what the reader cannot get from the headline: context a specialist would add, concrete steps, real figures with their source, what the advice does not cover, where it runs out.
- Every section earns its place: cut it when the reader would lose nothing, and never add words to reach a floor.
- A guide holds 1,000 or more words of its own prose, a reference page 700 or more. Quoted source text does not count. One site runs higher floors (1,300 and 900).
- Two or more sections with headings written for this page, then a Questions section of 3 or more questions, each answered in plain paragraphs that show on the page.
- Four or more links to other pages of the site, placed where they help, with link text that names the target.
- Facts carry their source. Quoted passages come only through the site's pinned source text.

Draft with the `copywriting` skill, edit with `copy-editing`, and finish with `clean-user-facing-text`, for each one that is installed.

## Depth

Correct and complete is not yet deep. Observed: of 238 articles that passed every check, 90 were shallow. A deep page does four things for its subject:

1. Says what surrounds the fact: who, when, what had just happened, why it was said or made.
2. Names the moment the reader is in, in words they would use themselves.
3. Says why the fact helps in that moment, without promising more than the source does.
4. Gives one small thing to do today.

Score a draft from 1 to 5. A bare list is 1, a correct reference note is 3, a page that meets one real moment is 4, a page people return to is 5. Publish at 4 or higher.

## Never invent a person

No made-up person, story, testimony, quote or number, also not as an example and also not without a name. Observed: one model text held an invented person, and hundreds of pages copied it. Speak to the reader about the same moment.

- Before: "Imagine a woman named Aiko who has not spoken to her brother for six years. One December he leaves a message."
- After: "A quarrel in a family can sit for years, each side waiting for the other to admit something. Think of one person who may be waiting for you to speak first."

Check the model text before any writer sees it: whatever is wrong in it comes back in every page. A pattern finds a name with a job or a story opener. It does not find a story without a name, so someone reads the pages in full.

## Buyer-question pages

For each lost prompt close to buying (alternatives, versus, best for a persona, price):

- One page, the prompt's question in the title, the honest answer in the first paragraph, including when another app fits better.
- Read each rival fact from its live listing or site on a dated day, and print that date on the page. Prices and free limits first: they change most.
- Follow the site's policy on naming rivals. Where the homepage names none, comparison pages do, and the homepage describes the product alone.
- When people search with a word the product avoids, use it only as their search term, marked up as a quote, and answer in the product's own words.

## Languages

- A translation is a page for that language's searches: its own keywords, title, description and slug.
- Alternates point both ways, and a twin whose release date is later stays out of the hreflang set until that day.
- A native reader, or a second model read when the owner's policy allows it, checks each page. Flagged lines stay out.

## Batches

Bulk pages fail by looking alike. Observed: 126 thin, overlapping, same-day pages passed every check of the time. Before more than 5 pages:

1. Write two, run the gate, and have the owner read them.
2. Write the rest against those two. Give each writer a fresh context window, its own page list and the list of passages already used.
3. Read across the batch for repeated openings, headings and examples before running the gate.
4. Queue them ([PUBLISHING.md](PUBLISHING.md#scheduling)); a batch never shares one day.

## Review, two rounds

Give the draft to a fresh-context agent that did not write it, with the reader's question and no author notes. It lists what is wrong, unsupported, harmful, invented or generic, and scores the depth. Fix, then one more round. Verify each finding against the source before acting on it.

The reader keeps a record for each page:

- the exact words that answer the search, near the top, and the exact words that meet the reader's moment
- the title evidence
- 5 to 20 claims, each with the exact words, the source that was opened, and what it says. A claim the reader cannot confirm is reworded or taken out
- a hash of the text, so a later change needs a new reading

Only the reader writes the record. Never fill in evidence for a reading that did not happen, and never lower a floor to pass. A site that publishes in batches checks these records in its commit hook, its build and its deploy, and one signed line never vouches for more than one page.

Done when the five lines above are true of the finished page, the staged rung passes, and every number and rival fact has a source and date.
