# Draft and archive

## Sub-features

Fingerprint the draft, check it in its own folder and detect a separate copy: ten words in a row, or more than two of the same H2s.

## How to get to it (user POV)

Use the draft command in VERIFY.md. The article may stand inside or outside the archive root. Use `--hash` to identify the revision. It covers the title, `seo_title`, description and body, and no other front matter.

## Driving it with verify.py

Run `verify.py draft`. Expect a draft pass that says no record was given, and a `not checked` line when `--pages` is missing, then exit 1 naming `copy.md` after the helper adds a duplicate. The hash before and after the check must match, and an edited text has to give another one. Check the test named "the archive skips the actual draft" for duplicate files with the same slug, and "more than two sections shared" for the H2 rule.

Read the opening tests too. A draft with H2s needs 100 prose words before the first and 250 across the opening and first section. Check the maker introduction rejection and the ordinary “we” that passes. The record needs four distinct opening excerpts, plus the origin and change before the second H2 or a reason of at least 30 trimmed characters in `background.none`. The short workshop fixture has no H2. Its pass alone misses all of this.

## Gotchas

A slug cannot identify a file uniquely. Pass `--replaces` for a new version of a live page. Check "a new version may repeat the page it replaces".
