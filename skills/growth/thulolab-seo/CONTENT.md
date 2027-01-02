# Site pages and navigation

For an article follow [thulolab-article](../thulolab-article/SKILL.md). What a script or a reader can decide is in [VERIFY.md](VERIFY.md). Here stands what the writer has to judge.

Would the people who already trust this site miss the page if search sent nobody? Write only that page. Judge a draft by this and by its facts, whoever or whatever wrote it. Google's rule is about many pages without value, not about the tool ([generative AI](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content), read 2027-01-01).

## Before the draft

For a new search article run [next month’s demand check](FORECAST.md) first. Record missing Trends access and keep unsupported forecasts out of the pitch.

Choose [one measurable improvement](GUERRILLA.md#select-one-tactic). Finish two sentences. If you cannot, find the missing material, narrow the question, improve an existing page, or drop it.

- "For ___, who already knows ___ and is facing ___, this page will help them ___. We can show it through ___."
- "Someone who already knows the obvious advice will come away with ___."

Identify the unstated question when there is evidence for it. Do not assign an emotion to every reader. Read what ranks: what does each page get right, and what does its reader still have to guess? When only the author can supply what the page needs (a scene, a reason, a doubt), ask up to three questions and keep their phrasing.

**Title.** Use the reader’s language. Check local results for intent, then make the narrowest true promise in your own words. For existing pages use the [title rule](GUERRILLA.md#find-an-opening).

**First screen.** A product page says at once what the product does and for whom. Use the reader's phrase where a sentence needs it. There is no number of places or repeats to reach.

## Record the page

For a landing, product, pricing or tool page, save the answers as `brief.json` in a folder of its own, before the draft. `search` is the phrase the page serves. `next` is the one step a reader takes from it.

```json
{ "page": "new", "url": "https://example.com/cost/", "reader": "a cook who sells plates and has to set a price",
  "takeaway": "the cost of one plate, with the oil and salt counted",
  "search": { "query": "recipe cost calculator", "country": "us", "language": "en" },
  "capabilities": [{ "claim": "adds up a recipe from store prices", "evidence": "version 2.1 on the App Store, cost.png", "seen": "2026-12-30", "released": "2026-11-02" }],
  "next": "open the store page", "measure": "store visits from this page", "live": "2027-01-10", "review": "2027-02-07",
  "writer": "Agent A", "judge": { "by": "Agent B", "on": "2027-01-02", "useful": true }, "compares": null, "listed": null }
```

A `new` page also needs `keywords/` in that folder: the [certified keyword record](COVERAGE.md#certify-the-record) whose decision makes this page. An `existing` page does not, when `listed` names a file that holds its address, as a path from the brief: the `release.json` of the [built pages](PUBLISHING.md#certify-a-build), `seo/published-urls.txt` or `seo/released-pages.txt`. With `listed` null it needs the decision too. The judge is not the writer, and starts with a fresh context window when it is an agent. Ask it one question: does this promise matter to that reader?

```sh
node "$SKILL/scripts/certify.mjs" issue --kind brief --bundle "$BRIEF" --site example.com --run 2027-01
```

It refuses an empty field, a capability without evidence or not released when the page goes live, an address outside `--site`, a page nobody decided on that no list shows, and a review before 28 whole days. It cannot tell whether the promise is good.

### A page that compares us with others

When we judge a list we are on, the reader has to know it. Put this in `compares`, and say the same near the top of the page:

```json
{ "disclosure": "We make the second of these three", "method": "one week planned in each, on the same phone",
  "rivals": [{ "name": "Rival", "source": "https://rival.example/app", "seen": "2026-12-30", "better": "two phones share one list" }],
  "first": false, "evidence": "" }
```

`better` is what the rival does better than us. `first` is true when the page puts us on top, and then `evidence` holds results a reader can check. Google asks for first-hand evidence behind a "best" ([reviews](https://developers.google.com/search/docs/specialty/ecommerce/write-high-quality-reviews), read 2027-01-01).

The certificate refuses a missing field, a rival read after the judgement and a first place without evidence. It cannot see a comparison the brief leaves out, or whether a claim about a rival is fair. Several software sites that ranked themselves first lost estimated visibility from late January 2026 ([one analyst's sample](https://lilyraynyc.substack.com/p/is-google-finally-cracking-down-on), dated 2026-02-03, read 2027-01-01). The cause is unknown, so give that as a risk and never as a penalty.

## Rewards on the way

| After | The reader has |
|---|---|
| 5 seconds | recognised their own situation |
| 30 seconds | something they can use, even if they leave now |
| 3 minutes | seen something they had not seen before |
| the end | a line, a tool or a decision worth keeping, or permission to stop |
| a month | one thing they remember, and where they read it |

Use these times as prompts for a read-through. For guide openings use [the article flow](../thulolab-article/FLOW.md#open-without-borrowing-attention). A practical answer comes early. What carries a reader on is a question the text has earned, never one it withholds.

## Shape follows the subject

Keep the design familiar. Order ideas around the task. A lookup gives the value and its limit. A guide gives a result, steps and a way back. A comparison says what flips the choice. An essay can build toward a turn. A reader arriving in distress may need one passage and a way to stop. Never make them finish a story to get it.

Tell stories that happened or are truly old, and open the source: they are often stranger and better than the retelling. Where to find them and how to link to them is in [SOURCES.md](SOURCES.md). Never a made-up person, memory, test or number. Say "imagine" or speak to the reader instead.

End a section when its question is answered. Continue where a real question remains. Cut a paragraph when nothing would be lost, and one that would still stand if you swapped the subject. Cut repeated setup before cutting useful evidence.

Components serve the reading: one look for quotations that body text never shares, a card for the one thing to keep, a table to compare, a list for steps. No row of boxes, no text hidden behind taps when it carries the story.

## Let a reader choose one section

Readers who arrive with different needs each want one part. Observed on one page: readers who could go straight to their own part finished in two taps, and the length of the rest did not trouble them.

- **One list, once.** `nav[data-toc]`, from four main H2s up, near the opening before the first section, so a phone shows it on the first or second screen. On a wide screen it stands beside the text. A second or nested list made readers choose twice.
- **Name the need in the reader’s words.** Test the wording against [search evidence](ARTICLE.md#2-choose-the-parts) and read the menu aloud. Keep the distinctive choice visible even when several headings share a topic. Whatever is worth finding gets its own H2 and a stable id.
- **Each part stands alone.** It holds its source with a reference, what happened, what the reader can say or do, and it tells how its story ends. Read one from the middle with nothing before it.
- **Help gets its own entry,** with the numbers that work in the reader's country, and a link to it from the opening.
- Copy, print and download buttons work, or are not there.

## Explain why a reader would choose this one

For each verse, product or option, do four jobs in the order the material calls for.

1. **Choice.** The situation that favours this one.
2. **Context.** Read what stands around it, above all the lines after a comforting one. Let it change what you tell. Leave the study itself out of the text.
3. **Help.** What it changes for this reader today. Without it the reader has a story and has to find the use alone.
4. **Use.** What to say, decide or do. A caption or a link away leaves the work to the reader.

Swap two explanations. If both still fit, go back to the sources.

## Care

Read it as that person on their worst day. Offer an immediate useful response in the reader's language. Hand them no hurt they did not bring. A safety line stands where it is needed, calm and complete. Keep to the strength of the source, and say what is uncertain. A situation with searches of its own gets its own page.

End where the reader has what they came for, with no product line after the ending. The site's own rules on outside links, translations and help numbers win over this page.

## Languages and batches

A translation is written for that language's searches and read by a native reader. Before more than five pages, write two and have the owner read them; then read openings and endings side by side.
