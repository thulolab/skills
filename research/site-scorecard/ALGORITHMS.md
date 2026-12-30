# Algorithms

Every scoring method found in the 37 publications. The first part gives the formulas grouped by what they measure. The last part indexes all of them.

How to read the "Status" column:

- **Claimed** means a claim recites it. **Described** means only the description or drawings do.
- The class says whether this scorecard could compute it. **A** directly, **B** with data the owner can get, **C** only as an approximation with stated limits, **D** needs data only a search engine has, **E** not relevant.

A patent shows that somebody described a method. None of these publications shows that a search engine uses it.

## Site and compliance scoring

| Method | Formula or rule | Source | Status | Class |
|---|---|---|---|---|
| Leaf score | 1 or 0 for a condition, or passing items / eligible items | US20200394200A1 [0005] to [0009], FIGS. 2, 4 to 6 | Described | A |
| Weighted tree | parent = sum(child × weight), no division by the weight total | US20200394200A1 [0047] to [0054], FIGS. 2 to 9 | Described | A |
| Points per fix | lost leaf share × the weights from leaf to root | US10970294B2 cols 17 to 18, FIGS. 11 to 13 | Prose rule described. The closed form is our reconstruction and fits the screenshots | A |
| Depth weighting | share of pages with a broken link, weighted 0.10, 0.30 and 0.60 for levels 1, 2 and 3 or deeper. The drawing prints the **failing** share, so using it as printed would reward faults | US20200394200A1 FIG. 16 | Described | A |
| Page groups | template, URL rule, manual list or keyword topic | US20130046584A1 [0020], [0024], claims 1, 6, 13, 20 | Claimed | A |
| Task life cycle | created, assigned, worked, closed | US20130046584A1 [0097] to [0101], FIGS. 21 to 23, 29 | Described | A |
| Score to rank | none, one scatter plot | US10146876B2 FIG. 3 | Score claimed, method missing | D |

**Siteimprove, complete worked tree.** SEO = 0.9 × 0.3 + 0.3 × 0.2 + 0.55 × 0.3 = 0.495. The weights total 0.8, so the best possible SEO score is 0.8. The text allows weights that do not total 1 ([0052], grant col 9). Dividing by 0.8 to get 0.61875 is our step, not the patent's. The whole hierarchy and all weights are in [US20200394200A1](patents/US20200394200A1.md), section 3.

**No rule exists** in either Siteimprove publication for a check that could not run, for zero eligible items or for a minimum sample.

## Branded queries

S = distinct queries that refer to the site. U = distinct queries whose results led to a click on the site.

| Variant | Formula | Range given | Source in US9031929B1 |
|---|---|---|---|
| Basic | S / U | | col 5 line 53 |
| Threshold | (S - T) / U | T 1 to 30 | col 6 line 2 |
| Floor | max(L, S - T) / U | | col 6 line 19 |
| Damped | S / U^n | n above 0, below 1 | col 6 line 29 |
| Base and damped | S / (B + U^n) | B 1 to 100 | col 6 line 42 |
| Full | max(L, S - T) / (B + U^n) | | col 6 line 57 |
| Selections | the same with clicks instead of distinct queries | | col 7 line 64 |

- S and U count different things. A query can be in S and not in U, so **the ratio can pass 1 and is not a share**.
- With n below 1 the score grows with site size.
- Claims 1, 17 and 33 count distinct queries. Claims 9, 25 and 41 count selections.
- In the selection form the numerator counts clicks on **any** result of a site query, including rival sites. Search Console never shows that.
- No rule covers U = 0. The counting window for U is not given.
- US9760641B1 claims the plain ratio, then ranking by it. It claims no threshold and no selection count.

Class D as the patents define it. Class C on visible Search Console queries.

## Links

