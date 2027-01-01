# Release dates and groups of pages

## Sub-features

- a page that says `queue` stops `bun run build`,
- `schedule.ts` dates the queue inside the weekly and daily limits and certifies the plan before it writes,
- `shift-release.ts` moves the calendar and never into the past,
- `page-groups.ts` counts every page a group ever released and wants a name for a new group, and evidence and a name for more pages.

## How to get to it (user POV)

Write `published: queue` and follow [PUBLISHING.md](../../../../skills/growth/thulolab-seo/PUBLISHING.md#scheduling).

## Driving it with verify.py

Run `verify.py publishing`. It needs the site packages. It queues one article, plans, dates and moves it, and keeps the folder with the certificate. Then it raises a group to 20 pages on evidence. The planted faults are an undated page in the build, a day that does not exist, a plan that starts in the past, a move into the past, translations that disagree, a page missing from the count, an approval without visitors and an approval raised by hand and a group typed in without a name.

## Gotchas

`scripts/build.mjs` alone builds past a page that says `queue` and leaves it out. The refusal comes from the content check in `bun run build`. An approval raised by hand is seen only against an older commit: `page-groups.ts check` compares the last one, `--baseline-vs` any other. The stop halfway through writing dates is tested in the kit, not here.
