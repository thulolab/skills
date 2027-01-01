# Editorial decision

## Sub-features

Require independent questions, quoted coverage, integer ratings and explicit clearance.

## How to get to it (user POV)

Freeze the brief before giving the editor the article. Run the record command in VERIFY.md using the editor's files.

## Driving it with verify.py

Run the helper. Read "a checked article is verified", "an independent editor can hold a well written page", "the editor cannot replace the brief" and "an editorial hold outweighs a high score". The CLI must print the revision on success and reject an editor who scored an earlier version, empty or duplicated questions, missing verdicts and holds with exit 1.

Check "adequate scores" for the 90-point minimum, which comes with a floor of 3 in each dimension, evidence by dimension and the two walkthroughs. Check "claims and planted" for incomplete citations and unsupported headings.

## Gotchas

Check "the final score comes from an editor" for an editor who returns under the same name. No test gives the editor file an old hash. Plant one by hand when that line changes: it must exit 1 with `read another text`. Check "boundary scores pass" for the lower limit. Preserve the original brief yourself. The checker sees the latest questions file and cannot reconstruct an overwritten brief.

Only the last editor file is judged. Earlier ones are read for their names. When the last has no verdict, a new editor reads the page and writes the next file. Never fill in a passing verdict on their behalf.
