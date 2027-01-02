# Pages that leave the index

## Sub-features

- `index-loss.py` compares two readings and gives one verdict,
- a signal nobody read is `UNKNOWN` and never steady,
- a page that left is never told to wait,
- `index-snapshot.mjs` writes both readings from two stored scorecard runs,
- a recovery test needs pages to compare with.

## How to get to it (user POV)

Save two readings as [INDEX-LOSS.md](../../../../skills/growth/thulolab-seo/INDEX-LOSS.md) says, decide and certify.

## Driving it with verify.py

Run `verify.py index-loss`. A steady site and one that lost 25 of 100 pages are certified. The planted faults are the loss reported as steady and a recovery test that leaves no page alone. The journey also checks that missing traffic reads `UNKNOWN`.

## Gotchas

The readings are invented. Search Console and URL Inspection are not asked. The [scorecard](scorecard.md) journey saves two stored runs as readings. A scorecard uses the same rules and cannot read the indexed count, so without an alarm it says `UNKNOWN`.