| Method | Formula or rule | Source | Status | Class |
|---|---|---|---|---|
| Quality share, raw total | (V + G) / all resources, or (w·V + G) / all resources | US9002832B1 claims 3, 10, 17 and the prose of col 5 | Claimed | C |
| Quality share, weighted total | (w·V + G) / (w·V + G + B) | US9002832B1 col 5 equation, claims 22 to 24 | Claimed | C |
| Low quality cut | share below 0.05, 0.10, 0.15 or 0.20 | US9002832B1 col 6 | Threshold claimed, values described | D |
| Diversification | keep the best few links of each group | US9002832B1 col 5 | Claimed as keeping one | B |
| Boilerplate removal | drop pages that link only from a template section such as navigation | US9002832B1 step 304, claims 4, 11, 18 | Claimed | B |
| Independent links to reference queries | M = independent links / reference queries | US8682892B1 col 8 line 18, claims 21, 33, 45 | Claimed | D |
| Owner-level counting | many links from one owner count once | US12737353B1 cols 39 to 41 | Described | C |
| Rank change factor | f1 = (T1 + (IS - T1)·M) / IS, f2 = f1 / (log base T2 of IS · g(f1)) | US10055467B1 col 13 line 57, claims 4, 9, 14 | Claimed | D |

The two US9002832B1 denominators give different answers. With 1 vital, 3 good, 6 bad links and w = 5 (invented counts), the raw total gives 0.80 and the weighted total gives 0.571. The raw form can also pass 1.

US8682892B1 col 9 line 31 prints f1 on one line as `T1+(IS-T1)·M/IS`. Read literally it rises with the score, while the text says it falls. The later grant prints the bracketed fraction shown above.

## Trust and spam in the link graph

| Method | Formula or rule | Source | Status | Class |
|---|---|---|---|---|
| Inbound reliability | sum(weight × source score) / sum(weight) | US20230350956A1 [0061], [0067] | Described | D |
| Outbound unreliability | sum(weight × destination score) / sum(weight) | US20230350956A1 [0072], claims 6, 14 | Claimed | C for one hop with hand labels, D beyond |
| Link weight | 1 + ln(n) in the text, ln(n) in the claims | US20230350956A1 [0044], second claim 3, claim 11 | Both | B |
| PageRank and TrustRank | x = c·T'·x + (1 - c)·v | US7533092B2 col 8 line 52 | Described | D |
| Popularity gap | p - t = boost + b·leak + (1 - c)/n | US7533092B2 col 9 line 15 (Eqn 2) | Described | D |
| Boost, simple farm | m·c·(1 - c)/n | col 9 line 30 (Eqn 3) | Described | D |
| Boost, farm with links back | m·c·(1 - c)/((1 - c²)·n) | col 9 line 38 (Eqn 4) | Described | D |
| Effective mass | M = n·(p - t)/(c·(1 - c)) | col 9 line 47 (Eqn 6) | Claimed generically | D |
| Reputation from links | mean, link-share mean, or worst-link rules over linked sites | US7562304B2 cols 43 to 44 | Described | C |

- Because the reliability score is a weighted mean, extra links alone earn nothing.
- With ln(n), a single link has weight zero.
- The Yahoo screen compares M/p with a number just above 1, but M carries a factor n/(c(1-c)) that p does not. Any page the seeds cannot reach passes the screen, spam or not.

## User behaviour

| Method | Formula or rule | Source | Status | Class |
|---|---|---|---|---|
| Repeat click share | RC / UC | US9684697B1 col 9 line 39, claims 5, 21, 36 | Claimed in dependents | D |
| Direct visit share | DV / SRV | col 10 line 36, claims 8, 24, 37 | Claimed in dependents | C |
| Blend | min(w·S1 + (1 - w)·S2, 1) | col 11 line 23, claims 11, 27 | Claimed in dependents | D |
| Group query measure | max(s - a, 0)·b / q^c | col 12 line 25, claim 14 | Claimed in dependents | D |
| Visit duration | mean or median of click-to-return time, with floor and cap | US9195944B1 cols 3 to 5 | Claimed | D |
| Traffic reference curve | f(x) = a·ln(b·x + c) | US11714871B2 col 13, claims 4, 13 | Claimed | D |
| Traffic adjustment | raw - (1 - a)·(f(v) - raw)·b/std(raw)·(v·c)/(d·10) | US11714871B2 col 14, claims 5, 14 | Claimed, claim 5 garbled | D |
| Wilson interval on play rate | named, no formula printed | US11720576B1 cols 11, 15 | Described | A for the standard statistic |

