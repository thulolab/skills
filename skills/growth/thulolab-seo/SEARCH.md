# Google Search decisions

Open the linked guidance again when controls or rankings change.

## Missing or wrong in Search and AI answers

1. Check crawling, indexing, the chosen canonical and the rendered mobile text in URL Inspection.
2. Check snippet rules: a passage they exclude cannot be cited. Google-Extended governs separate uses. Settings change only with the owner's yes. [Controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls).
3. Keep the evidence and its limits in visible text, side by side. No special AI files or markup are needed. [AI optimization](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
4. Compare the answer with the cited page, dated. Log wrong facts apart from missing citations. [Attribution](https://developers.google.com/search/docs/fundamentals/gen-ai-attribution-factuality).

## A ranking change

1. Note the dates: [updates](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history), our releases, tracking changes. Overlap is not a cause.
2. Split by query, page, country, device and search type, against demand in [FORECAST.md](FORECAST.md). A new query mix moves an average while every page holds.
3. After a [core update](https://developers.google.com/search/docs/ranking/core-updates), wait a full week, then compare a week after with a week before. Do not rewrite a site for a small shift. After a [spam update](https://developers.google.com/search/docs/ranking/spam-updates), look for a real violation.
4. When many pages fall together, or clicks fall by a quarter, run [INDEX-LOSS.md](INDEX-LOSS.md) before any advice to wait or rewrite. Then count the index by page type: pages, clicks and views each. A type that fills the index and earns nothing is the first to question ([Taking pages out of search](PUBLISHING.md#taking-pages-out-of-search)).
5. A site move is ruled out by building the site before and after it and comparing every page, not by the dates.
6. A tool's own score is not a ranking prediction. Feedback to Google is drafted for the owner, never sent.
