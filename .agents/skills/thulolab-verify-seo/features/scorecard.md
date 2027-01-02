# The site scorecard

## Sub-features

- `make scorecard` builds the site, runs the whole gate and reads Search Console and the link exports,
- each stored run replays to the same report and carries a certificate,
- `STRICT=1` fails on any gap. A plain run fails for a required or invalid source, a changed stored run, a refused certificate or a lock that another run holds,
- `rebuild` makes `history.json` again from the stored runs when it was edited or lost,
- `detail` shows one check, and `index-snapshot.mjs` saves two runs as readings,
- old runs are removed at the limit, and `schedule` shows what is due without installing it.

## How to get to it (user POV)

Install the kit, fill `seo/scorecard.config.json` and run `make scorecard` in the site, as [SCORECARD.md](../../../../skills/growth/thulolab-seo/SCORECARD.md) says.

## Driving it with verify.py

Run `verify.py scorecard`. It needs the site packages. A local server plays Google's API through `SCORECARD_GOOGLE_API`, and a link export is read from disk. `report.txt` in the proof folder is what the owner would read. The planted faults are a strict run while Google refuses to inspect pages, a saved reading written again, a check no run has, a report without its gaps, an export with no provider, an edited history, which `rebuild` then repairs, and an unknown setting.

## Gotchas

The played Google answers a few rows. It says nothing about a real credential, a quota or Google's own numbers. `make` turns exit 1 of the script into exit 2. `schedule --install` is not driven, because it is meant to add a job to the machine of the owner.
