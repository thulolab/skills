# Bringing an older project over

## Sub-features

- `certify.mjs doctor` reads a project and changes nothing,
- `migrate` keeps the originals, asks for a name for known faults and never calls old unchecked work certified,
- a second run changes nothing,
- `check-all` checks every certificate of the project.

## How to get to it (user POV)

Commit, compare the installed skill with the release, then follow [UPGRADE.md](../../../../skills/growth/thulolab-seo/UPGRADE.md).

## Driving it with verify.py

Run `verify.py upgrade`. The project is made by the scripts of an older commit, which has to be in this repository's history. It is read, called unfinished until the kit is new and somebody accepted the faults, upgraded, run again and swept. `check-all.txt` and `upgrade.json` are kept. The planted faults include an old record changed after the upgrade and a ledger of a newer skill.

## Gotchas

A shallow clone lacks the older commit. The harness lets git fetch nothing, so the journey then fails and names it. A first `migrate` with an old kit already applies what does not need the kit. A stop in the middle of an upgrade is tested by `scripts/tests/seo-upgrade.test.mjs` and not here.
