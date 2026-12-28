# One article, start to finish

For a new article and for rewriting an old one. Take the steps in order and finish each before the next: a page written first and researched later has to be written twice. When the site has commands of its own for a step, use those. Look in its `verify` skill and its review guide first.

Work on one article. Take the next when this one is done.

## 1. Read the results page

Open the search in a browser, in the country and language of the reader: `https://www.google.com/search?q=...&hl=<language>&gl=<country>&pws=0`. Save what it shows as `results.json`:

```json
{ "listings": [{ "title": "", "url": "", "text": "the lines under the link" }], "questions": ["People also ask"], "related": ["People also search for"], "answer": ["each topic of the AI answer, in a few words"] }
```

Copy each address from the link itself: the line Google shows above a title is shortened and leads nowhere. Open the questions under People also ask, one after the other, because more appear, and note which pages Google names under its answers.

Leave out ads, social posts and the site's own page. `answer` is `[]` when there was none. When Google asks whether you are a robot, stop there: never solve or go around it. Use a copy you read today, or another search engine set to the same country, and say which in `learned`. Never fill the file from memory.

Then collect Google's suggestions, the queries the page is already shown for, and the headings of at least three pages that rank:

```bash
node <skill>/scripts/search-page.ts article.md --record search-page.json --lang en --country us --query "main search" --results results.json --page https://ranking/page --seed "one search for each part" --volume "searched words=6600" --url https://own.site/page/ --property sc-domain:own.site --site https://own.site
```

A volume comes from a keyword tool you opened today.

Then read [what people say to each other](FORUMS.md) about it, in Google's Forums filter (`&udm=18`), and add that with `--forums forums.json`. Do it before choosing the parts.

**Done when** you can say what the pages at the top all answer, what each leaves the reader to guess, and what people ask each other because of it.

## 2. Choose the parts

Each question, topic and need from step 1 that helps this reader becomes a part, or a passage in one. So does what no ranking page offers and people clearly need: the words to say, the thing to do tonight.

Word each heading like the search it answers, as long as it is true of the part:

| Nobody types | People type |
|---|---|
| It was a hard year | Bible verses for hard times, after a hard year |
| Somebody is missing | Bible verses for grief at New Year |
| For the two of us | A New Year Bible verse for couples |

One item under it means the singular: "A verse about waiting", not "Verses". At least one heading is a question people ask. The reader's own moment goes into the first line below the heading, not into the heading.

### Get quoted under People also ask

Nobody can mark a page for that box, and FAQ markup has not been shown since May 2026. Google writes or picks an answer and names pages that already rank for the search. Observed December 2026: under "Which verse to read at the turn of the year?" it named three pages from the first results page. So rank first, and make the answer easy to lift:

1. Each question that fits this reader gets a heading that asks it in their words. At most three parts, or a quarter of them, have a question for a title. The other parts take a search that is not a question, and their questions are answered again, in short, at the end. With six question titles every judge called the page assembled for a search engine.
2. The first paragraph below answers it, in 60 words at most, and makes sense to someone who sees nothing else. Name the thing: "Read Psalm 90, because", not "There are several". The moment and the story come after it.
3. The same answer stands for near copies of the question. Never build a page, or a second answer, for a variation: Google counts that as spam.
4. Skip with a reason what belongs to another page.

Check that nothing shuts you out: no `nosnippet`, `max-snippet:-1`, and in Search Console under Settings, Search generative AI, the site is included. Four weeks after the page is live, open the question again and note who is named.

### Back it with what happened

Before the draft, find one true story of a named person in the reader's place, and one study or set of figures, and open both. [SOURCES.md](SOURCES.md) says where to look, how to tell them and how to link to them. Without them the page is advice anyone could have written. A list of verses or a quiz may need neither, and the record says why.

**Done when** the list of headings alone shows a stranger where their own answer is, and each story and study has a source you read.

## 3. Open with the context

The page starts with a preface in prose, before any heading: what this is, why people do it, who it is for, and what happened to people who did it. It never introduces the studio or its app. The first screen tells the reader something they did not know and gives an exit. Give real context, the thing that surprised you when you read the source. Then a link for the one who is in a hurry: "If you just need one, here are six that work."

The first part tells the background: where it comes from, when it began, who said or did it, how it came to today, and why that matters to the reader now. Four paragraphs is normal. The second is the short answer: a few picks, each with a reason in half a sentence and a link to its part. A page that starts on a heading, opens with a definition and nothing more, or goes straight into a list with a short note under each item, is too thin.

## 4. Say each part

Put the notes away and say it to the friend who needs it ([STYLE.md](STYLE.md)). Each part:

1. **Their moment**, in one or two sentences. Under a heading that asks a question, the answer comes before it. "You brush your teeth, and there it all is again."
2. **The source**, exact, copied from the text file and not from memory.
3. **What was going on**, in your own words, with what the lines around it change.
4. **What it means for them**, and no more than the source says. A promise made about a land is not a promise about their job.
5. **One thing to do or say**, small enough for their worst day. Write out the message or the question.

Vary the order and the length. When every part has the same shape, the reader starts skipping.

Two quotations never stand straight after each other. Say between them who the next one is for or what it adds, join parts of one passage, or make a list to pick from.

The story and the study go where they change what the reader does, after the answer and the first step, not one of each in every part.

Topics from the results page go in as your own sentences. Never take their wording, and open the source for each fact they gave you.

## 5. Close the gaps

Run step 1's command again with only `article.md`, `--record` and `--lang`. It prints each heading with its search, then what Google shows and the article never mentions. Write in what helps, and point to it with `--covered "item=exact words"`. Say why for the rest with `--skipped "item=why"`. Skip what belongs to another reader, never what you found hard.

**Done when** it prints `search page: complete`.

## 6. Let others judge

The writer is the worst judge. Follow [VERIFY.md](VERIFY.md) with fresh readers, or the site's own review with the same people: one opens the sources and counts whatever the title, the text and the pictures promise, one listens once, one comes with the question. Each gets the page and their question, and nothing about how it was made.

Correct what they found, then have new readers check the corrected page: a correction can be wrong too.

Then compare. Give a fresh judge this page and one the owner approved, unnamed, twice in each order:

> Two pages from one site, for different searches. For each: what did it give you that you could use tonight? Where did you skim? Quote the exact words behind each answer. Then: which one helps its reader more, which one sounds more like a person talking, and which one sounds more as if it was assembled for a search engine?

**Done when** nobody found a wrong fact, and the judges did not find it less useful, less spoken or more assembled than the approved page. Otherwise say the named parts again from the start, and ask someone new. After three rounds without progress the material is missing, not the wording: go back to step 1.

Titles taken from searches keep sounding searched, even with few questions. If the judges name only the titles and the closing questions, and none of the text, tell the owner that this is the price of being found and let them choose.

Disputed points never run out. Correct what is wrong or could hurt, and stop when a new reader finds only matters of taste. Do the reading that goes on record after the owner has approved the text, because every later change needs another.

Then show the owner the rendered page, with what is still unproven. They decide what goes live.
