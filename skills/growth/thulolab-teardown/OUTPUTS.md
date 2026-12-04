# Teardown outputs

All files live in the folder chosen at intake. Plain words, no em or en dashes, a date on every file. The raw subagent reports are copied into `raw/` so every claim can be traced; REA Evidence IDs point into the bundle in `/tmp`, which stays out of the repo with the pseudocode.

## README.md

- One line: what the rival is, which version was read, the date, and the research-only line.
- A table of the files and what each holds.
- **The answers in five lines**: core mechanism, money, funnel, retention, our biggest gaps. Rewrite these last, so they match the files.
- Open device tests and open decisions.
- **Misses**: one dated line per miss in this run, each naming the step it would change.

## content-map.md

Each row: what the rival does, how (API, data, screen), evidence label.

1. **Core mechanism**: how the rival does what it is bought for, per surface and platform; the modes and limits a user can set; what its main screens show.
2. **Money**: live listing prices with the date read; product ladder from the binary; paywall vendor; placements; offers and plans.
3. **Funnel**: onboarding screen by screen in order, with where the offer appears.
4. **Retention**: every loop with its trigger and cadence.
5. **Stack**: frameworks, SDKs with their jobs, backend surface, localizations.
6. **Assets and algorithms**: bundled data (record counts, one sample), on-device logic, art described in words.

## gap-map.md

1. **Framing**: how the rival speaks versus our glossary, with two concrete examples pulling opposite ways.
2. One table per content map section: Rival, Us today, Verdict (Close, Reframe, Skip), Why.
3. **One-on-one comparison** as the last section: a row per dimension (core mechanism, price, funnel, retention, privacy, voice, platforms), the rival, us, and who leads.

## plan.md

1. **Decisions**: each with the options, recommendation first, and the owner's answer and date once given.
2. **Scope**: per platform, launch, next or later, with the limit that decides it.
3. **P0, P1, P2** tables: item, why (gap row and rival evidence), build notes, skill.
4. **Glossary clashes** and how each was settled.
5. **Do not copy**.
6. **Verification**: per `thulolab-verify`, plus the device tests from step 4.
