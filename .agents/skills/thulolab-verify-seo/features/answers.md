# Answer audit

## Sub-features

- `check-answers.mjs --config` refuses a lost buyer prompt without a fix or a reason for that assistant, most of what the certificate refuses in `review.json` and `fixes.json`, and a discovery prompt that names the brand. Only the certificate refuses a repeat without a label and a review older than an answer,
- `--certify` writes `answer-audit.json` and issues its certificate,
- paid answers need their ledger, with one settled ask each,
- `--earlier` compares two certified audits and names an engine it cannot compare.

## How to get to it (user POV)

Fill a recorded audit as AEO.md says, then run its certify command. Read the result with `certify.mjs explain`.

## Driving it with verify.py

Run `verify.py answers`. In the log, `check-answers-config.test.mjs` drives the plan check and `seo-answer-certificates.test.mjs` and `seo-answer-gaps.test.mjs` drive the public commands on a made-up audit of 40 prompts. A fault in the audit is refused by the rule it breaks, before and after certification. Ledger faults are planted before it only, and a missing ledger, an unreadable review or another site exits 2 without a rule.

## Gotchas

Every answer in the tests is invented. Never copy a real capture into the repository.

A certificate does not say that the engine gave that answer. Somebody pasted or collected it.
