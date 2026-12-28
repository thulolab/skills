# Independent readings

## Sub-features

Test the planted errors, visitor identity, mark range and revision binding.

## How to get to it (user POV)

Give the fact reader the altered copy and visitors the real page. Supply the readings directory and writer record to the final article command.

## Driving it with verify.py

Run the helper. Inspect "only the readers' own files count" and "each visitor must be independent". Require exit 1 inside the tests for a missed planted error, wrong revision, repeated reviewer, writer vote or mark of 90. The accepted fixture has two visitors scoring 9 and 10. Check "the bar is 9.25" for a lowered bar and a mean below it. Check "a strong average" for an individual 7 masked by two 10s and a reader unable to complete the task.

Read `article-flow.test.mjs` for the combined `finish.mjs` journey. Two rounds pass. A changed internal destination, changed page, missing round, stale reader or unresolved issue blocks completion. Check the split-record and linked-install cases too.

## Gotchas

The 7, 10, 10 fixture also misses the mean. Inspect the individual-floor diagnostic. Earlier visitors for another hash are filtered out. The last visitor file gets an explicit revision check. Names are compared after trimming and folding case. A name cannot prove who wrote a file. Keep independent sessions and retain the original readings.
