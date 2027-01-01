# Seasonal keyword selection

## Sub-features

Screen a Trends export and replay the selected month and series during article verification. Screen a Search Console export for title tests and certify the list.

## How to get to it (user POV)

Follow FORECAST.md, export a comparison, run next-month.py and save the decision in the search record. For a title experiment follow GUERRILLA.md, then certify the list as ASSURANCE.md says before anyone acts on it.

## Driving it with verify.py

Run the helper. Inspect "January uses prior Decembers", weekly and invalid export tests, then "an article needs an editing decision". Require a recurring rise to pass, a one-time spike to return `hold` with exit 0 and fail at article verification and a mismatched target month to fail. Verify that a current-month spike does not change any result.

## Gotchas

Evergreen decisions require evidence and a check or access gap, without a seasonal target or series. The tests use artificial comparison charts. They cannot establish live Trends access, geographic fit or a ranking prediction.

For a title experiment, check "protect titles with clicks" and "a title experiment requires a matching baseline" in the log. The public gate must accept an eligible page and reject an otherwise identical page with one click. A filtered export cannot prove property-wide eligibility. The article gate replays the exports and never asks for a certificate, so check that separately. `seo-opportunities-certificate.test.mjs` plants wrong classes, dropped pages, stale files and a changed checker. For the proof behind it use [the formal skill](../../thulolab-verify-seo-formal/SKILL.md).
