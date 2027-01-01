---
name: thulolab-verify-seo-formal
description: "Machine-checked proofs behind certified thulolab-seo outputs. Use when changing opportunities.py, certify.mjs, anything under scripts/assurance or verification/seo, a threshold those rules use, or when a proof, mutant or drift check fails."
---

# Prove the SEO rules

An output such as the opportunity list is accepted by a small checker that ships with the skill. Dafny proves that the checker accepts exactly the outputs the rules allow. Run from the repo root with Node 22 or newer.

```sh
node scripts/prove-seo.mjs setup
node scripts/prove-seo.mjs all
node scripts/prove-seo.mjs mutations
node --test scripts/tests/seo-*.test.mjs
```

`setup` downloads the pinned Dafny (about 55 MB, MIT, checksum in `verification/seo/tools.lock.json`) into `.scratch/tools`. Ask the user before the first download. Use this archive and not Homebrew: that formula is deprecated, and the archive carries its own runtime.

## What is proved

`verification/seo/registry/<area>.json` is the record for each area: every property with its promise and lemmas, the code it covers, the SHA-256 and commit last confirmed, and its assumptions. Read it first.

| Area | Harm if it breaks | Scope | Left out |
|---|---|---|---|
| `opportunities` | a page that earns clicks gets a new title, or a page silently leaves the list | any number of pages, any whole counts, any decimal position | reading CSV and JSON, whether Google's numbers are right, the order of pages that tie, whether the advice helps |

What we trust without proof is in [ASSUMPTIONS.md](ASSUMPTIONS.md).

## Read the result

- **`verified, 0 errors`, then `shipped checker matches`**: the proof holds and the installed checker came from it.
- **`proof failed`**: Dafny names the lemma. Ask whether the rule was meant to change. If not, the edit is the bug. Keep the lemma.
- **`changed since commit`**: covered code moved. Read its diff against `Policy.dfy`. Record the new SHA-256 and commit in the registry only when they still agree.
- **`shipped checker differs`**: run `node scripts/prove-seo.mjs generate`. Never edit `scripts/assurance/kernel` or `manifest.json` by hand.
- **`MISSED`**: a planted fault got through. Strengthen the lemma.
- **A correspondence test fails**: the real script and the proved rule disagree. Replay that CSV by hand, then decide which one is wrong.

Report a product bug separately, with the input that shows it. Fix it in its own branch, apart from proof upkeep.

## Change a rule on purpose

1. Change `specifications/<area>/Policy.dfy`, the lemma that states the promise, and the script.
2. Raise `specification.version` in the registry. Old certificates turn stale, as they should.
3. Keep one mutant for each rule in `mutations/<area>.json`, with the lemma that must catch it.
4. Run `generate`, then all four commands above.

Use `maintain-formal-verification-skill` after a refactor of covered code and every four weeks.
