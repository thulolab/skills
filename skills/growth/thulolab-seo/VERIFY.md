# Verify an article

Verified means the last command here prints it, for the exact text. Name every gap, and leave the page unpublished until it does. Then the owner decides; no agent approves publication.

Everyone below is a fresh agent that did not write the page. Each saves its own file in `readings/`; never write or change one for them. `text` is the output of `check-article.mjs --hash` on what they read.

1. **Doctor.** At hand: the text quotations come from, the list of the site's pages, its articles, search for the reader's country, room for a fresh agent. If something is missing, say so first.
2. **Draft rules.**
   ```bash
   node <skill>/scripts/check-article.mjs article.md --source source.tsv --pages pages.tsv --archive content/blog
   ```
   Check by eye that each reference belongs to its quotation.
3. **Claims.** Try to prove each statement wrong at its source. A search summary and your memory are not sources.
4. **Editor, before the draft.** Give only the brief and the title. They list what this reader must have answered: `questions-1.json` `{ "by", "questions": [{ "question", "critical" }] }`.
5. **Editor, with the draft.** The same agent follows [the audit](assets/editor-audit.md) and saves `editor-1.json`: `{ "by", "text", "questions": [{ "question", "critical", "score", "where": "exact words" }], "ratings": { "promise", "coverage", "evidence", "explanation", "payoff", "limits", "contribution", "economy" }, "contribution": { "quote", "why" }, "blockers": [], "fixes": [] }`. The script does the sums.
6. **Fact reader.** Plant two mistakes in a copy, one wrong context and one overstatement, and say nothing of them.
   > Find every statement that is wrong, unsupported or stronger than its source, and every person, test or experience that is made up. Open the source for each. Give the exact words, what is wrong, and what you opened.

   `facts-1.json`: `{ "by", "text": "hash of the copy", "wrong": [{ "quote", "why", "opened" }] }`.
7. **Page.** `node <skill>/scripts/view-page.mjs dist/ /path/`, then look at the pictures.
8. **Visitors.** Two or more, each with another of the reader's situations, given the pictures and not the source. Say nothing about marks, writers or what you hope for.
   > Look at this page as that person, from the top. After the first screen, what do you have? Where did you want to stop, and where did it feel like a wall of text? What hurt, or sounded like a machine? What did you need and not find? Which one line will you remember next month? Who would you send this to, and why? Mark it out of 10: 5 is an ordinary page from a search, 8.5 is one of the best you have read on this. Name the two changes that would raise it most.

   `visitor-1.json`: `{ "by", "text", "mark", "remember": "exact words", "send", "stop": [], "hurt": [], "missing": [], "changes": [] }`. Every mark on the final text counts.
9. **Record** your own part, then prove.
   ```json
   { "writer": "", "answer": "exact words near the top", "moment": "exact words that meet the reader",
     "search": { "query": "", "country": "", "ranking": [{ "title": "", "site": "" }], "why": "" },
     "claims": [{ "quote": "", "opened": "", "says": "", "against": "what would prove it wrong, and what you found", "verdict": "confirmed" }],
     "planted": [{ "real": "words in the article", "false": "words in the copy" }],
     "answered": [{ "quote": "a finding you kept", "why": "" }] }
   ```
   ```bash
   node <skill>/scripts/check-article.mjs article.md --record record.json --readings readings/ --source source.tsv --pages pages.tsv --archive content/blog
   ```

Changed words start again at 2. Three rounds without a rise mean the idea is wrong and not the sentences. Delete the copy with the planted mistakes, keep the readings, report the output and the marks as they are.

A site people use, such as a game or a shop, also needs its own `verify` skill: `/pstack:create-verification-skill`.
