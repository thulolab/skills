# Handoff

For the senior agent who will write the implementation plan. Start here, then open [RECOMMENDATIONS.md](RECOMMENDATIONS.md).

**All 37 publications were read in full from their original pages.** Nothing was implemented, committed or pushed, and the plan and earlier research were not edited.

## What matters most

1. **The plan's scoring rule is sound.** Pass share per check, averaged equally, uses only what the owner has. The points-gained estimate matches how the Siteimprove screens behave.
2. **Google now reports AI clicks and impressions, and the plan does not use them.** Search Console has offered them to every property since 31 August 2026, and the API has a `generativeAi` scope with data from 18 May 2026. This is the largest gap.
3. **Plain text output is not what separates the design from Siteimprove's patents.** Two sibling grants outside the 37 have claims with no graphic and no role filter. Those claims need one score combined from SEO, accessibility and quality, and the plan has none. A lawyer should look before the pack ships.
4. **No search engine quality score here can be reproduced.** Each needs all queries, the web graph, user clicks or undisclosed constants. See [DATA-AVAILABILITY.md](DATA-AVAILABILITY.md).
5. **No patent says what to do when a check cannot run.** Suppressing the category score is the plan's own rule. Keep it.

## Corrections to the earlier research

- Siteimprove's 0.61875 is our arithmetic. The patent gives 0.495 and never divides by the weight total.
- Its page depth weights sit on the share of pages **with** broken links. Copied as printed, they reward faults.
- The edit distance example is 3/67 = 0.0448. The patent's 0.0375 is a miscount.
- US8682892B1 does not print the formula SCORING.md gives for it. US10055467B1 prints a different, usable one.
- US9691083B2 has no forecast method and no page types, and US10146876B2 has no score-to-rank model.
- EP4841478A1 claim 9 is cut off in the original, not in our copy. US12783591B1 is complete, with 26 sheets.

All 102 corrections are listed in [CONTRADICTIONS.md](CONTRADICTIONS.md).

## Methods the earlier research missed or underplayed

| Method | Use |
|---|---|
| Refusing to score when evidence is thin (US20140280011A1, US20200050707A1) | Supports the plan's suppressed scores |
| Counting many links from one owner once (US12737353B1) | A label for the link review |
| Checking quotes separately from copied text (US20250315609A1) | A step in the article review |
| Choosing an answer by the rating of its sources (DE212024000601U1) | Shows why "cited" and "used" differ |

## Assumptions with no support in the patents

- That any weight set is calibrated
- That a higher pass share leads to more traffic
- That the good, ok and bad link ratings match any search engine's view
- That a missing citation means a page was not used
- The 28, 35 and 180 day windows and the prompt counts, which are the plan's own choices

## What is still uncertain

- 248 points stay open because a document is silent, unclear or contradicts itself. More reading will not settle them. All are in [UNVERIFIED.md](UNVERIFIED.md).
- The ten extra grants were read from Google's text, claims only. Six are Siteimprove's.
- Legal status is what Google Patents shows. No patent office register was checked.
- The German record was read in German, without a certified translation.

## Completion

| Item | Found | Reviewed | Clear in the original | Printed unclearly |
|---|---:|---:|---:|---:|
| Publications | 37 | 37 | | |
| Pages | 1,066 | 1,066 | 1,062 | 4 |
| Claim entries | 852 | 852 | 851 | 1 |
| Drawing sheets | 471 | 471 | | |
| Figures and subfigures | 479 | 479 | 474 | 5 |
| Formulas and rules | 365 | 365 | 336 | 29 |

- **Examples:** 226 found. 89 match, 43 partly match, 19 do not match, and 75 print no number to check.
- **Algorithms:** 278 described across the 37 reports.
- **Second reading:** 1,975 rows by independent readers. 1,908 confirmed, 52 corrected and 15 left ambiguous. The corrections were checked and applied. It covers every formula, every example and every independent claim.
- **Text comparison:** no 200-character stretch of database text is missing from the originals, in any publication.
- **Issues logged:** 533, of which 248 stay open.

The second readers did not repeat every row. 306 claim entries, nearly all dependent claims, and 225 figure rows rest on one reading plus the machine text comparison, so a wrong character in a minor drawing label could remain.

## The repository check fails while this folder is here

`node scripts/check-skills.mjs` limits every file to 20,000 bytes, and several ledgers and generated tables are larger. The checker was not changed. Either move `research/` out of the repository or exclude it in the checker's `skippedDirs`.

## Reports

| File | Holds |
|---|---|
| [MANIFEST.md](MANIFEST.md) | Every publication, counts and source |
| [patents/](patents/) | One report for each publication |
| [ALGORITHMS.md](ALGORITHMS.md) | Formulas by topic, and an index |
| [FORMULA-CHECKS.md](FORMULA-CHECKS.md) | Recalculated examples |
| [DATA-AVAILABILITY.md](DATA-AVAILABILITY.md) | What an owner can measure |
| [CLAIM-MAPPING.md](CLAIM-MAPPING.md) | Planned features against claims |
| [CONTRADICTIONS.md](CONTRADICTIONS.md) | Conflicts and corrections |
| [CROSS-PATENT-SYNTHESIS.md](CROSS-PATENT-SYNTHESIS.md) | Twenty topics compared |
| [RECOMMENDATIONS.md](RECOMMENDATIONS.md) | Changes, exclusions and tests |
| [UNVERIFIED.md](UNVERIFIED.md) | Every open item |
| [CLAIMS.csv](CLAIMS.csv), [FIGURES.csv](FIGURES.csv), [VERIFICATION.csv](VERIFICATION.csv) | Row by row records |
| [PROGRESS.md](PROGRESS.md) | How to rerun the checks |
