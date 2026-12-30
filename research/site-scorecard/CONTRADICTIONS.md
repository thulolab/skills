# Contradictions

Places where a publication disagrees with itself, where an application and its grant differ, and where the earlier research was wrong.

## Known questions, answered

| Question | Answer |
|---|---|
| Siteimprove FIG. 7 weights total 0.8 | Confirmed on the page in both publications. The text allows it. Neither publication normalizes. |
| FIG. 17D mobile 0.15 or 0.20 | The drawing prints 0.15 and the text 20 percent. The screen examples fit 0.20. Unresolved in the document. |
| Boolean or proportional checks | Both are described and used in the same tree. No claim in the two publications recites either. |
| Checks that could not run | No rule in either publication. |
| Do the Siteimprove claims all need a graphic? | No. Grant claims 11 and 18, and application claims 44 and 48, need editor and developer filters and no score display. |
| US9002832B1 denominators | Claims 3, 10 and 17 divide by the raw total. Claims 22 to 24 divide by the weighted total. Claim 23 depends on claim 9, so it also needs a demotion. |
| US9684697B1 curves | Shape and coefficients are not disclosed. Example base values run from 0.05 to 0.5. |
| US7533092B2 equations | Eqns 3 and 4 depend on the farm shape. Eqn 6 is derived for the simple farm, then applied to every page. |
| US11714871B2 claims 5 and 14 | Claim 5 has an unmatched parenthesis and is not a valid expression. Claim 14 matches the description. |
| US11714871B2 direction | Claims 9 and 18 pull scores to the curve. The description and Function 2, with a below 1, push them away. |
| US11720576B1 Wilson formula | Named twice, never printed, never claimed. |
| US12298986B2 measures | Eqn 1 is a conditional probability and Eqn 2 is Jaccard. Both are description only. |
| US12174903B1 ensemble | Training is described. Calibration, thresholds and user weights are not. |
| US20230350956A1 claim 3 | Two different claims carry the number 3. The second depends on claim 2. The later grant was not checked against its pages. |
| EP4841478A1 claim 9 | It stops after "operations comprising" on the original page. Nothing is missing from our copy. |
| US12783591B1 sheets | All 26 are present. |

## Disagreements inside each publication

<!-- table:contradictions -->

- [Contradictions, rows 1 to 99](tables/contradictions.001-of-002.md)
- [Contradictions, rows 100 to 106](tables/contradictions.002-of-002.md)

<!-- end:contradictions -->

## Applications and grants

| Pair | Same description? | What changed in the claims |
|---|---|---|
| US20200394200A1 and US10970294B2 | Yes, apart from spacing and dash characters | Grant claims 1, 7, 11, 18 match application claims 43, 47, 44, 48. The claims on points gained, difficulty and importance have no match in this grant. They do in sibling US10963470B2. |
| US9031929B1 and US9760641B1 | Yes in substance | The later patent drops the threshold and exponent and adds ranking by the score. |
| US9684697B1 and US10055467B1 | No, two different claim sets that share formulas | The first claims repeat clicks. The second claims the score bands and names no signal. |
| US20140280011A1 and US9767157B2 | Yes | The grant adds a model for each phrase and ranking of query results to every independent claim. 15 claims became 9. |
| US11354342B2 and US20240338396A1 | Nearly | The first ranks unseen documents for one user. The second answers a second query from a third document. |
| US12737353B1 and US12783591B1 | Overlapping family text | Different claims. Overlap was compared by machine text only. |

<!-- table:family -->

| ID | Where | What the publication says | How it was handled |
|---|---|---|---|
| US10970294B2-i15 | claims | Grant claims 1 to 24 replace the pending claims 21 to 48. Grant 1, 7, 11, 18 match application 43, 47, 44, 48 in substance. Grant 2 is close to application 24 and grant 13 to 15 to application 29 to 31. No grant claim recites an improvement value (application 21, 45) or a difficulty value (application 22). | Read each publication's claims separately. |
| US10970294B2-i16 | description | Description matches the application apart from spacing, 'FIG.' and 'FIGS.' and dash characters. | No substantive change found by sentence diff of the extracted texts. |
| US20120117061A1-i08 | front page (63) | Continuation of 12/246,046, granted as US 8,122,021, which is not in this set; its claims were not read | Cannot compare; say so |
| US20200394200A1-i21 | Claims | This application claims 21, 22, 24 to 40, 43 to 48 with 1-20, 23, 41, 42 canceled. Comparison with US10970294B2 is left to the reader of the grant. | Application claims recorded only. |
| US20240338396A1-i02 | claims | Claims share no wording structure with US11354342B2: two queries and three content items replace viewed and unviewed document sets; ranking, search results and accessed state are not recited. | Treat as a different claim set over an essentially unchanged description. |
| US20240338396A1-i03 | family | Granted as US12326889B2 on Jun 10 2025; claim texts of the application all appear in the grant page text (Google Patents HTML, not the grant PDF). | Verified from HTML only. |
| US20250315609A1-i11 | Google Patents page, not the publication | Google Patents (read through a fetch subagent, unofficial status) lists a grant US12801842B2 dated 2026-11-17 for Appl. 18/625,861. It was not read; granted claims may differ from these 20. | Coordinator to decide whether to add it to the set; do not treat the A1 claims as the enforceable text. |
| US9760641B1-i09 | claims against US9031929B1 | Continuation claims drop the threshold or exponent requirement and the user selection family, and add query receipt, result retrieval and ranking by the score | Specification text is otherwise the same; no application publication is in this set to compare |
| US9767157B2-i01 | description | Grant description equals the application description; a text diff of the two Google text extractions differs only in how the equation paragraph is split. Both were also read page by page. Figures match. | No added disclosure. |
| US9767157B2-i02 | claims 1, 4, 7 vs application 1, 6, 11 | Added: per-phrase model; page-share definition (application dependent 3); average defined as central tendency of baseline scores of holders at that frequency; new site has several pages; aggregate is central tendency of per-phrase averages (narrows application dependent 4); ranking scores for query results from baseline or predicted scores and ranking by them (extends application dependent 5). | Grant independent claims are much narrower. |
| US9767157B2-i03 | dependent claims | 15 claims became 9. Vector-of-averages dependents (3, 6, 9) are new; medium and system dependents now name their category correctly. | Recorded. |
| US9767157B2-i04 | cover | Inventor order swapped (Panda first), G06Q 30/00 added, representative figure changed from FIG. 1 to FIG. 3, term adjustment 892 days. | Bibliographic only. |

<!-- end:family -->

## Corrections to the earlier research

Each row is one statement in PATENT-REVIEW.md or SCORING.md at the repository root. Neither file was edited.

<!-- table:prior -->

- [Corrections to earlier research, rows 1 to 68](tables/prior.001-of-002.md)
- [Corrections to earlier research, rows 69 to 102](tables/prior.002-of-002.md)

<!-- end:prior -->
