# What the owner is told

## Sub-features

- `owner-report.mjs facts` lists what a certified folder can say, with the class of each statement,
- `write` builds the page from the record and its sources and certifies it, and leaves the old page alone when a rule is broken,
- `explain` shows the source, run and day behind each claim,
- `list` marks each page as certified, refused or legacy free prose.

## How to get to it (user POV)

Certify the sources, write `owner-report.json` and run `write` as [REPORTS.md](../../../../skills/growth/thulolab-seo/REPORTS.md) says. `explain` answers where a number came from.

## Driving it with verify.py

Run the helper. In the log, `seo-owner-reports.test.mjs` writes one report from five certified sources, then edits a date, a number, a price, a recommendation and a reference, and plants one fault for each rule of the record.

## Gotchas

The word list stops known promises and results. Another wording gets through, so the second reader still has to read.

A pass says that each value is the one in its source. It does not say that the source is right.
