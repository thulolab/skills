# Search and evidence for one article

Follow [thulolab-article](../thulolab-article/SKILL.md) for the order of work. Use this reference for collection and gap checks. Read the site’s own instructions first.

## 1. Read the results page

Open the search in a browser, in the country and language of the reader: `https://www.google.com/search?q=...&hl=<language>&gl=<country>&pws=0`. Save what it shows as `results.json`:

```json
{ "listings": [{ "title": "", "url": "", "text": "the lines under the link" }], "questions": ["People also ask"], "related": ["People also search for"], "answer": ["each topic of the AI answer, in a few words"] }
```

Copy each address from the link itself: the line Google shows above a title is shortened and leads nowhere. Open the questions under People also ask, one after the other, because more appear, and note which pages Google names under its answers.

Leave out ads, social posts and the site's own page. `answer` is `[]` when there was none. When Google asks whether you are a robot, stop there: never solve or go around it. Use a copy you read today, or another search engine set to the same country, and say which in `learned`. Never fill the file from memory.

Then collect Google's suggestions, the queries the page is already shown for, and the headings of at least three pages that rank:

```bash
node <skill>/scripts/search-page.ts article.md --record search-page.json --lang en --country us --query "main search" --results results.json --page https://ranking/page --seed "one search for each part" --volume "searched words=6600" --url https://own.site/page/ --property sc-domain:own.site --site https://own.site --learned "how they word their headings, and what ours takes from that"
```

A volume comes from a keyword tool you opened today. Every ranking page, search result and count keeps the day it was read in `read`, and reading one page again changes only its own row. `--check` and the article certificate go by the oldest one they need: the results page, three ranking sites, five search results and one count, all from the last 30 days (31 in the certificate, which also takes a day one ahead of yours, because `read` is in UTC). When `--check` says that a row has no day, an older release wrote the file. Run the command above again with its `--page`, `--results` and `--volume`.

Then read [what people say to each other](FORUMS.md) about it, in Google's Forums filter (`&udm=18`), and add that with `--forums forums.json`. Do it before choosing the parts.

**Done when** you can say what the pages at the top all answer, what each leaves the reader to guess, and what people ask each other because of it.

## 2. Choose the parts

Each question, topic and need from step 1 that helps this reader becomes a part, or a passage in one. So does what no ranking page offers and people clearly need: the words to say, the thing to do tonight.

Keep the subject recognizable and the heading natural when read aloud. Use recorded searches to test a choice. The examples illustrate possible revisions. Check demand in the target language.

| Ambiguous in a menu | Clearer destination |
|---|---|
| It was a hard year | Bible verses for hard times, after a hard year |
| Somebody is missing | Bible verses for grief at New Year |
| For the two of us | A New Year Bible verse for couples |

One item under it means the singular: "A verse about waiting", not "Verses". With more than two headings, include a question that matches a recorded question. For an original heading without a search match, explain why it belongs in `own` (25 trimmed characters minimum). The check allows one such heading or 20% rounded down, whichever is greater.

### Get quoted under People also ask

Nobody can mark a page for that box. Google [stopped showing FAQ markup on 7 May 2026](https://developers.google.com/search/updates) (read 1 January 2027). Google writes or picks an answer and names pages that already rank for the search. Observed December 2026: under "Which verse to read at the turn of the year?" it named three pages from the first results page. A page that ranks is named more easily, and lower pages are cited too, so make the answer easy to lift:

1. Each question that fits this reader gets a heading that asks it in their words. The cap on question H2s is three or a quarter of H2s rounded down, whichever is greater. Combine equivalent questions and avoid repeating answers just to fill an FAQ. With six question titles every judge called the page assembled for a search engine.
2. The first paragraph below answers it, in 60 words at most, and makes sense to someone who sees nothing else. Name the thing: "Read Psalm 90, because", not "There are several". The moment and the story come after it.
3. The same answer stands for near copies of the question. Never build a page, or a second answer, for a variation: Google lists pages made for each variation as spam ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies), read 2027-01-01).
4. Skip with a reason what belongs to another page.

Check that nothing shuts you out: no `nosnippet`, `max-snippet:-1`, and the [Search generative AI control](https://developers.google.com/search/docs/fundamentals/gen-ai-controls) in the Search Console settings does not exclude the site (read 1 January 2027). On the [re-ask date](AEO.md#re-ask), open the question again and note who is named.

### Back it with what happened

Before the draft, find one true story of a named person in the reader's place, and one study or set of figures, and open both. [SOURCES.md](SOURCES.md) says where to look, how to tell them and how to link to them. Without them the page is advice anyone could have written. A list of verses or a quiz may need neither, and the record says why.

**Done when** the list of headings alone shows a stranger where their own answer is, and each story and study has a source you read.

## 3. Open with the context

Use [the opening rules](../thulolab-article/FLOW.md#open-without-borrowing-attention) for the preface, background, shortcut and record excerpts.

## 4. Say each part

Use [the article voice](../thulolab-article/VOICE.md) for wording and [source records](SOURCES.md#record-them) for evidence. Answer a question heading directly. Keep exact quotations separate from paraphrase. Between quotations explain what the next one adds or combine connected lines into one properly cited passage. Check each fact suggested by search against the original source.

## 5. Close the gaps

Run step 1's command again with only `article.md`, `--record`, `--lang` and `--pages pages.tsv`, the list of our pages. It prints each heading with its search, then what Google shows and the article never mentions. Write in what helps, and point to it with `--covered "item=exact words"`. Say why for the rest with `--skipped "item=why"`. Skip what belongs to another reader, never what you found hard.

**Done when** it prints `search page: complete`.

## 6. Let others judge

Use [the article review](../thulolab-article/REVIEW.md) for revision history and the combined check. Use [VERIFY.md](VERIFY.md) for the independent roles and record formats. Compare [the voice](../thulolab-article/VOICE.md#ask-for-evidence-of-connection) separately from the scores.

After the verdict is certified, record it with `lifecycle.mjs reviewed --article <work folder>` ([LIFECYCLE.md](LIFECYCLE.md)).
