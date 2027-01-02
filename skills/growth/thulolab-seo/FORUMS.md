# What people say to each other

People also ask shows a question after Google has tidied it. A forum shows the same person at midnight, with the part they are ashamed of still in it. Somebody asks how to begin and admits they would rather not. That second half is what the pages that rank leave out. Read it before choosing the parts.

## Search

Add `&udm=18` to a Google search and it shows only forums and discussions:

`https://www.google.com/search?q=...&hl=<language>&gl=<country>&pws=0&udm=18`

One search is not enough. Make at least five, each a different way of being in trouble. From [Google's own list](https://support.google.com/websearch/answer/2466433), read 2027-01-01:

| Type | To find | For example |
|---|---|---|
| plain words, in the first person | what went wrong for somebody | `broke my social media fast christian` |
| `"exact words"` | the phrase itself, or a verse by its number | `"giving up social media for lent"` |
| `site:` | one community, when the open search is thin | `site:reddit.com does youtube count social media fast` |
| `-word` | the same words without the other subject | `"social media fast" -intermittent` |
| `after:` and `before:` | this season's worries, or last year's | `fasting from social media after:2026-01-01` |
| `filetype:pdf`, in the Web filter (`udm=14`) | handouts that groups give their own people | `"social media fast" church filetype:pdf` |

No space after the colon. Use the language and country of the reader: a Spanish page needs Spanish threads, not translated ones. Search for one article at a time, a few seconds apart. Google asked for proof of a person after about 45 searches in a row (observed December 2026). When it does, stop there, and go on another day.

Broad words drift. A result about marketing or diets is noise, so narrow the search and leave it out.

## Read

A results page is not reading. It shows the question and hides the argument. Open the threads and read each from the first post to the last, on every page of it, at least five: what the others pushed back on, and what the person said afterwards. Forums with their own search often hold better threads than Google shows, so search there too.

Some will not open. A site that asks for a sign-in or proof of a person, or that your browser refuses, stays closed. Do not go around it. That thread is a `listing`, and so is one whose replies are cut short. Look for the same worry on a site that opens.

## Write down what they need

```json
{ "searches": ["the words as typed", "...", "..."],
  "threads": [{ "title": "as Google shows it", "url": "https://...", "read": "thread", "date": "2025-03", "readOn": "2026-12-20", "said": "6 to 15 words in a row, exactly as the person wrote them", "posts": 13, "replies": "what the others answered, in your own words", "asks": "what this person needs, in your own words", "question": "the question somebody would type?" }] }
```

`asks` is a need and not a topic: "wants to join in and does not feel like it", not "motivation". Several threads with one need share the same `asks`. Ten threads from three sites are the least. `posts` and `replies` are for the threads you read to the end, and the check refuses one marked `thread` without them. `date` is when its first post was written, as far as the page shows it: a year, a month or a day. `said` is a short passage of the person's own words, so that the record shows what was really asked. A thread you read to the end and one that carries a `question` need both. `readOn` is the day you opened it, at most 30 days ago, and a listing needs it too. Never write down a name, and copy nothing else from the thread. No script compares the record with the thread. `said` never goes into the article: both checks refuse the article when it repeats eight words in a row of it, or the whole of a shorter one. `check-article.mjs` prints `look:` when the article repeats eight words in a row from the rest of the record.

```bash
node <skill>/scripts/search-page.ts article.md --record search-page.json --lang en --forums forums.json
```

Each `asks` then has to be answered, like a question from People also ask: `--covered "need=exact words from the article"`, or `--skipped "need=why it belongs elsewhere"`. A need that came up in more than one thread may only be skipped by naming the page of ours that answers it, such as `/basil-light/`. `search-page.ts` and `check-article.mjs` look that address up in `--pages`.

When five distinct searches return no threads, give at least 40 trimmed characters explaining the result in `{ "searches": [...], "none": "what was tried and what came back" }`.

## Turn the repeated ones into questions

1. Put the needs in groups. Count threads, not replies.
2. For each group write the `question` as somebody would type it, short and without the backstory. Three is the least, and there is no prize for ten. Pass each as `--seed` and read what Google suggests before you use it as a heading. "Do I have to fast" brings up blood tests, and "do Christians have to fast" brings up our reader.
3. Answer it under a heading that asks it: in the part it belongs to, or among the questions at the end. The first paragraph answers in 60 words at most, and the replies in the thread tell you what the second has to deal with.
4. Say what the thread did not know. Check each answer at its source, because a popular reply can be wrong.
5. Drop a question whose answer is already plain on the page, and one that belongs to another page of ours. Link that page instead.

An answer to a real question is worth reading, and worth linking to. A list of questions alone gives a page no authority, and near copies of one question count as spam. The stories and studies of [SOURCES.md](SOURCES.md) stay.

## Use it

- A question for a page we do not have yet goes into the [keyword record](COVERAGE.md#write-the-record) as a `forum` source, with the day the thread was posted and the day you read it. A thread alone is no demand, so it never starts a page by itself.
- It decides what the page answers, in what order, and in which words. A need that comes up in several places gets a passage near the top.
- It is not evidence. A few threads show what can happen, not how common it is. Never write "many people say" from them.
- Nobody in a thread agreed to be in an article. No quotations, no names, no "one Reddit user". A story comes from [SOURCES.md](SOURCES.md), from somebody who published it.
- Never post, answer or link our page there. That is an outward action and waits for the owner.
- A thread that asks about danger, food or medicine, or that sounds like a crisis, is a reason to check the care in the page, not a line to borrow.
