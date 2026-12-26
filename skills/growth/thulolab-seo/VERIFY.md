# Verify an article

Verified means the last command here prints it, for the exact text. Name every gap, and leave the page unpublished until it does. Then the owner decides; no agent approves publication.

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
4. **Questions, before the draft.** Give only the brief and the title. They list what this reader must have answered, three or more of them critical: `questions-1.json` `{ "by", "questions": [{ "question", "critical" }] }`. The list stays for every revision.
5. **Editor, with the draft.** They get the draft, the questions, [the audit](assets/editor-audit.md) and [STYLE.md](STYLE.md), not this page. Each revision gets a new editor.
6. **Fact reader.** Plant two mistakes in a copy, one wrong context and one overstatement, and say nothing of them.
   > Find every statement that is wrong, unsupported or stronger than its source, and every person, test or experience that is made up. Open the source for each. Give the exact words, what is wrong, and what you opened.

   `facts-1.json`: `{ "by", "text": "hash of the copy", "wrong": [{ "quote", "why", "opened" }] }`.
7. **Page.** `node <skill>/scripts/view-page.mjs dist/ /path/ --article`. Follow the [contents contract](CONTENT.md#let-a-reader-choose-one-section). Check the reported number of destinations at each width against the outline. Read the top, section and choice images. For a [collection](CONTENT.md#explain-why-a-reader-would-choose-this-one), match the choice count to the options, visit the last one and explain how its advice differs from the nearest alternative. The browser checks distinct visible blocks and links. It cannot tell whether those blocks explain the source. Try keyboard navigation, a direct fragment, the return link and any copy or download action separately. A scripted jump cannot prove those. Record missing proof.
8. **Visitors.** Two or more, each with another of the reader's situations and a task, given the rendered page or pictures and not the source. For a branching article give one visitor a specific situation and another the task of finding a reusable passage. Do not give them the section names. For a screenshot-only run, show the opening first and record their choice before showing its destination. Label simulated navigation.
   > Try your task using only this page, and note what you did and the result. Then look at it as that person, from the top. After the first screen, what do you have? Where did you want to stop, and where did it feel like a wall of text? What hurt, or sounded like a machine? What did you need and not find? Which one line will you remember next month? Who would you send this to, and why? Mark it out of 10: 5 is ordinary and 10 leaves nothing you would improve. Name the two changes that would raise it most.

   `visitor-1.json`: `{ "by", "text", "mark", "task": { "scenario", "quote": "exact words", "outcome", "passed" }, "remember": "exact words", "send", "stop": [], "hurt": [], "missing": [], "changes": [] }`. Every mark on the final text counts.
9. **Record** your own part, then prove. `trends` comes from [the keyword plan](FORECAST.md#save-the-proof), `experiment` from [the organic experiment](GUERRILLA.md#save-the-decision).
   ```json
   { "writer": "", "answer": "exact words near the top", "moment": "exact words that meet the reader",
     "search": { "query": "", "country": "", "language": "", "ranking": [{ "title": "", "site": "full page URL" }], "why": "", "trends": {}, "experiment": {} },
     "claims": [{ "quote": "", "opened": "", "says": "", "against": "what would prove it wrong, and what you found", "verdict": "confirmed" }],
     "planted": [{ "real": "words in the article", "false": "words in the copy" }],
     "answered": [{ "quote": "a finding you kept", "why": "" }] }
   ```
   ```bash
   node <skill>/scripts/check-article.mjs article.md --record record.json --readings readings/ --source source.tsv --pages pages.tsv --archive content/blog
   ```

Changed words start again at 2. Below the bar, make the changes the visitors named. Let one visitor mark the live page and a ranking page too, so the number has something to stand beside. Three rounds without a rise mean the idea is wrong and not the sentences: narrow the reader, split the page, or bring new material. Delete the copy with the planted mistakes, keep the readings, report the marks as they are.

A site people use, such as a game or a shop, also needs its own `verify` skill: `/pstack:create-verification-skill`.