The sigmoid curves of US9684697B1 have no published shape or coefficients. Its three independent claims need only a capped repeat-click count, not the ratio or the curve.

## Learned content models

| Method | Formula or rule | Source | Status | Class |
|---|---|---|---|---|
| Phrase share | pages containing the phrase / pages on the site | US20140280011A1 [0021] | Claimed | A |
| Phrase model | average known score of sites in the same frequency bucket | US20140280011A1 [0023] to [0031] | Claimed | D |
| Smoothing | alpha·score + (1 - alpha)·neutral | US20140280011A1 [0033] | Described | A for arithmetic only |
| Rater model | support vector model on human ratings, balanced samples | US8442984B1 cols 6 to 8, claims 1, 10 to 12, 15 | Claimed | D |
| Signal scaling | value / (max - min) | US8442984B1 col 8 line 52 | Described | A |
| Two-group comparison | nearest of two average vectors, or neither | US20200050707A1 [0041] to [0069], claims 1, 10, 19 | Claimed | C |
| Journalism score | tree ensemble plus stored political lean | US12174903B1 claims 1, 9, 17 | Claimed | E |
| Information gain | trained model compares a page with pages one user has seen | US11354342B2 cols 10 to 13 | Claimed | D, C by hand |

The smoothing step repeats until a concentration measure is acceptable, but smoothing never changes that measure, so the loop as described cannot end. The scaling formula leaves out the minimum, so it is not the usual 0 to 1 scaling.

## Entities and topics

| Method | Formula or rule | Source | Status | Class |
|---|---|---|---|---|
| Directional co-occurrence | pages with both / pages with the entity | US12298986B2 col 32 (Eq. 1) | Described | C |
| Jaccard co-occurrence | pages with both / pages with either | US12298986B2 col 32 to 33 (Eq. 2) | Described | C |
| Theme grouping | cluster passage summaries, label each cluster, order by distinct documents | US20260119564A1 [0082] to [0091], FIGS. 1E to 1I | Partly claimed | C |
| Emoji blend | a·E + b·O + c·T with a + b + c = 1 | US20230394086A1 [0060] | Described | E |

## AI answers

| Method | Formula or rule | Source | Status | Class |
|---|---|---|---|---|
| Search then answer | model writes hidden queries, some results join the prompt, a second turn searches again | US12189697B2 claims 1, 13, 19 | Claimed | D |
| Text match to a source | edits / letters and digits in the source segment | US20260390542A1 [0068] to [0072] | Described | A for arithmetic |
| Pick one source | model chooses one of several matching sources | US20260390542A1 claims 1, 19, 20 | Claimed | D |
| Pick a treatment by source type | link, omit, shorten or paraphrase by rule | US12792646B1 claims 1, 8, 15 | Claimed | D |
| Pick an answer by source quality | highest rated source wins | DE212024000601U1 Ansprüche 1, 2 | Claimed | D |
| Draft checks | grounding, attribution, copied spans of 7, 9 or 11 words, quote accuracy | US20250315609A1 [0125], [0126], [0150], claims 14 to 16 | Partly claimed | C, A for span match |
| URL to topic match | similarity above a limit or top N | EP4841478A1 [0077] to [0079] | Claimed | C |

## Index of all algorithms

<!-- table:algorithms -->

