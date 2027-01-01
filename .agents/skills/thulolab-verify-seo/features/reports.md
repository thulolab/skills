# What the owner is told

## Sub-features

- `owner-report.mjs facts` lists what a certified folder can say, with the class of each statement,
- `write` builds the page from the record and its sources and certifies it, and leaves the old page alone when a rule is broken,
- `explain` shows the source, run and day behind each claim,
- `list` marks each report as certified, refused or legacy free prose, and passes over a folder that holds a certificate of another kind.

## How to get to it (user POV)

Certify the sources, write `owner-report.json` and run `write` as [REPORTS.md](../../../../skills/growth/thulolab-seo/REPORTS.md) says. `explain` answers where a number came from.

## Driving it with verify.py

Run `verify.py reports`. It certifies one list of pages, writes a report from it in an installed copy of the skill, and asks where the recommendation came from. The planted faults are a review date, a price, an invented result, another recommendation and a dropped reference, each typed into the page, a promise typed as an opinion, and a source that changed after the report. A page of old free prose has to be called `LEGACY`.

`node --test scripts/tests/seo-owner-reports.test.mjs` covers every kind a report can cite and one fault for each rule of the record.

## Gotchas

The word list stops known promises and results. Another wording gets through, so the second reader still has to read.

A pass says that each value is the one in its source. It does not say that the source is right.
