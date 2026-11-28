# Phase 3: Keyword basket, listing rules, hypotheses

Reads: Phase 2 snapshots, `marketing/LISTING-RULES.md`. Writes: `marketing/keywords/`, `metrics/ranks.csv`, `drafts/<version>/`, `hypotheses/`.

## Steps

1. Basket files. For each store write `keywords/<cc>-targets-<version>.txt`: one search per line, only phrases with an autocomplete or Apple top-500 proof. Keep the proof's source and date in the matching snapshot.
2. Baseline read. Use the Skill tool with `ios-aso-copilot` (if installed) and run its rank ledger: `python3 "$COPILOT_DIR/scripts/ledger.py" refresh [--markets br,mx]` reads every basket term in every store through the iTunes Search API at depth 200 and appends rows to `metrics/ranks.csv`. Apple allows about 20 searches a minute per machine and sometimes answers 403 to a machine. RespectASO's web-page fallback marks those rows with a `rank_source` tag. Never run two refreshes at once.
3. Apply LISTING-RULES.md. A word needs four dated facts before it enters a field: demand, competition, current rank, fit. Seasonal words go in the keyword field and In-App Events. Write the evidence per word in `drafts/<version>/RECOMMENDATIONS.md` with a "rejected" list and the reason for each rejection.
4. Check every store that reads the listing. A store reads several locales, so a keyword cut decided from one store's data can cost ranks in another. Example from one app: Mexico and Brazil read the en-US listing, and the US store was observed ranking the app on its es-MX and pt-BR listings (control phrases stayed beyond depth). Run control phrases before trusting a cross-locale claim. Whether the keyword field itself, and not just the name or description, is indexed across locales is unproven.
5. Formability check before blaming indexing. Test whether the live fields already form the phrase word by word. One app claimed an indexing problem for 95 phrases and found 82 already formable, so the gap was ranking strength.
6. Word-level analysis. Group the live ranks by token family to see which words carry ranks and which pair into low-difficulty phrases. Tools: respectaso `simulate_metadata`, `validate_metadata`, `extract_keywords`, `suggest_rival_keywords`, `get_saved_keywords`. Readiness scores that come out identical for every variant (because ratings are 0) carry no evidence; use per-phrase opportunity instead.
7. Re-score native phrases. Non-English researcher runs scored English keywords against local storefronts once. Re-score every native phrase with `search_keyword` and Apple autocomplete before trusting a recommended title.

## Hypotheses

One file per store change: `hypotheses/H<NNN>-<slug>.md` from `hypotheses/TEMPLATE.md`. Channel experiments use `C<NNN>-<channel>-<slug>.md` under the copilot's schema. Ids are monotonic and never reused.

| Field | Rule |
|---|---|
| `id` | H001 onward |
| `markets` | exact storefront codes the change reaches; empty means it can never be judged |
| `queries` | semicolon separated fixed basket, required when `primary_signal` is `rank` |
| `status` | idea, draft, queued, staged, live, judged, abandoned |
| `phase_at_start` | P2-cold (no volume yet) or P3-measure |
| `change` | what changes; one variable when phase is P3-measure |
| `mechanism` | the causal story |
| `prediction` | a number and a date |
| `kill_criterion` | the result that counts as failure |
| `kill_criterion_written` | a date that precedes `went_live` |
| `went_live` | the day the change is publicly visible, not the day it was submitted |
| `window_days` | default 21 for a keyword change; state the reason for any other value |
| `primary_signal` | rank in P2-cold, funnel in P3-measure |
| `verdict` | worked, no-effect, adverse, withheld; empty until judged |
| `confounds` | concurrent release, seasonal peak, competitor activity; an empty list when none |

Refuse a hypothesis missing `change`, `mechanism`, `prediction` or `kill_criterion`. Write it before the change goes live. Amendments are dated; never backdate. Search `hypotheses/` for a settled `no-effect` or `adverse` verdict on the same change before drafting; cite it and say what changed since. To isolate one change, change one store and keep a comparable store unchanged; log it when a later decision ends the control.

## Done when

- Every targeted store has a basket file and a baseline read dated the day before release.
- Every word in a draft field has its four facts in RECOMMENDATIONS.md.
- Each store change has a hypothesis file with `kill_criterion_written` earlier than `went_live`.
