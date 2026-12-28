# Editorial decision

## Sub-features

Require independent questions, quoted coverage, integer ratings and explicit clearance.

## How to get to it (user POV)

Freeze the brief before giving the editor the article. Run the record command in VERIFY.md using the editor's files.

## Driving it with verify.py

Run the helper. Read "a checked article is verified", "the editor cannot replace the brief" and "an editorial hold outweighs a high score". The CLI must print the revision on success and reject an editor who scored an earlier version, empty or duplicated questions, missing verdicts and holds with exit 1.

Check "adequate scores" for the 90-point minimum, evidence by dimension and the two walkthroughs. Check "claims and planted" for incomplete citations and unsupported headings.

## Gotchas

Check "the final score comes from an editor" for freshness and "boundary scores pass" for the lower limit. Preserve the original brief yourself. The checker sees the latest questions file and cannot reconstruct an overwritten brief.

Earlier editor files without a verdict require the editor to review them. Never fill in a passing verdict on their behalf.
