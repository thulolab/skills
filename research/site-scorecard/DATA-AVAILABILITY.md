# Data availability

What each measure needs, and whether a site owner can get it. The per-algorithm tables are in section 6 of each report in `patents/`.

## Sources and their limits

Search Console facts were checked on 29 December 2026 against Google's own documentation, linked in each row.

| Source | Gives | Does not give |
|---|---|---|
| Local source and built HTML | Titles, headings, canonicals, robots, structured data, internal links, alt text, redirects in config | Anything a server or CDN adds after deploy |
| Live crawl | Status codes, headers, live redirects, click depth | What Google has indexed |
| [Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) | Clicks, impressions, position by page, query, country, device and date, up to 25,000 rows a request | Rare queries. [Google leaves them out](https://support.google.com/webmasters/answer/17010575) of rows but keeps them in totals |
| `brandedClassification` in the same API | Google's own branded and non-branded split | Data before 21 February 2026, or for properties that are not top-level or lack volume. It cannot be combined with a query filter |
| `scope: generativeAi` in the same API | Clicks and impressions from AI Overviews and AI Mode, from 18 May 2026 | Queries. The [report](https://support.google.com/webmasters/answer/16984139) has pages, countries, dates and devices. Gemini and Search Labs are excluded |
| [Links report](https://support.google.com/webmasters/answer/9049606) export | A sample of linking root domains, up to 1,000 rows | A full link list, link placement, or an API method |
| Third-party backlink export | More linking domains, sometimes first-seen dates and placement | The search engine's link graph or its quality scores |
| First-party analytics | Sessions, landing pages, conversions | Query, result position, or whether a visitor went back to the results page |
| Manual ratings | Domain quality, relevance, factual support | A rating that matches a search engine's |
| Recorded AI answers | Visible citations, names, recommendations | Hidden queries and which pages the model received |

**A trap in the generative AI export.** Google's report shows `~` or `-` where a value is not available, and the download writes those as zero. An importer that trusts the file will read missing data as a measured zero.

## Measures the scorecard wants

| Measure | Can we compute it? | Needs | Limit to print beside it |
|---|---|---|---|
| Technical and Content pass share | Yes | Built HTML and the kit's checks | Checks that ran, and pages eligible for each |
| Points gained by a fix | Yes | The same results | Fixes that overlap must be recomputed together |
| Clicks, impressions, CTR | Yes | Search Analytics | Property type, dates, search type |
| Branded clicks and impressions | Yes, if the property qualifies | `brandedClassification`, else an alias list | Share covered, and the unclassified remainder |
| Google AI clicks and impressions | Yes, from 18 May 2026 | `scope: generativeAi` | Google Search only. No queries |
| Linking domains, reviewed | Partly | Links export and a person | Reviewed out of sampled |
| Cited, named, recommended | Partly | Recorded answers on fixed prompts | Prompts observed out of planned |
| Retrieved by the model | No, except where the product shows a search trace | | Unknown, never zero |
| New information against rivals | Partly, by hand | Named, saved rival pages | The pages compared and the date |

## Measures the patents want that we cannot get

| Measure | Patent | Missing input |
|---|---|---|
| Site query ratio | US9031929B1, US9760641B1 | Every query sent to the engine, and clicks on other sites' results |
| Independent links per reference query | US8682892B1 | The link graph and the query log |
| Repeat clicks and direct visits | US9684697B1, US10055467B1 | Each user's result clicks |
| Click-to-return time | US9195944B1 | The results page. Time on page in analytics is a different quantity |
| Trust and effective mass | US7533092B2, US20230350956A1 | The web graph and trusted seeds |
| Phrase and rater models | US20140280011A1, US9767157B2, US8442984B1, US20200050707A1 | Quality scores for many sites |
| Traffic curve | US11714871B2 | Scores and audiences of many sites, and four undisclosed constants |
| Rank prediction | US10146876B2 | A model. The patent prints none |
