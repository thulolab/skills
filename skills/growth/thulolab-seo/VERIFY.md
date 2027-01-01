# Verify an article

A page is ready for the owner when the last command here prints `record complete` for the exact text. That says JUDGED by its readers and never verified ([ASSURANCE.md](ASSURANCE.md)): a script sees what they wrote, not who they are. Report each `not checked` line it prints, and leave the page unpublished until the record is complete. Then the owner decides; no agent approves publication.

**The bar:** visitors average **9.25** and none is below 8, every visitor finishes their task, the editor gives 90 of 100 with no dimension below 3. **Aim for 10.** The script holds the bar and refuses a lower one. An editor or a visitor who knows what passes does not count.

So run them in clean sessions and not as subagents, which are handed the owner's latest messages. From an empty folder that holds only what they may see:
```bash
claude -p --tools Read --allowedTools Read --setting-sources "" --strict-mcp-config --no-session-persistence < prompt.txt > reading.json
```

Everyone below is a fresh agent that did not write the page, under a name of its own. Each writes its own reading, saved unchanged in `readings/`. `text` is the output of `check-article.mjs --hash` on what they read.

1. **Doctor.** At hand: the text quotations come from, the list of the site's pages, its articles, search for the reader's country, room for a fresh agent. If something is missing, say so first.
2. **Draft rules.**
   ```bash
   node <skill>/scripts/check-article.mjs article.md --source source.tsv --pages pages.tsv --archive content/blog
   ```
   For a new version of a live page add `--replaces content/blog/page.md`. Check by eye that each reference belongs to its quotation.
3. **Claims.** Try to prove each statement wrong at its source. A search summary and your memory are not sources. The script flags likely claims in English only; find the others yourself.
4. **Questions, before the draft.** Give only the brief and the title. They list what this reader must have answered, three or more of them critical. Whoever writes them judges nothing else: `questions-1.json` `{ "by", "questions": [{ "question", "critical" }] }`. The list stays for every revision.
5. **Editor, with the draft.** They get the draft, the questions, [the audit](assets/editor-audit.md) and [STYLE.md](STYLE.md), not this page. Each revision gets a new editor.
6. **Fact reader.** Plant two mistakes in a copy, one wrong context (`"kind": "context"`) and one overstatement (`"kind": "overstatement"`), and say nothing of them. A typo tests nobody.
   > Find every statement that is wrong, unsupported or stronger than its source, and every person, test or experience that is made up. Open the source for each. Give the exact words, what is wrong, and what you opened.

   `facts-1.json`: `{ "by", "text": "hash of the copy", "wrong": [{ "quote", "why", "opened" }] }`.
7. **Page.** `node <skill>/scripts/view-page.mjs dist/ /path/ --article --record look.json`, then look at the pictures. It taps every entry of the [contents list](CONTENT.md#let-a-reader-choose-one-section). Before you hand over, `view-page.mjs dist/ --check look.json` says whether the page and the pictures are still the ones you looked at. Try the keyboard, a direct link to a part, and any copy or download button yourself.
8. **Visitors.** Two or more, each with another of the reader's situations and a task, given the rendered page or pictures and not the source. For a branching article give one visitor a specific situation and another the task of finding a reusable passage. Do not give them the section names. For a screenshot-only run, show the opening first and record their choice before showing its destination. Label simulated navigation.
   > Try your task using only this page, and note what you did and the result. Then look at it as that person, from the top. After the first screen, what do you have? Where did you want to stop, and where did it feel like a wall of text? What hurt, or sounded like a machine? What did you need and not find? Which one line will you remember next month? Who would you send this to, and why? Mark it out of 10: 5 is ordinary and 10 leaves nothing you would improve. Name the two changes that would raise it most.

   `visitor-1.json`: `{ "by", "text", "mark", "task": { "scenario", "quote": "exact words", "outcome", "passed" }, "remember": "exact words", "send", "stop": [], "hurt": [], "missing": [], "changes": [] }`. Every mark on the final text counts.
9. **Listener.** Someone new, in a clean session, gets the text as it would be spoken, without links or markup.
   > You are [the moment this page is for]. A friend tells you this once, and you cannot go back. For each part with a heading, say in one plain sentence what you took from it. Then list, word for word, each sentence where you lost the thread. Only those where you really did: an empty list is a normal answer.

   `listener-1.json`: `{ "by", "text", "twice": [], "retold": [{ "part", "said" }] }`. More than two in `twice`: say those parts again, and someone new listens.
10. **The person it is for.** Every type of page has to leave its reader with something. Print the question with the page in it, and give that and nothing else to someone new in a clean session.
   ```bash
   node <skill>/scripts/check-article.mjs article.md --ask
   ```
   Save their answer unchanged as `person-1.json`, with `text` added: `{ "by", "text", "came", "answer", "open": [{ "quote", "decide" }], "parts": [{ "part", "use", "mine", "helps", "now" }] }`. The script finds their quotes on the page, those in `open` too, and refuses it when the page does not answer what they came for, leaves them two decisions they cannot make, or has a part with nothing to use. Use the sections printed by `--ask`. Give `mine` and `helps` for each `[life]` section and `use` for the others.
11. **Record** your own part, then check the record. `page` is the file from [the results page](ARTICLE.md#1-read-the-results-page), `trends` comes from [the keyword plan](FORECAST.md#save-the-evidence), `experiment` from [the organic experiment](GUERRILLA.md#save-the-decision), `evidence` and `outside` from [the sources](SOURCES.md#record-them). Add the complete evidence entries from that reference, including `named`, `standing` and `told`. Reserve `links` for [internal destinations](../thulolab-article/LINKS.md). A page that links outside also needs `--outside-links --page dist/path/index.html`.
   ```json
   { "writer": "", "answer": "exact words near the top", "moment": "exact words that meet the reader",
     "opening": { "what": "what this is", "why": "why people do it", "who": "who it is for", "trust": "what happened to people who did it, or what was measured" },
     "background": { "began": "where and when it began", "changed": "how it came to today" },
     "search": { "query": "", "country": "", "language": "", "ranking": [{ "title": "", "site": "full page URL" }], "why": "", "page": "search-page.json", "trends": {}, "experiment": {} },
     "claims": [{ "quote": "", "opened": "", "says": "", "against": "what would prove it wrong, and what you found", "verdict": "confirmed" }],
     "evidence": [], "outside": [],
     "planted": [{ "kind": "context", "real": "words in the article", "false": "words in the copy" }, { "kind": "overstatement", "real": "", "false": "" }],
     "answered": [{ "quote": "a finding you kept", "why": "" }] }
   ```
   ```bash
   node <skill>/scripts/check-article.mjs article.md --record record.json --readings readings/ --source source.tsv --pages pages.tsv --archive content/blog
   ```

For a whole article, `finish.mjs` in [REVIEW.md](../thulolab-article/REVIEW.md#finish) runs this last command for you and certifies the verdict.

Changed words start again at 2. Below the bar, make the changes the visitors named. Let one visitor mark the live page and a ranking page too, so the number has something to stand beside. Three rounds without a rise mean the idea is wrong and not the sentences: narrow the reader, split the page, or bring new material. Delete the copy with the planted mistakes, keep the readings, report the marks as they are.

A site people use, such as a game or a shop, also needs its own `verify` skill: `/pstack:create-verification-skill`.
