# Paid answers and their limits

## Sub-features

- `scorecard.mjs refresh` asks Claude only inside `budgets`, and only after the owner allowed the overrun,
- a stored answer is never bought again in the same audit. A cut one is, when `retries` allows it,
- an ask whose bill is unknown keeps its full hold, and `budget` exits 1 until the owner settles it,
- a `spending` certificate covers what was charged, held and left open.

## How to get to it (user POV)

Set `budgets` and `answers` with the engine `claude`, write `prompts.md`, and run `scorecard.mjs refresh`, then `budget`, as [Paid asks](../../../../skills/growth/thulolab-seo/SCORECARD.md#paid-asks) says.

## Driving it with verify.py

Run `verify.py paid`. It needs the site packages. `SCORECARD_CLAUDE` names `scripts/played-claude.mjs`, which writes down each call and answers with a fixed text and cost. The journey counts those calls: none before the yes, three under a limit of three, none on a second run. Then one answer is cut off. `open.txt` holds the refusal. The other faults are an open ask settled without saying where the bill was read, and a statement with another sum.

## Gotchas

Nothing is paid and the real `claude` is not on the path. That also means the real stream format is not tested here. An amount typed wrong into the ledger itself is not seen, because the ledger is the input of the certificate.
