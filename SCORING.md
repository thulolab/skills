# Site scorecard | Scoring decisions and patent review

Companion to [the release plan](SITE-SCORECARD-PLAN.md). The measures below are house rules. Patent examples describe possible systems. They do not establish which methods a search engine deploys or supply calibrated weights for this site.

## Evidence and scope

See the [publication ledger](PATENT-REVIEW.md) for all 37 records, claim groups, drawing counts, methods, exclusions and review limitations. The research informs which inputs to keep separate. The following formulas are house choices unless explicitly attributed. Historical comparisons use unrounded values.

## Decisions from the original six

### 1. Technical and content

[Siteimprove application US20200394200A1](https://patents.google.com/patent/US20200394200A1/en) and [grant US10970294B2](https://patents.google.com/patent/US10970294B2/en), description of Figures 2 to 9 and 16 to 17. The method builds a hierarchy from Boolean or proportional inputs. Figure 7 combines content, external and technical components. Its example gives 0.9 × 0.3 + 0.3 × 0.2 + 0.55 × 0.3 = 0.495. The weights sum to 0.8. Normalizing gives 0.61875, a different result. The description also illustrates improvement per issue. The grant's independent claims 1, 7, 11 and 18 include display or role controls. Keep the product plain text for usability. Seek legal advice for any clearance decision.

**Adopt** eligible-page proportions and exact improvement estimates. Fix the set of scoring units in a versioned registry. A unit is one independently remediable condition with one eligibility predicate. Split mixed conditions explicitly. A rename or duplicate diagnostic must not add weight. Show site-wide Boolean failures in triage even when both page scores are perfect.

For a complete category with K applicable units, let Eᵢ be the eligible URL set and Fᵢ the subset failing unit i, including known debt. Exclude empty Eᵢ. Use full precision until rendering.

- Unit pass rate = 100 × (1 - |Fᵢ| / |Eᵢ|).
- Category = sum of unit pass rates / K. Zero K gives N/A.
- Estimated improvement in percentage points = (100 / K) × sum over units of (fully cleared URLs in Fᵢ / |Eᵢ|). Hold eligibility and other findings fixed. A URL with a remaining failure for that unit contributes zero. A batch uses the union of cleared failures, followed by recomputation. Suppress the estimate when the effect is uncertain or eligibility changes.
- Also show distinct affected URLs / distinct eligible URLs. Exposure, compliance and potential improvement answer different questions. Priority follows severity and real exposure.

**Same-site comparison.** Suppose 10 of 40 pages fail A and 5 of 10 articles fail B, all five also failing A. Equal unit weights give 62.5%. Pooling checks gives 35/50 = 70%. Counting fully clean URLs gives 30/40 = 75%. Use 62.5% to keep the article check visible. Display 10 affected URLs. Clearing A adds 12.5 points and clearing B adds 25. Clearing both gives 100%. A split that changes the unit registry starts a new comparison series.

### 2. Brand demand

[US9031929B1](https://patents.google.com/patent/US9031929B1/en), Figures 2 and 3, and related [US9760641B1](https://patents.google.com/patent/US9760641B1/en). One example uses S distinct queries referring to a site and U distinct queries associated with the site through selections. Variants include S/U and max(L, S - T) / (B + Uⁿ), with a floor, threshold, offset and exponent. Another uses selection counts. For S = 20, U = 100, the simple ratio is 0.2. Claim 1 of US9031929B1 specifies threshold subtraction, a fractional exponent between zero and one, or both. With illustrative L = 0, T = 5, B = 10 and n = 0.5 the adjusted ratio is 15/20 = 0.75. The numerator and denominator need not be nested. This ratio need not be a share. Neither is identifiable from the site's click totals.

**Adopt** branded and other clicks and impressions separately. For compatible totals T, branded B and other O, residual = T - B - O. A negative result invalidates the split. Share = B / (B + O), coverage = (B + O) / T. Zero denominators give N/A. If available, show distinct visible branded query strings and total visible strings as descriptive counts in detail. Keep those counts separate from aggregate classification. Never infer hidden queries.

**Test** 120/600 = 20% versus 150/1,500 = 10% classified share. Branded clicks rose 25%. With 1,620 total current clicks the residual is 120 and coverage is 92.6%. A single query generating 150 clicks still counts once in a visible-query table.

### 3. Link evidence

[US9002832B1](https://patents.google.com/patent/US9002832B1/en), Figures 2 and 3. The method can remove boilerplate and diversify referring resources before grouping by quality. One ratio is (wV + G) / (wV + G + B) for vital, good and bad resources. With 1 vital, 3 good, 6 bad and w = 5, the result is 8/14 = 57.1%. Claim 22 gives that denominator. Claim 3 divides the weighted sum by the raw total instead, giving 8/10 = 80% for these inputs and potentially exceeding one for other inputs. With equal weight the same groups give 4/10 = 40%. The input ratings and graph are unavailable. An owner's good, ok and bad labels have different meanings.

**Adopt** separate sampled-domain coverage and reviewed composition. Record link placement as editorial, boilerplate, mixed or unknown only with page evidence. Keep observed domains even when boilerplate. Deduplicate repeated placements for the domain count. A bad inbound rating alone never triggers a penalty, disavowal or site defect.

**Test** 8 good, 1 ok, 1 bad, 2 expired and 34 never reviewed give 8/10 good among current reviews and 10/46 coverage. Display 36 without a current rating, including 2 expired. Show newly changed ratings separately from changes in the sample.

### 4. Methods requiring unavailable data

- [US9195944B1](https://patents.google.com/patent/US9195944B1/en), Figure 2. Visit durations may be capped, filtered, adjusted by resource type and aggregated by a central statistic. With durations of 5, 20 and 200 seconds the median is 20 and the mean is 75. The site's analytics cannot reconstruct search-return sessions. Exclude this score.
- [US20140280011A1](https://patents.google.com/patent/US20140280011A1/en) and [US9767157B2](https://patents.google.com/patent/US9767157B2/en), Figures 2 and 3. Count pages containing a phrase divided by pages on a site. Bucket sites by frequency, derive bucket scores from previously rated sites, aggregate across phrases and optionally smooth concentrated weights toward a neutral score. Four of ten pages gives 0.4 frequency. It supplies no quality label without the training population. Keep repeated-template checks separate.

## Related methods in the archive

| Publication | Method and decision |
|---|---|
| [US8682892B1](https://patents.google.com/patent/US8682892B1/en), [US9684697B1](https://patents.google.com/patent/US9684697B1/en), [US10055467B1](https://patents.google.com/patent/US10055467B1/en) | Group adjustments can depend on independent links relative to reference queries or repeat clicks divided by unique clicks, with thresholds and smoothing. The initial ranking scores, independence graph and user histories are missing. Keep links and demand separate. |
| [US8442984B1](https://patents.google.com/patent/US8442984B1/en), [US20200050707A1](https://patents.google.com/patent/US20200050707A1/en) | Learn from human ratings and signals or compare site representations with high and low quality groups. No labeled cross-site training set. Never fit a quality model from a single property. |
| [US20230350956A1](https://patents.google.com/patent/US20230350956A1/en) | Propagate high reliability from incoming sources and low reliability from outgoing destinations using weighted edges and seeds. Keep incoming review and outgoing citation checks separate. Surface confirmed outgoing issues with their source page. |
| [US7533092B2](https://patents.google.com/patent/US7533092B2/en), [US20120117061A1](https://patents.google.com/patent/US20120117061A1/en) | Yahoo estimates artificial link mass using graph importance and trust. Microsoft estimates user expertise. Neither can be measured by counting observed domains. |
| [US11354342B2](https://patents.google.com/patent/US11354342B2/en), [US20240338396A1](https://patents.google.com/patent/US20240338396A1/en) | Estimate additional information conditional on previously seen documents. For an article investigation, record the comparison pages and a specific original fact, test or example. Leave unreviewed pages unknown. |
| [DE212024000601U1](https://patents.google.com/patent/DE212024000601U1/en), [US20260390542A1](https://patents.google.com/patent/US20260390542A1/en), [US12792646B1](https://patents.google.com/patent/US12792646B1/en) | Candidate selection, source attribution and response modification are separate decisions. Track observable retrieval, citation, naming and recommendation independently. A citation cannot establish the engine's entire retrieval set. |
| [US12536233B1](https://patents.google.com/patent/US12536233B1/en), [EP4841478A1](https://patents.google.com/patent/EP4841478A1/en) | A landing-page threshold can trigger generated alternatives. URL representations can match account groups to destinations. Neither supplies an organic site score. |
| [US20250315609A1](https://patents.google.com/patent/US20250315609A1/en), [US20260119564A1](https://patents.google.com/patent/US20260119564A1/en) | Candidate news drafts and thematic result grouping. Keep topic breakdowns descriptive. |
| [US12737353B1](https://patents.google.com/patent/US12737353B1/en), [US12783591B1](https://patents.google.com/patent/US12783591B1/en), [US20230394086A1](https://patents.google.com/patent/US20230394086A1/en) | Broad evolving search systems and emoji retrieval. No transferable site measure identified in the screening. |

## Additional references

| Publication | Evidence and decision |
|---|---|
| [US11714871B2](https://patents.google.com/patent/US11714871B2/en) | Yandex adjusts raw quality relative to a traffic-conditioned reference. Show observed sample sizes and matched cohorts. No invented reference curve. |
| [US20130046584A1](https://patents.google.com/patent/US20130046584A1/en), [US9691083](https://patents.justia.com/patent/9691083) | BrightEdge groups metrics by page type and evaluates scenarios. Show type-level results and deterministic compliance gains. No promised traffic gains. |
| [US10146876B2](https://patents.google.com/patent/US10146876B2/en), [US12174903B1](https://patents.google.com/patent/US12174903B1) | Competitor-based ranking predictions and journalism-specific factors need inputs outside the gate. Route title/body disagreement to editorial review. |
| [US12189697B2](https://patents.google.com/patent/US12189697B2/en), [US12298986](https://patents.justia.com/patent/12298986) | Grounding with additional context and entity-based result ordering. Preserve the prompt and evidence. Avoid inferring why a source ranked. |
| [US11720576](https://patents.justia.com/patent/11720576), [US7562304B2](https://patents.google.com/patent/US7562304B2/en) | The first concerns game selection followed by play. The second concerns reputation warnings during user interactions. Exclude both. |


## How to measure change without crediting missing data

Use the same membership key for a site, unit and stable build route in both builds. Maintain a separate key for the exact observed finding. A URL passes a unit only when all its findings clear.

1. Report the complete current score with its coverage. Report the earlier score with its own coverage.
2. For each unchanged unit intersect eligible URLs across builds. Remove empty intersections from both comparison denominators. On the remaining units calculate both scores with these fixed sets. If none remain, suppress the change.
3. Count failed to passed and passed to failed transitions separately. Show entrants, departures and eligibility changes by unit. A failed or missing observation is never a pass. An unverified redirect cannot transfer a repair.
4. Show the matched delta beside the current score only with an explicit matched label. If units or policy changed, start a new headline series. Use page type as a drill-down and compare only stable type membership within a type.

**Test** A has 8 passes in 10. Two failing pages disappear. The next snapshot shows 8/8. The raw difference is +20 points, the matched difference is zero, two URLs departed and no defect was resolved. If only a broken link was removed from a page containing two broken links, link instances improve while the page still fails. Keep both counts visible.

**Exposure** A defect affects /a and /b. Previous clicks are 100 and 0. Current clicks are 0 and 90. Use max(100, 90) = 100 for ordering, never 190. If rows are absent rather than measured zeroes, use reach for the tier. Search CTR = property clicks / property impressions. For 1,620 / 84,000 display 1.93%. Aggregate counts before dividing. Avoid a mean of page CTRs.

**AI audit** Use the planned primary prompt IDs for coverage. For each measure count only observable primary outcomes. Compute matched change from IDs observable in both audits and list gained, lost and unchanged IDs. Example: 3 of 4 cited, then 3 of 3 when the uncited answer disappears. Coverage falls to 3/4 and matched change is zero. For each repeated prompt and measure, report how many extra observable answers agree with the primary. Missing primaries cannot be replaced with the best repeat. A cited page can fail to support a specific claim. Count cited answers once and record supported, contradicted, insufficient and unchecked assertions separately. Never pool assertion counts with prompt counts.

## Algorithm details that affect the decision

Use the publication numbers in the [ledger](PATENT-REVIEW.md) to locate the original diagrams and claims. These examples are research notes, outside the production formulas.

- **Group adjustment.** US8682892B1 claim 21 uses independent links / reference queries. Claim 22 partitions by reference counts. A middle-band example maps initial score I to T + (I - T) × M above threshold T. Higher scores can receive a smoothed factor. US10055467B1 Figure 6 bypasses modification in certain branches. Neither the base score nor the search engine's grouping is observable.
- **Behavior.** US9684697B1 claims 5 to 16 use repeat / unique clicks and direct / search visits. One variant caps a weighted blend of two sigmoid outputs at one. Another adds a surface function of duration and max(s - a, 0) × b / qᶜ for reference count s and unique clicked queries q. A Search Console export lacks session identity and the response curves.
- **Graph trust.** US20230350956A1 Figures 6 and 7 describe a weighted average of incoming source reliability for high trust and outgoing destination unreliability for low trust. Seeds and iterative propagation matter. With weights 2 and 1 and inputs 0.9 and 0.3 the first average is 0.7. No score is implied for the reverse direction. US7533092B2 equation 6 estimates effective mass as n × (popularity - trust) / (c × (1 - c)) under a simple farm model with small leakage. The full graph, trusted seeds and propagation parameter are missing.
- **Calibration.** US11714871B2 claims 3 to 5 and 12 to 14 fit a logarithmic reference a × log(bx + c), then use a separate offset adjustment involving dispersion and visitor behavior. US8442984B1 learns from rated examples. US20200050707A1 permits a third, unclassified outcome based on distances to two composites. None supplies a calibrated prior for one site's sample.
- **Editorial evidence.** US11354342B2 and US20240338396A1 condition gain on earlier content. US20260390542A1 describes normalized edit distance, including 3 substitutions over 80 characters = 0.0375. That can match text without validating truth. US12792646B1 selects modification rules by request. US20250315609A1 separates factual grounding, attribution and verbatim overlap. US12174903B1 claim 1 combines principle-specific outputs through a trained tree ensemble. Avoid scoring prose by string overlap.
- **Generation and retrieval.** DE212024000601U1 separates candidate selection from reward learning. US12189697B2 permits filtering retrieved passages by relevance before context selection. EP4841478A1 describes candidate similarity by dot product, cosine, Jaccard or distance. US20260119564A1 includes choosing a description near a cluster centroid. These require hidden candidates or task-specific representations.
- **Other objectives.** US20230394086A1 combines emoji, other and translated text matches as aE + bO + cT. US12298986B2 discusses entity co-occurrence and implicit modifiers. US11720576B1 describes Wilson scoring and scaling similarity to the history range. US12737353B1 uses proximity, content and trends. US12783591B1 varies keyword match and choice probabilities. US7562304B2 discusses averaging connected reputations. These populations differ from hand-selected prompts and reviewed domains. Do not attach statistical confidence to a convenience sample.
- **Business outcomes.** US20130046584A1 groups pages by type. US9691083B2 relates search reference performance to effort and value. US10146876B2 relates weighted category changes to rankings and competitor data. US12536233B1 permits multiple landing-page signals. Only the deterministic compliance calculation has known local inputs.
