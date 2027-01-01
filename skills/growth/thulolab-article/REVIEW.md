# The revision loop

## Prepare

Use one project-owned folder per article and locale. Keep records private unless the project specifies a public evidence location. Remove personal information, credentials and restricted source material. Use Node 22.18 or newer and Python 3.9 or newer. Resolve ARTICLE to this skill directory, SEO to its sibling thulolab-seo and WORK to the selected article's evidence directory. If installed apart, export THULOLAB_SEO_DIR pointing to SEO. Run from the same project root throughout so relative evidence paths keep resolving.

```sh
mkdir -p "$WORK/readings" "$WORK/rounds"
node --check "$ARTICLE/scripts/finish.mjs"
node --check "$SEO/scripts/check-article.mjs"
```

Keep brief.md with the URL, language, market, current step, next action, original performance, old page, reader evidence and uncertainty. Record two distinct tasks, the awkward constraint, what would count as a failure, the best section worth saving and the opening promise. Add the source of every important claim, original location, counterevidence and the narrowest supported wording. Capture results.json and search-page.json using [ARTICLE.md](../thulolab-seo/ARTICLE.md). Save exactly one independent questions-1.json in readings. Keep the original critical questions across revisions.

Use the site's article source or generate a review copy at WORK/article.md. Preserve title, description, visible headline, opening, sections and links. Expand generated passages using the project's source pipeline. Keep a visible headline or lead that lives only in metadata in the review body too. Confirm that the review text matches what people can read. Use the exact same file path for search collection and checking. Set record.search.country to the same two-letter country code as the collector. Use the exact public URL in record.search.experiment.url.

## Before every panel

Run the project's build and verification, the draft rules, the search checker and [the link checks](LINKS.md). Use real project paths for the source, page list, archive and replaced article as applicable. Use the same options each time. Set PAGES to the page list: the search checker looks up each page of ours that a skipped need is left to. Verify quotations and attributions at their original locations. For each search gap keep either the exact answer or a reader-specific reason to leave it out.

```sh
node "$SEO/scripts/search-page.ts" "$WORK/article.md" --record "$WORK/search-page.json" --check --pages "$PAGES"
node "$SEO/scripts/check-article.mjs" "$WORK/article.md" --hash
```

For direct quotations, record each one in WORK/quotes.json and run the check. Copy `passage` from the source yourself, with the sentences around the quotation, on the day in `read`.

```json
{"version":1,"quotes":[{"id":"sleep","quote":"Those who set a limit slept longer ... on work nights.","attribution":"Mara Lind","source":{"url":"https://journal.example/sleep","read":"2026-12-20","passage":"The passage as printed."}}]}
```

```sh
node "$ARTICLE/scripts/check-quotes.mjs" "$WORK/article.md" "$WORK/quotes.json"
```

It treats curly and straight quotation marks, all dashes, the ellipsis character and any run of spaces or line breaks as equal. Every other difference counts. It reports these apart:

- **altered**: a word differs from the passage
- **omission**: a marked cut, or a quotation that stops early, drops a word such as only, not or may. A person reads both and writes `decision` with `by`, `date` and `reason`
- **attribution**: nothing beside the quotation says whose words they are
- **source**: no record, address, day or passage. Quoted words of four or more count as a quotation, also in a block whose last line names the source
- **copied**: nine words in a row from a source, or from a file given with `--against`, outside a verified quotation

Only a verified, attributed quotation is exempt from the copied-text check. The prose around it is not. Take a disputed finding to the owner. The script cannot tell whether the passage was copied faithfully, so the fact reader opens the source. These results stay out of the site scorecard's Content score.

Set N to the next integer starting at 1. Save the hash and a copy before readers begin. Compare the candidate with the snapshot afterwards. If it changed, mark the panel superseded and run again.

```sh
test ! -e "$WORK/rounds/$N.md" && cp "$WORK/article.md" "$WORK/rounds/$N.md"
```

## Conduct a round

