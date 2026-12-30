# Cross-patent synthesis

What the 37 publications say together on each topic, and what a site owner can take from it.

"Disclosed" means a patent describes it. **No publication here is evidence that Google, Microsoft, Yandex or anyone else uses the method.** Every formula and source is in [ALGORITHMS.md](ALGORITHMS.md).

## The short version

- **Only compliance scoring can be reproduced.** It needs nothing but the site's own pages.
- **Every search engine quality score needs data the owner does not have**: all queries, the web graph, or individual users' clicks.
- **Several patents measure the same thing twice.** Links, branded queries and direct visits all rise with fame. Adding them together would count fame three times.
- **Being found, used, cited and recommended are four separate events** in the AI patents. One does not prove another.

## Topic by topic

### 1. Technical quality
The two Siteimprove publications disclose a full check tree. US20130046584A1 adds audit thresholds such as 500 KB pages and two H1 headings at most, and US10146876B2 names variables but no scoring rule. The arithmetic is reusable. The weights are not, because the same patent contradicts its own weights in three places.

### 2. Content quality
Three routes appear. Siteimprove counts visible defects. US20140280011A1 and US9767157B2 compare phrase use with sites whose scores are known. US8442984B1 and US20200050707A1 learn from rated groups. Only the first works for one site. Pass share measures **compliance**, so it should never be labelled quality.

### 3. Site quality
Four Google methods define it four ways: site queries over clicked queries (US9031929B1), good links over all links (US9002832B1), time before returning to results (US9195944B1), and phrase use (US20140280011A1). They share no scale and no common input. There is no single "site quality" to copy.

### 4. Brand demand
US9031929B1 and US9760641B1 use distinct queries that name the site. US8682892B1 uses the same idea as a denominator, where **more brand queries lower the factor**. So brand demand is a positive signal in one patent and a divisor in another. Report branded clicks and impressions as plain counts.

### 5. Search visibility
Only the reporting patents handle it: US20130046584A1 and US9691083B2 list rank, volume and conversions. Neither prints a usable forecast. The owner's Search Console totals are better evidence than any formula here.

### 6. Query diversity
Counting distinct queries (US9031929B1 claims 1, 17, 33) and counting clicks (claims 9, 25, 41) are separate claims with separate meanings. One query with 150 clicks is one distinct query. Search Console hides rare queries, so a distinct count from it is a floor.

### 7. Link quality
US9002832B1 supplies the most usable ideas: drop template-only links, count each site once, and keep reviewed quality groups apart. US12737353B1 adds counting by owner. The ratio itself needs quality scores the owner lacks.

### 8. Authority and reputation
US7562304B2 lists facts a person can check: registration age, HTTPS, contact details, third-party scripts, forms and redirects. US12174903B1 rates a news site's openness by hand. Both support a manual checklist. Neither supports a number.

### 9. Trust propagation
US20230350956A1 passes trust **inward** from good sources and distrust **back** from bad destinations. US7533092B2 passes trust outward from seeds. Both need the web graph. One hop is usable by hand: check where your own pages link.

### 10. Spam resistance
US7533092B2 looks for popularity without trust, US9002832B1 for low quality groups, US12783591B1 removes duplicates. The Yahoo screen is mis-scaled and flags any page its seeds cannot reach. A "toxic links" score built on these ideas would accuse innocent links.

### 11. Information gain
US11354342B2 measures what a page adds **for one user**, given pages that user already saw. It is not a property of a page or a site. An editor can still ask a narrower question: what does this page say that these named rival pages do not?

### 12. Content originality
Two patents touch it. US20260390542A1 measures copied wording and US20250315609A1 checks copied spans of 7, 9 or 11 words. Both find copying. Neither shows that unmatched text is new or true.

### 13. Topical relevance
US20260119564A1 groups results into themes, EP4841478A1 matches pages to topics by similarity, and US20200050707A1 compares pages with topic groups. All need a chosen model or threshold. For tracking, hand-assigned topic tags that never change are steadier than clusters.

### 14. Entity relationships
US12298986B2 gives two measures that can order the same pair differently. One is a conditional probability and has a direction. The other is Jaccard and has none. The practical lesson is small: record brand aliases and names that collide with others.

### 15. User satisfaction
Repeat clicks (US9684697B1), long visits (US9195944B1) and return rate (US11714871B2) all stand in for it, and all need search logs. US11720576B1 needs actual play. Analytics time on page is a different quantity, so it must not take these names.

### 16. Engagement
US11714871B2 lists return rate and clicks longer than 120 seconds as features. US12536233B1 names bounce rate and conversion. None gives a weight. Two patents even disagree on direction, since US12536233B1 acts when a score is **above** its limit.

### 17. Freshness
Siteimprove gives freshness windows of 30 days, one year and three years that conflict between drawings. US12189697B2 only drops older items when a prompt is full. No publication shows that a newer date improves anything. Show a date and do not score it.

### 18. Traffic normalization
US11714871B2 compares a score with a curve fitted to traffic. Its claims and its formula move scores in opposite directions. US8682892B1 normalizes within groups of similar size. The safe idea is to compare like with like, never to invent a curve.

### 19. Statistical confidence
US11720576B1 names Wilson intervals and prints no formula. US9002832B1 scores only sites with enough linking pages. US20140280011A1 refuses to score a site with too few phrases. **Refusing to score is the most useful idea in this group.** A Wilson interval on hand-picked prompts or a non-random link sample would look rigorous and mean nothing.

### 20. AI search visibility and citations
US12189697B2 shows hidden queries, results chosen for the prompt, and optional citations. US20260390542A1 cites one source out of several that match. US12792646B1 may shorten or omit text and link nothing. DE212024000601U1 picks answers by the rating of linked sources. So an uncited page may have been used, and a cited page may not support the sentence.

## Signals that overlap

Never add these together or treat agreement between them as independent proof.

| Group | Why they move together |
|---|---|
| Branded queries, direct visits, linking domains, named in AI answers | All follow how well known the brand is |
| Clicks, impressions, exposure used for priority | One comes from another |
| Broken link checks in more than one category | Siteimprove counts them under both SEO content and quality |
| Titles and descriptions, duplicate titles, title length | The same tag checked three ways |
| Cited in recorded answers and Google AI impressions | Both count links shown in AI answers. One is a prompt sample, the other a real total for Google only |
| Page count and pass share | Adding easy pages raises the share without fixing anything |

## Where patents pull in opposite directions

| Question | One side | Other side |
|---|---|---|
| Are brand queries good? | Numerator in US9031929B1 | Denominator in US8682892B1 |
| Do more links help? | Yes in US8682892B1 | No in US20230350956A1, where only the average matters |
| Do outbound links hurt? | Only to unreliable sites, US20230350956A1 | DE212024000601U1 [0034] lets more inbound than outbound links rate higher |
| Should a score follow traffic? | Pulled to the curve, US11714871B2 claims 9, 18 | Pushed from it, US11714871B2 col 14 |
| Is quoted text bad? | Yes as copying, US20250315609A1 [0125] | No, it must match the source, [0126] |

## Signals that work well together

- **Pass share, affected pages and click exposure.** How bad, how many, how visible.
- **Reviewed links and coverage.** The rating means little without how many were rated.
- **Google AI impressions and recorded prompts.** The first is complete for Google and has no queries. The second has the question and the wording, for a sample.
