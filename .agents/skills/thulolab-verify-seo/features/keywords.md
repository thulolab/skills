# Seasonal keyword selection

## Sub-features

Screen a Trends export and replay the selected month and series during article verification. Screen a Search Console export for title tests and certify the list.

## How to get to it (user POV)

Follow FORECAST.md, export a comparison, run next-month.py, certify the outlook and save the decision in the search record. For a title experiment follow GUERRILLA.md, certify the list as ASSURANCE.md says, then the experiment.

## Driving it with verify.py

Run `verify.py keywords`. It certifies a list of pages, a season that comes back and a title test. It plants a changed number, an outlook for another month and a title test on a list nobody certified.

For the tests behind it, inspect "January uses prior Decembers", weekly and invalid export tests, then "a seasonal claim needs a certified outlook". Require a recurring rise to pass, a one-time spike to return `hold` with exit 0 and fail at article verification and a mismatched target month to fail. A series that lacks readings in one of the three years is `insufficient`. Verify that a current-month spike does not change any result.

## Gotchas

Evergreen decisions require evidence and a dated check from the last 30 days or an access gap, without a seasonal target or series. The tests use artificial comparison charts. They cannot establish live Trends access, geographic fit or a ranking prediction.

For a title experiment, follow GUERRILLA.md. Check "protect titles with clicks" and "a title experiment requires a matching baseline" in the log. The public gate must accept an eligible page with a certified experiment folder and reject an otherwise identical page with one click. A filtered export cannot prove property-wide eligibility.
