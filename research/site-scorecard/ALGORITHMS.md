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

- [Algorithm index, rows 1 to 38](tables/algorithms.md)

<!-- end:algorithms -->
