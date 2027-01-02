# Independent readings

## Sub-features

Test the planted errors, visitor identity, mark range and revision binding.

## How to get to it (user POV)

Give the fact reader the altered copy and visitors the real page. Supply the readings directory and writer record to the final article command. For two rounds run `skills/growth/thulolab-article/scripts/finish.mjs <work folder> <html root> <full URL>` with the same source options. It finds `record.json`, `readings/` and `rounds/N.md` in the work folder itself. Each round needs one editor, fact reader, person and listener, and two visitors with different tasks.

## Driving it with verify.py

Run `verify.py readers`. Inspect "only the readers' own files count" and "each visitor must be independent". Require exit 1 inside the tests for a missed planted error, wrong revision, repeated reviewer, writer vote or mark of 90. The accepted fixture has two visitors scoring 9 and 10. Check "the bar is 9.25" for a lowered bar and a mean below it. Check "a strong average" for an individual 7 masked by two 10s and a reader unable to complete the task. Check "the fact reader meets one wrong context" for planted mistakes without a `kind`, and "the visitors come with different situations" for two visitors with one task.

Read `article-flow.test.mjs` for the combined `finish.mjs` journey. Two rounds pass. A changed internal destination, changed page, missing round, repeated reader or unresolved issue blocks completion. The test called "a stale or repeated reader" gives a visitor the writer's name and leaves a finding untested or open. One person in two roles is planted in `seo-article-certificates.test.mjs`. "a panel member who read another revision" plants an old hash in each role but the fact reader, who reads the altered copy. `finish.mjs` answers `wrong text in`. Check the split-record and linked-install cases too.

## Gotchas

The 7, 10, 10 fixture also misses the mean. Inspect the individual-floor diagnostic. Earlier visitors for another hash are filtered out. The last visitor file gets an explicit revision check. Names are compared after trimming and folding case. A name cannot prove who wrote a file. Keep independent sessions and retain the original readings.

`seo-article-certificates.test.mjs` takes the finished record of the two-round test and plants one fault at a time. The proved checker and `checkRounds` in `finish.mjs` must both refuse the faults in the rounds, and both accept a closed finding and a third round.
