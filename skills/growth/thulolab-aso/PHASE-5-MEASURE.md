# Phase 5: Measure weekly, judge at window close

Use the Skill tool with `ios-aso-copilot` (if installed) for collect, export, due and ledger. This phase adds what the copilot does not know. Set `COPILOT_DIR` (see SKILL.md) first.

## Weekly record

1. Refresh every basket: `python3 "$COPILOT_DIR/scripts/ledger.py" refresh` (about 20 searches a minute; run once at a time). Reads: `keywords/*.txt`. Writes: `metrics/ranks.csv`.
2. RespectASO: respectaso `get_saved_keywords` and `get_rival_report` for the tracked countries; `search_keyword` reads for stores outside the tracker. Verify the daily re-read ran: RespectASO skipped three days in one month, so list `list_sessions` and note gaps.
3. Ratings per storefront (RSS or App Store Connect) into the ratings record; re-check the top-30 rivals' rating counts from `snapshots/top30-*.json`.
4. Funnel: `ASC_PROFILE=<analytics profile> python3 "$COPILOT_DIR/scripts/copilot.py" funnel --pull --store marketing` into `metrics/weekly.csv` (`week_start` is a Monday). Campaign downloads come from the `campaigns.csv` tokens in App Store Connect, App Analytics, Sources, Campaigns.
5. Top-50 board: per store, the count ranked, within the top 50 and within the top 10, computed from `metrics/ranks.csv`. Brand and own-metadata queries stay out of every count.
6. Read every targeted search in every changed store on the day before a release goes live (the baseline), then weekly. Record which changes are confounded.

## Judge

1. `python3 "$COPILOT_DIR/scripts/copilot.py" due` lists hypotheses whose window closed. `ledger.py report` gives A (live and what happened), B (movers), C (next).
2. No command writes a verdict. The agent writes it, against the evidence table in the copilot's `references/aso-loop.md`. A due hypothesis is judged this run or its missing evidence is named. No early peeks.
3. An adverse verdict names the exact fields to revert and the version that carries them. Verdict reasoning is required even for no-effect.
4. Promotional text changes: read the RespectASO store-change measurement 14 days after (`list_store_changes`).

## Ratings arithmetic

Ratings are the store-weighted cap. At 0 ratings, RespectASO simulations name ratings as the limit. One rating in a store where the blockers hold 0 to 4 ratings beats twenty ratings in a store where they hold hundreds or thousands. Set the target per store from the blockers' counts, smallest stores first. The rating prompt's placement is the owner's call (RULES.md rule 10).

## Done when

- `metrics/ranks.csv` and `metrics/weekly.csv` have this week's rows, or the missing source is named in STATE.md.
- Every due hypothesis has a verdict or a named evidence gap.
