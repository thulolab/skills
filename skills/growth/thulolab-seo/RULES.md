# Rule catalogue

What the gate asserts, by rule id. Numbers are house defaults; ids match the studio's sites, so a failure message leads here.

Passing a rule is no promise of a better ranking. When somebody asks for the reason:

- **One h1** gives readers and screen readers one clear title. Google says their order does not matter to it and names no right number.
- **Short addresses** are for people. Google says words in the address have hardly any effect, so never move a live page to add a keyword.
- **The Questions section** is for readers. Google shows no rich result for FAQ markup since 7 May 2026 and needs no markup for its AI answers. Other markup makes a page eligible for the rich results that remain, and promises nothing more.

Read 2027-01-01: [starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [changes](https://developers.google.com/search/updates), [AI optimization](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

## Source text (runs on the staged file)

| Rule | Holds |
|---|---|
| `md.frontmatter` | complete front matter: lede of 30+ words, title 10 to 60 characters, description 120 to 155, ISO dates, clean path under 70 characters |
| `md.unique` | path, title, h1 and description unique within a language |
| `md.language` | language matches the folder; alternates, related pages and parent exist |
| `md.headings` | no h1 in the body, no skipped level, no empty or repeated heading |
| `md.links` | link text describes the target, https, no tracking parameters, internal targets exist |
| `md.images` | alt text, file exists, lower-case hyphenated names |
| `md.readiness` | no placeholder, invisible character or stray markup; paragraphs under 120 words |
| `md.article-body` | 2+ sections; the h1's keywords appear in the lede or first 150 words |
| `md.faq` | a Questions section with 3+ questions, each answered in a plain paragraph of 80+ characters |
| `md.depth` | 1,000+ own words for a guide, 700+ for a reference page |
| `md.boilerplate` | no heading on more than 6 pages; under 10% of long paragraphs open like another page's |
| `md.duplicate-text` | under 15% of a page's 7-word runs appear in another page |
| `md.overlap` | two pages do not quote the same 2+ passages when that is half of the shorter page, unless the pair was reviewed |
| `md.pace`, `md.pace-week` | at most 8 pages go live on one day, and at most 2 articles a week, translations counted as one. The recorded day counts, and today for a page that is out with no record |
| `md.freshness` | updated within 365 days |
| `md.editorial` | no em or en dash, no stock AI phrase, outside links only to allowed hosts, a link to another page |

## Built page

| Rule | Holds |
|---|---|
| `html.structure`, `html.lang` | doctype, charset first in head, viewport; `lang` matches URL, `og:locale` and JSON-LD |
| `meta.title`, `meta.description` | lengths as above; the title shares a keyword with the h1; the description differs from the title and does not end in "..." |
| `meta.canonical` | one absolute canonical pointing at the page itself, no parameters |
| `meta.robots`, `meta.robots-limits` | valid directives; indexable pages allow full snippets and large images |
| `meta.hreflang` | self link, x-default, valid codes, absolute URLs, every alternate links back, and none is hidden from search |
| `meta.icons`, `meta.svg-ico-icon`, `meta.manifest`, `meta.feed-links`, `meta.hints` | icons, manifest, feeds, theme and referrer hints declared and served |
| `meta.no-duplicates` | each single-valued tag appears once |
| `social.open-graph`, `social.twitter` | full set, with a real 1200 x 630 absolute image and its alt text |
| `jsonld.syntax`, `jsonld.entities`, `jsonld.article` | parses, required properties, stable ids, each `@id` pointed at is described on the page, ISO dates; `dateModified` equals the sitemap's lastmod; headline, author and dates match the page |
| `jsonld.faq`, `jsonld.honest` | every question and answer, rating and breadcrumb in the markup is visible on the page or built |
| `content.length` | 600 to 5,000 words in main on a guide, 100 to 10,000 on a hub |
| `content.structure` | one h1 inside main, 2+ h2, no skipped or repeated h2 |
| `content.keywords` | the h1's keyword in the first 200 words; no long word above 5% of the page |
| `content.readability` | paragraphs under 120 words, sentences averaging under 25 |
| `content.markdown-leak` | no markdown or shortcode shows as text |
| `links.internal`, `links.external`, `links.articles` | exact URLs, no redirects; external links https, visible and untracked; a guide links to 4+ pages |
| `perf.html`, `perf.image-*` | HTML under 400 KB, at most 1 blocking script and 2 stylesheets, third-party scripts allowed by the CSP, images within budget |
| `media.names`, `media.video` | descriptive file names; video has poster, captions and VideoObject |
| `a11y.*` | the skip link to `#main` as the first Tab stop, a `main` that takes the focus, a name of its own for each scrolling region, no empty table heading, landmarks, heading order, alt under 125 characters that says more than "image" or `IMG_1234`, width and height on images, named links and controls, visible dates and byline, a table of contents above 1,500 words |
| `security.policy` | the Content-Security-Policy in `_headers` lets the page run: inline scripts, handlers and styles it blocks, and pictures, frames, media, fonts and style sheets from hosts it does not name |

## Whole site

| Rule | Holds |
|---|---|
| `site.robots` | allows search crawlers always, and AI crawlers unless the owner refused them in `crawlers` (`thulolab-website`, CONFIG.md); declares the sitemap |
| `site.sitemap` | exactly the indexable pages and their images, canonical, unique, with a true date per page |
| `site.release` | a page waiting for its date is not built, linked, listed or fed |
| `site.feeds`, `site.discovery` | feeds parse and list only released pages; `llms.txt`, the IndexNow key file and Bing verification are present and agree |
| `site.hidden-lists` | `llms.txt` and the feeds name no page that is hidden from search |
| `site.redirects` | each address in `seo/retired-urls.json` goes in one step to a page that is built, live today and open to search; at most 3 go to the home page |
| `site.page-groups` | a group of pages, translations included, never has more pages ever released than 10 or the size the owner approved on evidence, and every page is recorded. No baseline can excuse it ([PUBLISHING.md](PUBLISHING.md#a-new-group-of-pages)) |
| `site.public-pages` | all lists of pages in one build agree: redirects, canonicals, language links, sitemaps, feeds, `llms.txt`, robots, links and structured data name only pages that are built and open, and every open page is reached from home. No baseline can excuse it ([PUBLISHING.md](PUBLISHING.md#certify-a-build)) |
| `site.unique-meta` | no two indexable pages share a title or description |
| `site.architecture` | every page within 3 clicks of home, with an inbound link |
| `site.noindex` | only pages on the allow-list are noindex |
| `site.urls`, `site.urls-stable` | short lower-case words; a published URL never vanishes without a redirect. A page on the noindex allow-list still counts as online |
| `site.headers`, `site.errors`, `site.config` | security and cache headers; a real 404 page; no forced language redirect |
| `site.assets`, `site.entities`, `site.trust` | minified files in budget; one Organization identity; about, contact and editorial pages linked from home |
| `pdf.files`, `pdf.metadata`, `pdf.lang` | PDFs named, titled, tagged with a language, under 5 MB, linked from a page |

The site checker also refuses words `CONTEXT.md` rules out, typed prices, any page still holding a `[CHECK: ...]` mark, and quoted passages that differ from the pinned text.

## Stock phrases refused

delve, "in today's world", "whether you're", tapestry, "unlock the", seamless, game-changer, "it's not just X, it's Y", "it's not X, it's Y", "no X, no Y, no Z", "it is important to note", "in conclusion", "at the end of the day", embark on, "more than just", "navigate the", "in the realm of", "a testament to", ever-evolving, "dive in".
