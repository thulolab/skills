# Upgrade a project

For a project whose records were made before this version of the skill. Three commands do it. They need Node and Python 3.9 or newer, and no proof tool.

Example: a site has 40 stored scorecard runs, an opportunity list from November with its two exports, and one from June whose exports are gone. After the upgrade the November list is certified, the June list is still there and is called legacy, and the 40 runs keep their ids.

## Before you refresh the skill

Compare the installed copy with the released one, because an update overwrites it. Keep anything only your copy holds.

```sh
diff -r "$SKILL" <the new release>/skills/growth/thulolab-seo
```

Commit the project first, so that git shows exactly what the upgrade wrote.

## Upgrade

1. **Look.** Nothing is written.

```sh
node "$SKILL/scripts/certify.mjs" doctor --site "$SITE"
node "$SKILL/scripts/certify.mjs" migrate --site "$SITE" --dry-run
```

2. **Update the website kit** when the report says that it is older than the skill: run `install.mjs` of [thulolab-website](../thulolab-website/SKILL.md), then build. Commit after step 3: until then the hook refuses an older content baseline.
3. **Migrate**, with the name of the person who accepts the known faults in the baseline and the texts of older reviews.

```sh
node "$SKILL/scripts/certify.mjs" migrate --site "$SITE" --by "<name>"
```

4. **Check, then commit** `seo/assurance/` with the rest.

```sh
node "$SKILL/scripts/certify.mjs" check-all --site "$SITE"
```

`$SITE` is the folder that holds `site.config.json`. A project without that file, or without a scorecard config, adds `--domain example.com` to `doctor` and `migrate`. `check-all --site` reads the site, its answer audits and the scorecard state. `check-all --root <folder>` reads one folder.

## Read the report

| Word | Means | Do |
|---|---|---|
| READY, DONE | it can be upgraded, or it was | nothing |
| CURRENT | it is up to date | nothing |
| LEGACY | it stays readable and is not certified | rest nothing new on it |
| UNKNOWN | the records do not say, and nobody guessed | settle it where the line says how |
| OPEN | it waits for a person | follow the line, then migrate again |
| UNSUPPORTED | a newer version wrote it | update the skill |

| Exit | Means |
|---|---|
| 0 | nothing waits for you. LEGACY and UNKNOWN lines can remain, so read them |
| 1 | refused: another process is writing, a file changed in between, a record or anything in a folder named `seo` is a link, or the upgrade record is gone |
| 2 | the command or a file cannot be read |
| 3 | something is OPEN. From `doctor` and `--dry-run`, also when something is READY |
| 4 | an unsupported format, or a damaged copy of the skill |
| 6 | the checker did not run |

## What happens to each record

| Record | After the upgrade |
|---|---|
| Scorecard runs | Files and ids stay. The order is written down. Runs of one second are ordered by their clock, or marked UNKNOWN when it is the same. |
| `history.json` | Certified and sealed, unless the newest runs share one second. One new scorecard run settles that. One that is gone or was edited, or a stored run that cannot be read, is OPEN: `scorecard.mjs rebuild` makes it from the stored runs that open. |
| Spending ledger | Dollars become whole millionths. A finer amount is rounded up and named. An unknown bill stays held in full. A ledger with an unreadable amount is left alone. |
| `page-groups.json` | Each group is frozen at the pages already released. Old written reasons are kept and allow nothing. |
| Baseline with `"*"` or counts | Each fault is named with its page, in the name given with `--by`. Nothing the old file did not allow is added. |
| `opportunities.json` | Certified when it passes against its own `Pages.csv` and `Dates.csv`. Otherwise LEGACY. |
| `outlook.json` without a certificate | LEGACY, because nobody wrote down its day. Make a new one. |
| Recorded answer audit | Certified when its questions, captures and review pass. Missing details are never filled in. |
| Answers scored by hand, prose reports | LEGACY |
| Article record | LEGACY. Only `finish.mjs` on the built page certifies an article. |
| Article reviews without a digest | Each one names the text as it is today, in the name given with `--by`. |
| Waiting articles | Dates stay. `schedule.ts` and `shift-release.ts` refuse a new date that breaks a rule. |
| Certificate of an earlier release | Issued again only when every input is unchanged and passes. An output that fails or lost an input is LEGACY. A changed input is OPEN. |

## What the owner decides

- **Who accepts the known faults** (`--by`). Without a name the baseline stays as it was and the line is OPEN.
- **Whether the reviewed articles are still the ones that were read** (`--by`). Read again any that changed since its review, and record that text by hand.
- **A group that should grow.** Growth past the frozen count needs a new approval with a limit ([a new group of pages](PUBLISHING.md#a-new-group-of-pages)).
- **An unknown bill.** Read it on the provider's billing page, then run `scorecard.mjs budget --settle`.
- **Pages that are live and not in the build.** Pass `--live <sitemap or list of addresses>`, so they count as released.
- **Legacy work you still need.** Put the original export back or make the output again.

## Originals and a stopped upgrade

Every replaced file is kept under `originals/`, in `seo/assurance/` and in `assurance/` of the scorecard state. `upgrade.json` beside it says what changed, with the digest before and after.

To go back to the older skill, do these steps before its first run:

1. Set `retention.runs` to `null` in `seo/scorecard.config.json`. The older skill takes the new run files for the oldest ones, and a limit would delete them first.
2. Move the files in `runs/` whose name starts with a place number (`000000003-`) to a folder beside it, and keep them. The older skill cannot read them.
3. Leave the ledger of paid asks as it is when anything was asked since the upgrade. Its original does not know those asks, so the older skill would pay for them again. With the new ledger it refuses to pay.
4. Copy the other originals to their paths.

To return to the newer skill, move the run files back, restore `upgrade.json` from git when it is gone, and run `scorecard.mjs rebuild`.

An older copy of the skill that shares the state folder does the same harm: update it first.

New files are made and checked in a temporary folder first. If the upgrade is stopped, run `migrate` again: it finishes what it had started. When a file was edited in between, it refuses and names it. A second run on a finished project changes nothing.

## Legacy is a closed list

The list is written once, on the first `migrate`, with the digest of each file. An uncertified output made later, or a legacy one that was edited, is OPEN and fails `check-all`. No option changes that. When `upgrade.json` is lost, restore it from git: `migrate` refuses to write a second one.

There are two lists, one in `seo/assurance/` and one in `assurance/` of the scorecard state. When only one is there and the other folder holds a file older than the first list, `doctor` and `migrate` stop with exit 1 and name both files. The state is not in git, so restore its list from a backup, or move the state folder away and start a new one. Its paid asks go with it, so set no paid budget until the newest is more than 28 days old. A state that no newer skill ever touched, as on the Mac of a colleague who pulls the upgraded site, is upgraded like any other, and its paid asks stay held. A state folder that came into use after the upgrade gets an empty list, and nothing in it is LEGACY. When both lists are gone and git never held the one of the site, nobody can tell, so commit `seo/assurance/`.
