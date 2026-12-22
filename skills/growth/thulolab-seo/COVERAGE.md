# Keyword coverage

Answers one question: for each phrase people search, does a built, indexable page say it, and where?

## Steps

1. **Collect phrases**, each with source and date: tracked keywords, Search Console queries of the last 28 days, and the phrases assistants searched while answering (`aeo/searches.md`). Done when each source has a count.
2. **Normalise.** Lower-case, fold accents, strip punctuation, collapse spaces, on both phrases and page text. Keep language with each phrase.
3. **Match exactly** against the built pages, not the sources, and only indexable ones. Three results: in the head (title, h1 or description), body only, nowhere. Done when the three add up to the phrase count.
4. **Sort the misses.**

   | Class | Meaning | Do |
   |---|---|---|
   | A | brand, navigational, off-intent or ambiguous phrase | leave out, with the reason |
   | B | nobody answers this question on the site | a new page, after checking that no page already serves the intent |
   | C | the page exists and the wording is missing | work the phrase into a heading, a question or a sentence, once or twice |

5. **Edit** by class. A sentence must read naturally to the visitor; a list of variants is keyword stuffing.
6. **Measure.** Rerun step 3, record before and after, and set a re-check date about 4 weeks out for impressions and position.

Done when every phrase is in the head, in a body, or in class A with a reason.

## Rules

- **Titles** change only when Search Console shows 0 clicks, 50 or more impressions and an average position of 20 or better over 28 days. A title that earns clicks stays.
- One page per intent. Two pages quoting the same material for one search compete: merge them or give each its own subject.
- Research each language on its own. Observed: a page on the exact question can reach page one quickly in a less contested language.
- Demand first. A phrase with no suggestion, volume or impressions behind it gets no page.
- For volumes and results pages use the OpenSEO plugin or the `seo-utils` MCP when connected. Quote a paid lookup's price before running it.
