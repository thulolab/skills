# How far one page has come

## Sub-features

- `lifecycle.mjs` records one rung at a time, prints the whole ladder and exits 0 only when that rung is done,
- a changed text, a build with uncommitted changes, an older page on the host or an address the index job did not send leaves the rung open with its reason,
- a rung nobody can reach is out of scope with a reason and never the highest one,
- `certify.mjs check --kind lifecycle` fails once a source or a record under it changes.

## How to get to it (user POV)

Start a record and move each rung as [LIFECYCLE.md](../../../../skills/growth/thulolab-seo/LIFECYCLE.md) says. `report` shows where the page stands.

## Driving it with verify.py

Run the helper. In the log, `seo-lifecycle-journey.test.mjs` takes one page from its first draft to the index job with a small site, a Git repository and a local server, then changes the text. `seo-lifecycle.test.mjs` plants one fault for each way a rung can be claimed too early.

## Gotchas

The journey makes real pictures only when Chrome is installed. Without it the record of the pictures is made up, and the log says so.

The host, the index job and Google are played by the test. A pass says nothing about a live site.
