# Draft and archive

## Sub-features

Fingerprint the draft, check it in its own folder and detect a separate copy.

## How to get to it (user POV)

Use the draft command in VERIFY.md with the article under the archive root. Use `--hash` to identify the revision.

## Driving it with verify.py

Run the helper. Expect a draft pass without verification, then exit 1 naming `copy.md` after the helper adds a duplicate. The two hashes must match. Check the test named "the archive skips the actual draft" for duplicate files with the same slug.

## Gotchas

A slug cannot identify a file uniquely. Pass `--replaces` for a new version of a live page. Check "a new version may repeat the page it replaces".
