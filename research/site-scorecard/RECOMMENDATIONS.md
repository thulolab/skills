# Recommendations

For the agent that will write the final plan. Nothing here has been built, and the plan was not edited.

## Keep

The plan's main decisions hold up against the originals.

- No combined score, no predicted rank and no traffic promise
- Equal weight for each check, with pass share over eligible pages
- Gains recomputed for a whole batch, never added up
- Branded, other and unclassified shown apart, with coverage
- Reviewed links shown over sampled links
- Retrieved, cited, named and recommended kept apart
- A task closes only after a rerun passes. US20130046584A1 [0081] and [0097] let a person close one by hand, so this is also our own rule
- A crash or missing check suppresses the category score. **No patent gives a rule here, so this is our own choice and a good one**

## Change

Ordered by how much each matters. Section numbers are the plan's.

| # | Change | Why | Evidence |
|---:|---|---|---|
| 1 | Add Google AI clicks and impressions as their own line (section 5) | Google has offered them to every property since 31 August 2026, once a property has enough impressions. The plan reaches Google AI only through pasted answers. The overall Search totals already include these, so show them as "of which" and never add them | [Google's report](https://support.google.com/webmasters/answer/16984139), [API `scope`](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) |
| 2 | Treat zeros in that export as suspect (sections 2 and 5) | The download turns "not available" into zero, which breaks the plan's own rule that unknown is null. Prefer the API, or flag zero rows on CSV import | Same report, export note |
| 3 | Fix the sample report's `retrieved 14/40` (section 1) | Section 7 already says to divide by observable answers only. The sample shows the full 40 for all four measures. Something like `retrieved 14/22, 18 unknown` would match | US12189697B2 FIGS. 2 to 5 show results passing to the model unseen |
| 4 | Say why the design differs from the Siteimprove grants | Plain text is not the main difference. Having no combined score is. Keep that, and add no filter by role | [CLAIM-MAPPING.md](CLAIM-MAPPING.md) |
| 5 | Record the start date of `brandedClassification` | It starts on 21 February 2026 and needs a top-level property with enough volume. An older comparison window has no data, which is not zero | API page |
| 6 | Check quotes against their source in the article review | A quote should match word for word. A copied-text check would flag that same quote unless it is exempt | US20250315609A1 [0125], [0126] |
| 7 | Replace the "Evidence limits" paragraph | It says labels and symbols could not be verified exactly. They now are, apart from the rows in [UNVERIFIED.md](UNVERIFIED.md) | [VERIFICATION.csv](VERIFICATION.csv) |

## Correct in the earlier research

| Statement | Problem |
|---|---|
| SCORING.md: 3 edits over 80 characters = 0.0375 | The patent's own example has 67 letters. The answer is 0.0448 |
| SCORING.md: scores map to T + (I - T) × M | Quietly repairs US8682892B1, whose printed formula says something else. Cite US10055467B1 instead |
| SCORING.md: US9691083 groups by page type and evaluates scenarios | It does neither |
| SCORING.md: US12783591B1 varies choice probabilities | It contains no choice model |
| PATENT-REVIEW.md: US8442984B1 claims 10 and 11 describe regression | They claim a support vector machine |
| PATENT-REVIEW.md: US10146876B2 shows a score-to-rank model | It shows two flowcharts and a scatter plot |

All of them are listed in [CONTRADICTIONS.md](CONTRADICTIONS.md).

## Do not build

| Idea | Reason |
|---|---|
| Site quality ratio from branded queries | Needs every query, can pass 1, and changes with site size |
| Dwell time or repeat click score | Needs search logs. Analytics time is a different quantity |
| Link authority, trust or toxicity score | Needs the web graph. The one published screen is broken |
| Phrase or quality model | Needs quality scores from many sites |
| Traffic curve | Constants undisclosed and direction contradictory |
| Information gain score | Defined for one user, with no formula |
| Confidence intervals on prompts or links | Neither is a random sample |
| Siteimprove weights | Uncalibrated, and the patent prints conflicting sets |

## Tests to add

These come from faults found in the patents. Inputs are invented.

| Test | Expect |
|---|---|
| Three checks pass 90%, 50% and one could not run | Category score suppressed. Not 0, not the mean of two |
| Weights or check counts do not add up | Registry test fails |
| One more page fails any check | The score never rises. Siteimprove FIG. 16 prints a failing share beside passing shares, which breaks this |
| A fix clears one of two faults on a page | Gain 0 alone. The gain appears only when both clear |
| Generative AI CSV row with a zero | Marked "zero or not available", never a measured zero |
| Property without branded data | Falls back to the alias list or shows unknown. Never zero |
| One domain linking only from a footer | Counted once, marked as template placement |
| Answer uses page text and shows no link | Named or unknown. Never "not used" |
| Quoted sentence identical to its source | Passes quote accuracy. Not flagged as copying |
| Ratio with a zero denominator | N/A |

## Decisions for the user

1. **Should Google AI impressions join the headline report?** Recommended: yes, as counts beside the recorded prompts. For example, a site could earn 4,000 AI Overview impressions in a month while a 40-prompt sample finds it cited twice.
2. **Should a lawyer look at the Siteimprove siblings before release?** Recommended: yes. The pack is public, and the two grants are listed as active.
3. **Should this research stay in the repository?** See the note on the repository check in [HANDOFF.md](HANDOFF.md).