Use [VERIFY.md](../thulolab-seo/VERIFY.md) for exact prompts, thresholds and formats. Run every role in a clean session with a fresh context window, without the author conversation, thresholds, other reviews or proposed fixes. Preserve responses unchanged under readings. Give every person a unique identity. Keep one editor, one fact reader, one listener, one intended reader and at least two visitors per round. The initial questioner and writer cannot fill any of those roles. Number files in chronological order per role across the entire review, including rejected attempts. Never discard a low mark to improve an average: each file in `readings/`, whatever its name or folder, has to be the questions file or stand in a `panel`. No check can see a reading that somebody deleted or moved away.

- **Visitors.** Give one the ordinary task and one a difficult exception. First ask what the opening promises and what they would do next. Let each choose a route. Record the first point they would stop, whether the task was already complete, what earned another minute and the exact words behind it. After the unprompted task, get a full reading in page order. Capture the opening, a turn in the middle and the payoff as exact visible excerpts. Ask for their own explanation and remaining uncertainty. Preserve those observations separately from the studio JSON.
- **Editor.** Compare the title's promise to the actual ending. Mark the first paragraph that could disappear without cost. Test every critical question, the strongest objection and what another page cannot already give. Ask where a pattern or link interrupts the story.
- **Fact reader.** Follow the isolated two-error test in VERIFY.md, with one wrong context and one overstatement. Check primary material and the unaltered copy too. Destroy the deliberately false copy. Never build it. The facts hash belongs to that altered copy.
- **Listener.** Give the spoken version once. Check both the retelling and where the listener lost the thread. If the qualification disappeared, repair the surrounding explanation.
- **Intended reader.** Use the studio --ask prompt. Require them to point to the actual answer and the part they could apply. Do not infer connection from compliments.

Perform the blind comparison with an owner-approved reference as described in ARTICLE.md, from the second round on and then every second round. Answering each reader's exception slowly turns a voice into a help page, and only this comparison shows it. Compare old and new passages anonymously in both orders. Say which details were lost and why you kept or restored them. If the benchmark is unavailable, report that limit.

## Revise the cause

Log the exact words, problem, consequence and affected reader. Verify criticisms against sources. Resolve taste disagreements in the brief. A failed task, false claim, lost qualification, unexplained judgment, missing payoff, broken link or unresolved harm requires a finding. A numerical pass cannot overrule one.

| First break | Return to | Retest |
|---|---|---|
| Opening suggests the wrong problem | Reader evidence, title and lead | Show only the opening and ask what help is coming |
| Useful answer arrives after a long detour | Order and shortcut | Have a new visitor locate the answer without hints |
| Reader skims the same shape repeatedly | Material and transitions | Ask where the reader first wanted to leave and why |
| Correct story leaves the application unclear | Source context and actual constraint | Ask what changes in the reader's situation |
| Study or quote carries too much weight | Original source and counterevidence | Ask a fact reader what the source can establish |
| Link loses the reader | Placement, label or target | Follow the link and return at both widths |
| Ending repeats the introduction | Promise, example and payoff | Ask what the reader can now do or explain |

Keep a list of the passages that settled a finding, and look for each one after every edit, because a later cut can reopen it. Put a safety exception inside the step it protects. A reader who arrives by a link never saw the setup.

Revise the affected passage and reread its neighbors. Repeat the whole panel on the new build. Match fresh observations to prior issues after the blind task. If the problem persists, carry the same ID forward as open. If new problems appear, assign new IDs. Three stagnant attempts at the same issue mean return to research and narrow or rethink the premise. Stop with an honest blocker when evidence is missing. Never keep sampling to find kinder readers.

## Record the evidence

