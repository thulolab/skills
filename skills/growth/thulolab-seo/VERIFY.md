# Verify an article

Verified means the last command here prints it, for the exact text. A gap found on the way stops the word, not the work: name it, and leave the page unpublished.

1. **Doctor.** At hand: the text quotations come from, the site's page list, search for the reader's country, room for two agents with a fresh context window. Known or named as unknown: the live page at this address and its rank.
2. **Draft rules.**
   ```bash
   node <skill>/scripts/check-article.mjs article.md --source source.tsv --pages pages.tsv
   ```
   It cannot tell whether a reference beside a correct quotation is right. Look.
3. **Claims.** Try to prove each checkable statement wrong: open the source, read what stands around it, look for the dropped condition and for a source that disagrees. A search summary and your memory are not sources.
4. **Fact reader.** Plant two mistakes in a copy, one wrong context and one overstatement. Give the copy, the sources and the site's rules to a fresh agent, without a word about mistakes:
   > Find every statement that is wrong, unsupported or stronger than its source, every person or story that is made up, and every promise a quotation does not make. Open the source for each. Give the exact words, what is wrong, and what you opened.

   The reader saves `readings/facts-1.json`: `{ "by": "", "text": "check-article.mjs --hash of the copy", "wrong": [{ "quote": "", "why": "", "opened": "" }] }`. Check each finding before you act, and fix the real text.
5. **Visitor.** Give them the page as a phone shows it, in pictures, and not the source text: readers of plain text kept asking for more and never saw a wall of it. Tell a fresh agent who the reader is, where they are and what they typed. Give each visitor another of the situations in line 2: nine readers with the same worry missed what the tenth asked for. Say nothing about the writer, earlier marks or the mark you need.
   > Read this in full as that person. Did it help at once? Could you see where to go next at every point, or was it a wall of text? What stayed with you, in exact words? Copy every place you wanted to skip or leave, anything that hurt, scolded or gave you work, anything that sounds like a machine, and what you needed and did not find. Mark it out of 10: 5 is an ordinary page from a search, 7 is good, 8.5 is one of the best you have read on this, 10 is one you would keep for years. Be honest in both directions. Name the two or three changes that would raise it most.

   The visitor saves `readings/visitor-1.json`: `{ "by": "", "text": "--hash of the article", "mark": 0, "stayed": [], "leave": [], "hurt": [], "machine": [], "missing": [], "changes": [] }`. Fix causes, then take a new visitor. Two different visitors read the final text, and every mark on it counts. Three rounds without a rise mean the plan is wrong: go back to who the reader is. When every visitor misses the same thing and it is not yours to give, ask the owner.
6. **Page.** Open what the build made, then look at the pictures.
   ```bash
   node <skill>/scripts/view-page.mjs dist/ /path/of/the/page/
   ```
7. **Record** your own part, then prove. Readers write their own files; never write or change one for them.
   ```json
   {
     "writer": "", "answer": "exact words near the top", "moment": "exact words that meet the reader",
     "search": { "query": "", "country": "", "ranking": [{ "title": "", "site": "" }], "why": "" },
     "claims": [{ "quote": "", "opened": "", "says": "", "against": "what would prove it wrong, and what you found", "verdict": "confirmed" }],
     "planted": [{ "real": "words in the article", "false": "words in the copy" }],
     "answered": [{ "quote": "a finding you kept", "why": "what shows it is right" }]
   }
   ```
   ```bash
   node <skill>/scripts/check-article.mjs article.md --record record.json --readings readings/ --source source.tsv --pages pages.tsv
   ```

Delete the copy with the planted mistakes. Report the output, the mark as it is, and the gaps. Any change to the words starts again at 2.

A site with pages people use (a game, a form, a checkout) also needs a `verify` skill of its own: `/pstack:create-verification-skill`.
