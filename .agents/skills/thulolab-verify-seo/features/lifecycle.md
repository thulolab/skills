# How far one page has come

## Sub-features

- `lifecycle.mjs` records one rung at a time, prints the whole ladder and exits 0 only when that rung is done,
- a changed text, a build with uncommitted changes, an older page on the host or an address the index job did not send leaves the rung open with its reason,
- a rung nobody can reach is out of scope with a reason and never the highest one,
- `certify.mjs check --kind lifecycle` fails once a source or a record under it changes.

## How to get to it (user POV)

Start a record and move each rung as [LIFECYCLE.md](../../../../skills/growth/thulolab-seo/LIFECYCLE.md) says. `report` shows where the page stands.

## Driving it with verify.py

Run `verify.py lifecycle`. It needs Chrome and the site packages, and runs `bun run verify` three times. The about page of the built site climbs from a staged edit to the index job: the staged check, the whole verify command, pictures, the owner's yes, a local host that serves the build and the record of `indexnow.ts`. The planted faults are a start without a prompt or a reason, a check with nothing staged, a release without the owner's yes, a host with the older text, a submission nobody made, a page called indexed on its first day, and words changed after the certificate.

It ends with words that were settled too early: the tool refuses a build nobody committed, they are committed, and `settled` has to pass, because the refusal says so.

`seo-lifecycle.test.mjs` plants one fault for each way a rung can be claimed too early. `seo-lifecycle-journey.test.mjs` runs the same climb with a made-up verify command and no site packages. CI runs it.

## Gotchas

Indexed needs a crawl after the release, in a reading Google usually gives only days later (the ladder shows it as due after 7), and answered needs a re-ask after 14 days. No run on one day can reach them. The journey checks that `indexed` stays open and takes `answered` out of scope. `seo-lifecycle.test.mjs` covers both with invented dates.

The host, the index job and Google are played. A pass says nothing about a live site.
