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
7. **Page.** `node <skill>/scripts/view-page.mjs dist/ /path/ --article`, then look at the pictures. It taps every entry of the [contents list](CONTENT.md#let-a-reader-choose-one-section). Try the keyboard, a direct link to a part, and any copy or download button yourself.
8. **Visitors.** Two or more, each with another of the reader's situations and a task, given the rendered page or pictures and not the source. For a branching article give one visitor a specific situation and another the task of finding a reusable passage. Do not give them the section names. For a screenshot-only run, show the opening first and record their choice before showing its destination. Label simulated navigation.
   > Try your task using only this page, and note what you did and the result. Then look at it as that person, from the top. After the first screen, what do you have? Where did you want to stop, and where did it feel like a wall of text? What hurt, or sounded like a machine? What did you need and not find? Which one line will you remember next month? Who would you send this to, and why? Mark it out of 10: 5 is ordinary and 10 leaves nothing you would improve. Name the two changes that would raise it most.

   `visitor-1.json`: `{ "by", "text", "mark", "task": { "scenario", "quote": "exact words", "outcome", "passed" }, "remember": "exact words", "send", "stop": [], "hurt": [], "missing": [], "changes": [] }`. Every mark on the final text counts.
9. **Listener.** Someone new, in a clean session, gets the text as it would be spoken, without links or markup.
   > Read this once, from the top, as if it were read aloud to you in bed at 1 am. You are tired and you cannot rewind. For each part with a heading, say in one plain sentence what you took from it. Then list, word for word, every sentence you needed to hear twice, or that sounded like a teacher explaining a text. Leave the list empty if there is none.

   `listener-1.json`: `{ "by", "text", "twice": [], "retold": [{ "part", "said" }] }`. More than two in `twice`: rewrite those, and someone new listens.
10. **The person it is for.** Someone new, in a clean session, gets the same spoken text.
   > It has parts, each with a heading. For each part, become the person its heading describes: that is your life tonight. Copy word for word from that part: "mine", one sentence that shows the page knows what your days or feelings are like, and "helps", one or two sentences that tell you why this matters for you, so that something looks different to you now. A sentence about somebody in the story does not count. Telling you what happened or what to do does not count, and neither does a kind word that would fit any page. Leave it empty if there is none. Then say in your own words what is different for you "now", or "nothing". Do not be polite, and do not fill a gap yourself.

   `person-1.json`: `{ "by", "text", "parts": [{ "part", "mine", "helps", "now" }] }`. A page without parts has one, "the page". The script finds the words in that part and refuses the page when they are missing. A part under 40 words, one that only gives an emergency number, and quiz answers (three or more lines that start with a bold number) need no answer.
11. **Record** your own part, then prove. `trends` comes from [the keyword plan](FORECAST.md#save-the-proof), `experiment` from [the organic experiment](GUERRILLA.md#save-the-decision).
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