Extend the studio record.json. Keep the writer, claims, planted errors, answered findings, search, answer and moment. Include [opening and background](FLOW.md#open-without-borrowing-attention) and [evidence and outside](../thulolab-seo/SOURCES.md#record-them). Keep internal destinations in `links`. The following shows shapes only. Supply real observations. Use normal whitespace and exact visible text in excerpts. The checker expects at least 12 characters per reader excerpt and the opening within the first 700 characters of the rendered article.

- **opening** holds the preface's exact words for `what`, `why`, `who` and `trust`. **background** holds `began` and `changed`, or `none` with the reason ([FLOW.md](FLOW.md#open-without-borrowing-attention)).

- **evidence** holds every story and study with its `named`, `standing` and `told` words. The checker looks for them in the article and refuses thin ones ([SOURCES.md](../thulolab-seo/SOURCES.md)).
- **Parts.** When the record grows past the project's size limit, move whole keys into files named WORK/record-NAME.json, for example `{"claims": []}` in record-claims.json. A list may go on from record-rounds-1.json to record-rounds-2.json. Never keep a key in record.json and in a part.
- **revision** is the selected page digest from links.py. **links** maps each body target, including a fragment if present, to its exact label, destination revision and a specific reader need.
- **readers** contains one observation per final visitor. Store by, expected, opening, turn, continuedBecause, payoff, tookAway and unresolved. The three excerpts must occur in that order. An empty unresolved list means the visitor has no unresolved substantive concern. Keep preferences and all earlier feedback in the brief.
- **rounds** is chronological. Each entry has text from --hash, panel with the original reading filenames, findings and retests. Use empty arrays when appropriate. Example of how one issue moves, with the other roles omitted from the illustration below.

```json
{
  "findings": [{"id":"water","quote":"Water it every morning.","problem":"The reader watered an already wet pot."}],
  "retests": []
}
```

In the next round, include the retester's actual identity and the exact corrected passage. Every previous finding needs one retest. Use result open and repeat the finding with the same ID if needed.

```json
{
  "findings": [],
  "retests": [{"id":"water","by":"visitor-4","change":"Replaced the schedule with a condition.","quote":"If the soil is damp, wait until it dries.","outcome":"The reader left the damp pot alone.","result":"resolved"}]
}
```

If the first panel found no blockers, retain its unchanged draft and confirm with a second independent panel. A failed draft requires a real change. Preserve rejected drafts and retest them on the new version. Fresh factual and editorial judgments still matter. A script cannot establish that people were independent or that the evidence is true.

## Finish

Set BUILD to the actual HTML root and URL to the canonical URL. Include the same source and archive options the studio checker used during drafting.

```sh
node "$ARTICLE/scripts/finish.mjs" "$WORK" "$BUILD" "$URL"
```

Supported optional arguments are --source (repeatable), --pages, --archive, --replaces, --outside-links, --emergency, --links, --max-depth and --home. Use --links only for a documented site floor. With --outside-links it also reads the built page, to see the marks on each outside link ([SOURCES.md](../thulolab-seo/SOURCES.md)). The command checks the round history and current copy, reruns links.py with --review, checks the saved research at WORK/search-page.json, checks every quotation against WORK/quotes.json and runs the studio article verifier. Read every result. Only exit zero plus the final article checks passed line clears these automated checks.

Before that line it writes WORK/verdict.json, with the address, the text, the marks of the last panel and its readers, and certifies it. Hand over WORK with both files. Anyone can check them later, and a changed draft, record, reading, search or quotation makes the certificate stale:

```sh
node "$SEO/scripts/certify.mjs" check --kind article --bundle "$WORK"
```

The same rules decide when somebody runs `certify.mjs issue` by hand. The last fact reader found every planted error, each claim has 12 characters or more or is a whole sentence, `quotes.json` holds every quotation of four words or more, and each ranking site in the record stands in `ranking` of `search-page.json`, which also holds five search results and a count, each read in the last 31 days or dated one day ahead, because those days are in UTC. The rules on links, style, evidence and the rest of the saved search run only in finish.mjs, so issue with that.

The certificate says that the record is complete and that the verdict follows from it. The marks stay JUDGED and the sources EVIDENCED ([ASSURANCE.md](../thulolab-seo/ASSURANCE.md)). The links and the built page are TESTED on the day finish.mjs ran, so run it again after a new build.

Require the project's own checks, browser journeys and source review separately. Follow the studio owner approval rule for readings that go on record. Keep the current status explicit. Verification cannot publish the page or establish that a real visitor finished it.
