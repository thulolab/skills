# Answer audit

## Sub-features

- `check-answers.mjs --config` refuses a lost buyer prompt without a fix or a reason for that assistant, whatever else the certificate refuses in `review.json` and `fixes.json`, and a discovery prompt that names the brand,
- `--certify` writes `answer-audit.json` and issues its certificate,
- paid answers need their ledger, with one settled ask each,
- `--earlier` compares two certified audits and names an engine it cannot compare.

## How to get to it (user POV)

Fill a recorded audit as AEO.md says, then run its certify command. Read the result with `certify.mjs explain`.

## Driving it with verify.py

Run the helper. In the log, `check-answers-config.test.mjs` drives the plan check and `seo-answer-certificates.test.mjs` drives the public commands on a made-up audit of 40 prompts. Each fault is refused by the rule it breaks, before and after certification.

## Gotchas

Every answer in the tests is invented. Never copy a real capture into the repository.

A certificate does not say that the engine gave that answer. Somebody pasted or collected it.
