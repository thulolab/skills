# The website gate

## Sub-features

- `check-seo.ts --with-ext` runs every rule on the built site,
- `--coverage` holds every checklist item to a rule, a tool, a dated task or a written reason,
- the baseline is adopted once for each version of a rule, by name, and only shrinks,
- manual tasks need a true date that is not too old, a name and a note of what was done,
- the commit hook refuses a page with a fault, and a page whose build dates were not staged.

## How to get to it (user POV)

Install the kit as [thulolab-website](../../../../skills/growth/thulolab-website/SKILL.md) says, then run `bun run verify` or commit a page. [GATE.md](../../../../skills/growth/thulolab-seo/GATE.md) explains each part.

## Driving it with verify.py

Run `verify.py gate`. It needs the site packages. The good paths are the whole gate, the coverage check, a baseline that did not grow, a task done today and a sound staged edit. The planted faults are a second h1, a second adoption, a fault typed into the baseline, a task dated in the future, one 60 days old, a staged edit without its dates and a commit with a broken link.

## Gotchas

The played site is small and adopts its known faults on the first day, so `DEBT` rows are expected. A rule prints a row when it passes too, so a fault counts only on a `FAIL` row. A rule with nothing of its kind in the small site prints `IDLE` and says why. Tasks nobody did yet are warnings until `_graceUntil`, which the played site sets and which may end at most 35 days after the baseline was adopted. A task dated tomorrow passes, because the check leaves one day for time zones. The dates of tasks are typed by hand: no check proves that somebody did the work.