| Publication | Count | Algorithms described in section 3 of its report |
|---|---|---|
| [DE212024000601U1](patents/DE212024000601U1.md) | 7 | A1 Quality rating of a source; A2 Choosing a candidate answer at inference; A3 Reward model scoring of fragments and candidates; A4 Model choice between several generative models; A5 Training by ground truth and loss; A6 Training set selection and reward model signals; A7 Paragraph level signal and early stopping |
| [EP4841478A1](patents/EP4841478A1.md) | 9 | A1 Account group representation; A2 Landing page representation; A3 Candidate corpus and eligibility; A4 Similarity and threshold classification; A5 Top N variant; A6 Mapping and grouping; A7 Landing page queries; A8 Query time redirect; A9 Re-evaluation |
| [US10055467B1](patents/US10055467B1.md) | 8 | A1 Grouping and serving flow; A2 Unique clicks; A3 Repeat clicks and fraction; A4 Deliberate visits; A5 Combinations; A6 Duration, query metric and protection; A7 Navigational test; A8 Thresholds and factors |
| [US10146876B2](patents/US10146876B2.md) | 6 | A1 Variable scoring by impact; A2 Overall and category scores; A3 Competition score; A4 Score to rank; A5 Simulation, how an edit becomes a rank; A6 Traffic and conversion estimates |
| [US10970294B2](patents/US10970294B2.md) | 7 | A1 Hierarchical weighted score; A2 Check values: Boolean or proportional; A3 SEO tree (FIGS. 17A to 17D); A4 QA trees (FIG. 14B, col 13, col 17; FIG. 16); A5 Accessibility; A6 Points to gain and prioritisation; A7 History, ranking and learning |
| [US11354342B2](patents/US11354342B2.md) | 7 | A1 Viewed and unviewed partition with score refresh; A2 Learned pair scorer; A3 Multi-document model input; A4 Training labels; A5 Representations; A6 Selection, ranking, re-ranking; A7 Information element de-duplication for speech |
| [US11714871B2](patents/US11714871B2.md) | 6 | A1 Feature set; A2 Raw quality score; A3 Reference curve (Function 1); A4 Offset adjustment (Function 2); A5 Calibration by assessors; A6 Ranking effect |
| [US11720576B1](patents/US11720576B1.md) | 5 | A1 Behaviour counts per term and item; A2 Engagement threshold; A3 Score with a Wilson interval; A4 Candidate sets and fallback; A5 Merge and sample |
| [US12174903B1](patents/US12174903B1.md) | 5 | A1 Per principle detectors; A2 Domain transparency; A3 Training; A4 Combined score; A5 Political lean |
| [US12189697B2](patents/US12189697B2.md) | 9 | A1 Prompt to search queries; A2 Which results reach the model; A3 Fitting a limited prompt; A4 Viewed page as context; A5 Answer generation and citation; A6 Claimed two-turn loop; A7 Confidence indication; A8 Model routing; A9 Instant answer index |
| [US12298986B2](patents/US12298986B2.md) | 11 | A1 Claimed pipeline: implicit modifier ranking; A2 Query parsing, phrase tree and query tree; A3 Entity choice among same names; A4 Entity graph construction; A5 Ranked property list and presentation choice; A6 Modifier taxonomy and ranking property; A7 Quality scores; A8 Soft property co-occurrence; A9 Multiple role weighting; A10 N:N relationship; A11 Related entity, popularity and link signals named without formulas |
| [US12536233B1](patents/US12536233B1.md) | 5 | A1 Threshold gate on a landing page score; A2 Score signals (no combination disclosed); A3 No-filter trigger; A4 On demand generation of the page; A5 Generic model training and ranking of assets |
| [US12737353B1](patents/US12737353B1.md) | 9 | A1 Page, website and super site quality partition; A2 Owner-level link deduplication; A3 Sample sizing and repeated square roots ("variance samples"); A4 Mass tables (combinatorial environment sizes); A5 Distance filtering and geographic ranking; A6 Keyword refinement and natural variants; A7 Content, trend and change values; A8 Size-dependent cut-offs and market value floors; A9 Crawl change states |
| [US12783591B1](patents/US12783591B1.md) | 16 | A1 Page, site and supersite ranking probability; A2 Page rank bucket to W_Rank basis, with attenuate or gain; A3 Site value as sum of top pages; A4 Page probability adjustment and selection (claimed core); A5 Location proximity; A6 Keyword weighting: Hot and Cold; A7 Preference feedback (claims 4 and 14); A8 Duplicate related objects (claims 5, 7, 15, 17); A9 Environment size limits and counter; A10 Combinatorial "mass" reduction; A11 Size tables by environment (Rules 43 to 58); A12 Supersite value from market capitalisation (Rules 62 to 71); A13 Counting, W_RANK and W_CHANGE (Rules 72 to 82); A14 Nested conditional filtering P(Q) to P(Q+++); A15 Response thresholds and latency; A16 VVV and WOW |
| [US12792646B1](patents/US12792646B1.md) | 6 | A1 Offline indexing; A2 Fuzzy match by normalized edit distance; A3 Match gate (what triggers modification); A4 Schema selection; A5 Schema priority with fallback; A6 Other modifications |
| [US20120117061A1](patents/US20120117061A1.md) | 8 | A1 Lexicon rating of query or page words; A2 Level over time; A3 Branchiness; A4 Session and visit signals; A5 Site choice signals; A6 Site or page expertise level (how domain expertise feeds site choice); A7 Use in ranking; A8 Permission and anonymity |
| [US20130046584A1](patents/US20130046584A1.md) | 10 | A1 Page type membership; A2 Per type performance reporting; A3 Score; A4 Keyword to page pairing and priority; A5 Page prioritisation; A6 Page audit and checks; A7 Recommendation generation; A8 Task life cycle; A9 Competitive comparison; A10 Search frequency estimate |
| [US20140280011A1](patents/US20140280011A1.md) | 3 | A1 Phrase model fitting (FIG. 2); A2 Prediction for a new site (FIG. 3, steps 302 to 306, 310, 312); A3 Concentration smoothing toward neutral (step 308) |
| [US20200050707A1](patents/US20200050707A1.md) | 5 | A1 Reference groups from quality scores (FIG. 2, 202 to 206); A2 Representation; A3 Composite representation; A4 Comparison, distance thresholds and abstention; A5 Search restriction and precomputed answers |
| [US20200394200A1](patents/US20200394200A1.md) | 8 | A1 Leaf scoring, Boolean or proportional; A2 Hierarchical weighted aggregation; A3 Category weight tables (FIGS. 16, 17A to 17D, 14B and text); A4 Point gain per fix; A5 Difficulty and importance; A6 Sorting and role filtering; A7 Threshold rules; A8 Page depth weighting, comparison and model building |
| [US20230350956A1](patents/US20230350956A1.md) | 9 | A1 Graph construction and compression; A2 Edge weight from link count; A3 Weight modifiers (embodiments, all optional); A4 Curation; A5 Seeds and topic scope; A6 High reliability propagation (inbound); A7 Low reliability propagation (outbound); A8 User links and their combination; A9 Combining the two scores |
| [US20230394086A1](patents/US20230394086A1.md) | 6 | A1 Emoji metadata generation; A2 Segment factors and genre; A3 Closeness inference; A4 Weighted aggregate; A5 Normalization and ranking; A6 Translation path |
| [US20240338396A1](patents/US20240338396A1.md) | 3 | A1 Follow-up selection (claimed flow); A2 Model variants in the dependent claims; A3 Description algorithms (same as the parent) |
| [US20250315609A1](patents/US20250315609A1.md) | 11 | A1 Candidate generation and model routing; A2 Factual grounding signal; A3 Attribution signal; A4 Verbatim (copied text) signal; A5 Recitation (quote accuracy) signal; A6 Length signal; A7 Appropriateness signal; A8 Other signals named; A9 Filter, then rank, then select; A10 Outline, edit, regenerate; A11 Tuning (only as far as the claims need) |
| [US20260119564A1](patents/US20260119564A1.md) | 8 | A1 Deciding whether to build themes; A2 Choosing the documents; A3 Summarizing passages; A4 Grouping and naming themes; A5 Ordering themes; A6 Choosing and showing documents under a theme; A7 Theme selection, sub-queries, sub-themes; A8 Claimed model-prompt pipeline |
| [US20260390542A1](patents/US20260390542A1.md) | 5 | A1 Offline indexing of additional data; A2 Fuzzy segment matching by normalized edit distance; A3 Generate, match, choose one source, modify, render; A4 Candidate pre-filter; A5 What triggers and shapes modification |
| [US7533092B2](patents/US7533092B2.md) | 8 | A1 PageRank (p); A2 TrustRank (t); A3 Effective mass; A4 Farm topologies; A5 Detection process (col 10, steps A to E); A6 Response to spam; A7 Seed set selection; A8 Graph aggregation variants |
| [US7562304B2](patents/US7562304B2.md) | 13 | A1 Reputation inputs; A2 Parameterised score; A3 Age rule; A4 Categories and certification; A5 Iterative link propagation from seeds; A6 Two seed worked example; A7 Outbound inheritance functions; A8 Substantial portion and both directions; A9 Phishing, pharming and lookalikes; A10 Clone site detection; A11 User feedback weighting; A12 Machine learning; A13 Client decisions: warn, block, redirect |
| [US8442984B1](patents/US8442984B1.md) | 6 | A1 Initial indicator and biased sample selection (FIG. 2); A2 Rating and pre-rating classification; A3 Signals; A4 Model training and application (FIG. 3); A5 Updating; A6 Serving |
| [US8682892B1](patents/US8682892B1.md) | 8 | A1 Address based grouping; A2 Independent link count; A3 Reference query count; A4 Group factor; A5 Partition normalization; A6 Query time factor, FIG. 5; A7 First factor f1 (band T1 to T2); A8 Second factor f2 (band above T2) and smoothing g |
| [US9002832B1](patents/US9002832B1.md) | 8 | A1 Candidate identification with express and implied links; A2 Boilerplate removal; A3 Link diversification; A4 Quality grouping; A5a Ratio with raw-total denominator; A5b Ratio with weighted denominator; A6 Threshold classification; A7 Demotion |
| [US9031929B1](patents/US9031929B1.md) | 11 | A1 V1 basic ratio S / U; A2 V2 threshold (S - T) / U; A3 V3 floored max(L, S - T) / U; A4 V4 dampened S / U^n; A5 V5 base plus dampened S / (B + U^n); A6 V6 full max(L, S - T) / (B + U^n); A7 Selection count variant; A8 Site query categorization (any combination); A9 Unique query counting (alternatives); A10 User selection; A11 Association, boundaries, windows, use |
| [US9195944B1](patents/US9195944B1.md) | 7 | A1 Visit duration measurement; A2 Cap; A3 Filters; A4 Resource type adjustment; A5 Aggregation statistic; A6 Site definition; A7 Use of the score |
| [US9684697B1](patents/US9684697B1.md) | 9 | A1 Unique and repeat click counting (description); A2 Claim 1 repeat count; A3 Repeat click fraction and M_RCF; A4 Deliberate visit fraction; A5 Blend variants; A6 Average duration AD; A7 Group query metric GS; A8 Protection factor and M; A9 Resource factor (query time) |
| [US9691083B2](patents/US9691083B2.md) | 7 | A1 Data correlation per term; A2 Terms worth investigating (poor score, high conversion or value); A3 Competitor weakness and gaps; A4 Volume spike; A5 Term discovery; A6 Forecast; A7 Keyword map and tracking views |
| [US9760641B1](patents/US9760641B1.md) | 6 | A1 Claimed ratio; A2 Printed forms (description only); A3 Selection count variant (description only); A4 Categorization; A5 Uniqueness; A6 Association, boundaries, windows |
| [US9767157B2](patents/US9767157B2.md) | 3 | A1 Phrase model fitting; A2 Prediction and ranking; A3 Concentration smoothing |
| Total | 278 |  |

<!-- end:algorithms -->
