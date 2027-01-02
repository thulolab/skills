# True stories, studies and outside links

A page that only gives advice can be written by anyone. What makes a reader trust it, and another site link to it, is something that happened to a real person and something that was measured, both with a source they can open.

## Find them

Do this after [the results page](ARTICLE.md#1-read-the-results-page) and before the draft. Look for three things:

Take a university, a journal, a newspaper, a public survey or the person's own signed account before a blog that repeats them.

| Kind | What it is | Where to look |
|---|---|---|
| `story` | One named person who was where the reader is now, in their own published words | interviews, essays, memoirs, letters, old books in the public domain |
| `study` | Somebody tried it and measured what happened | the paper, its abstract, the university's own report |
| `figures` | How many people share this | surveys that publish their size, dates and questions |

1. Open the page itself. A search summary is not a source, and neither is a page that quotes it.
2. Pick the story closest to the reader's moment, not the most famous person.
3. Leave out what the person would not expect to meet here: illness, a death, a child. Say what they said, not what they must have felt.
4. Write down the number of people, the date, who took part, and what the test does not show. Volunteers, students and one country are limits.
5. Look for a study that found the opposite. Tell the reader when there is one.

Never fill a gap with a made-up person or a story "based on" several people. No fitting story means a page without one, and the reason goes into `none`.

## Put them on the page

- The story stands in the part it belongs to and changes what the reader does next. A story that only decorates goes out.
- The answer and the first step come before the study. One study in a part is enough, said as you would tell a friend, with its limit in the same breath.
- Tell it, do not mention it. A name and a link in one sentence give the reader nothing to judge. Say who, what they did, what happened and where it stops being true for the reader. A source that only backs a detail goes into `outside` as `cited`.
- Spread them. One named person in a part is enough, and readers lost track when five came close together.
- Vary it. Story, verse, study, advice in every part sounds like a template, and readers said so.
- Four parts with something to do beat eleven sources. Cut the one that proves what the part before already proved.

## Link to them

[Google](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) says to link out where it helps, that citing sources can help people trust the page, and to use `nofollow` only for a source you do not trust, not for every outside link. That page does not say that an ordinary link to a source costs the site its ranking, and it does not mention domain authority (read 1 January 2027). That score belongs to SEO tools. Other sites linking to this one is what counts, and a page with something worth citing earns that.

| The link is | Relation | `rel` |
|---|---|---|
| a source we read and trust | `cited` | none |
| an ad, a sponsor, an affiliate, a gift | `paid` | `sponsored` |
| written by a visitor | `visitor` | `ugc` |
| to something we name and do not vouch for | `distrusted` | `nofollow` |

Google [describes `sponsored`, `ugc` and `nofollow`](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links), and says an ordinary link needs no `rel` at all (read 1 January 2027). The page does not mention `dofollow`, `noopener` or `noreferrer`. Our reading: `dofollow` does not exist, and the other two change nothing for search.

Link the words that name what is there: "a three-week test of using social media less", not "here" or "a study". Link the original and not a page about it, over https, without tracking parameters. A link may lead to one part of the page (`#results`). Write it the same way in the record. Two parts of one page are still one source. The site's list of allowed hosts still decides which hosts may be linked. Add a host with the source that needs it.

## Record them

```json
"evidence": [
  { "kind": "story", "quote": "exact words in the article", "link": "https://source/", "who": "who it happened to", "opened": "what was read", "limits": "what it does not show",
    "named": "the name as the article gives it", "standing": "who published it, and why a reader can trust them",
    "told": { "start": "exact words: where they began", "turn": "what went wrong or surprised them", "after": "how it ended" } },
  { "kind": "study", "quote": "", "link": "", "who": "who measured it, with how many people", "opened": "", "limits": "",
    "named": "the researcher or the university", "standing": "", "told": { "did": "what how many people did", "found": "what came out", "short": "where it falls short" } }
],
"outside": [{ "link": "https://another/", "relation": "paid" }]
```

A list of verses, a quiz or a lookup may need neither. Give a specific reason of at least 20 trimmed characters in place of the array. `"evidence": { "none": "why this page needs neither" }`.

`outside` lists the other links that leave the site. `links` belongs to [thulolab-article](../thulolab-article/LINKS.md) and holds the links inside it.

With `--outside-links --page dist/path/index.html` added to the last command of [VERIFY.md](VERIFY.md), `check-article.mjs` refuses:

- an evidence array missing a story or missing both a study and figures,
- a quote that does not stand in the same part as the link to its source,
- a story or a study told too thinly: nobody named, a step of `told` missing from the article, no number of people, or under 45 words from the first step to the last,
- two people or two studies from `evidence` in one paragraph,
- an evidence array with fewer than three entries on a page of 1,500 words or more,
- one source used twice, or a paid one used as evidence,
- an outside link nobody explained, and one whose words say nothing,
- a mark on the served page that does not fit the relation, also when a plug-in added it.

It cannot tell whether a story is true or whether anyone opened the source. The claims and the fact reader do that.
