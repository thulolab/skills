# Certificates and their refusals

## Sub-features

- `certify.mjs issue` runs the released checker and writes `certificate.json` only when it accepts,
- `check` reads every file again,
- each way to fail has its own exit code: 1 rejected, 2 malformed, 3 stale or missing, 4 another checker, 5 a missing file, 6 a checker that did not finish,
- `explain` says what a certificate covers and what nobody claims.

## How to get to it (user POV)

Read [ASSURANCE.md](../../../../skills/growth/thulolab-seo/ASSURANCE.md), then run `certify.mjs` on a folder from the installed skill.

## Driving it with verify.py

Run `verify.py certificates`. One list of pages is certified and checked from an installed copy of the skill. The planted faults are a folder without a certificate, another site, two kinds of changed export, an edited certificate, a lost export, an output that is no longer JSON, a date in the future, a machine without Python and a changed checker file. Between them they reach exit codes 1 to 6, and each names its own reason.

## Gotchas

This journey drives one kind. The journeys for the other kinds issue and refuse their own. That a checker is right is the work of [the formal skill](../../thulolab-verify-seo-formal/SKILL.md), not of this one. Somebody who edits both the skill and its manifest is not stopped.
