# site.config.json

One file per site, read by `site/lib/site-config.ts` and every kit script. `install.mjs` refuses a config missing any key of `assets/site.config.example.json`, nested ones included. These are maps the site fills freely: `languages`, `homeTypes`, `analytics`, `noindexPages`, `rulesOff`, `frontMatter.fields`, `schema.required`, `editorial.from`, `editorial.referenceMatch`. Examples are one site's values.

## Identity

| Key | Holds | Example |
|---|---|---|
| `name` | short id: cache folder, sitemap integration, temp folders | `"waitupon"` |
| `worker` | the Cloudflare Worker that serves the site | `"waitupon-web"` |
| `origin` | the canonical origin, https, no trailing slash | `"https://waitupon.com"` |
| `envPrefix` | prefix of every environment variable the kit reads | `"WAITUPON"` gives `WAITUPON_TODAY` |
| `languages` | URL language to `lang` value; `en` is the root, others live under `/<key>/` | `{"en":"en","es":"es-419"}` |

Environment variables, each `<envPrefix>_<NAME>`: `TODAY` (pin the release clock), `BUILT` (check another dist), `CACHE` (cache folder), `BUILD_NO_CACHE`, `STATE_FILE`, `STATE_READONLY`, `DRAFTS`. The build cache is keyed on the content of every build input, the settings, the Node version and the release day, so every worktree, the staged check and the push check share it. A local build fails on a file it reads that is not a declared input. It cannot see a file that a native module or another program opens by path, such as `sharp(path)`, or one outside the repo. It also does not see a test for whether a file exists or what its size or date is, so a read that a site cache skips on this machine goes unnoticed. The cache keeps the newest 10 builds and any used in the last 6 hours.

## Pages and links

| Key | Holds |
|---|---|
| `allowedHosts` | the only outside hosts an article may link to |
| `workerPaths` | paths the Worker answers itself, so the crawl and link checks skip them |
| `knownRoutes` | pages and feeds that exist without a markdown source |
| `brandWords` | words left out of keyword stuffing counts |
| `homeTypes` | JSON-LD types each home page must carry, by path |
| `share.og` | share image size, `[1200, 630]` |
| `homeName` | how messages name the home page in a breadcrumb |
| `stopWords` | more words left out when titles, topics and descriptions are compared |
| `feeds` | languages that have `rss.xml` and `atom.xml`; a page in any other language need not advertise a feed |
| `analytics` | script to label, by path: each indexable page must load every one, `{"/ga.js": "GA4"}` |
| `indexNowKey` | the key the site serves at `/<key>.txt` |
| `noindexPages` | path to reason, for each page that is meant to be noindex. A hidden page that is not here, or a page here that is not hidden, fails `site.public-pages` |
| `crawlers.training` | `"declined"` when the owner refuses the crawlers that train AI, otherwise empty. The gate and `seo-crawl.ts` read it |
| `crawlers.blocked` | other AI crawlers the owner refuses, by name. A refusal in `robots.txt` that is not here fails `site.robots`, and a search crawler (Googlebot, Bingbot, Applebot) can never be listed |
| `shortPages` | pages the word floors skip, such as support and privacy |
| `hiddenLinks` | outside links that are hidden on purpose, such as directory badges. Only these may be hidden or carry a tracking parameter |
| `crawlProbe` | a folder of real pages; the live crawl asks it for a page that does not exist and expects a 404 |
| `messages` | `linkAdvice` closes the too-few-links message; `outsideLinks` names the allowed hosts in words |

## Files and folders

| Key | Holds |
|---|---|
| `paths.built` | the folder Astro writes, `dist`, or `dist/<name>` when `_headers` and assets sit one level up |
| `paths.public` | the folder of served source files |
| `paths.content` | the folder of articles |
| `paths.article` | empty when front matter names each `path`; otherwise the URL shape, `"/blog/{slug}/"`, with other languages in `<content>/<lang>/` |
| `release.reviews` | the file whose keys are the articles that passed a review, `"seo/article-reviews.json"`. Each entry holds the digest of the text that was read, `{"content/sleep.md": {"by": "Ana", "text": "efd651e49ee2af03"}}`, which `check-article.mjs --hash` of `thulolab-seo` prints. An article that is not in it, or whose title, description or body changed since, stays out of the build, the sitemap, links and feeds, and the rest of the site still deploys. Empty: the date alone decides |
| `release.reviewedFrom` | the first `published` day that needs a review, so pages already live stay. Set it to a day after the newest live article |
| `frontMatter.fields` | the kit's field name to the site's, `{"title": "seo_title", "h1": "title"}` |
| `frontMatter.required` | kit fields every article must fill |
| `frontMatter.titleMax` | longest title in characters |
| `wrangler` | every wrangler config the crawl rules read |

## Editorial numbers

| Key | Holds |
|---|---|
| `editorial.guideWords`, `editorial.referenceWords` | word floors for a guide and for a reference page |
| `editorial.referenceMatch` | front matter field to pattern; a page matching any is a reference page |
| `editorial.referenceName` | how messages name a reference page |
| `editorial.quoteShortcode` | the shortcode whose references the overlap rule compares |
| `editorial.from` | rule id to date: the rule holds pages published from that day. For `md.pace` and `md.pace-week` it is the day a page really went live |
| `editorial.perDay` | most articles released on one day |
| `editorial.perWeek` | most articles released from Monday to Sunday, translations counted as one. House default 2 |
| `editorial.faqHeadings` | headings that open a question section |
| `editorial.sharedHeading`, `editorial.allowedHeadings` | most articles that may share a heading, and headings that are exempt |
| `editorial.sharedOpenings`, `editorial.duplicateText` | largest share of openings, and of word runs, two articles may have in common |
| `editorial.overlapReference`, `editorial.overlapGuide` | `[passages, share]`: how many quoted passages, and what share, two pages may both use |
| `editorial.paragraphWords`, `editorial.sentenceWords` | longest paragraph and longest average sentence |
| `editorial.maxAgeDays` | days before an article is due a review |
| `editorial.articleWords`, `editorial.hubWords` | `[floor, ceiling]` for a built article and a built hub page |

## Rules a site changes

| Key | Holds |
|---|---|
| `rulesOff` | content rule id to the reason, 20 characters or more. The checklist items it held must move to another ref in `seo/coverage-overrides.json` |
| `schema.article` | JSON-LD types that count as an article, `["Article"]` or `["Article", "BlogPosting"]` |
| `schema.required` | type to properties. A type here replaces the kit's list for it; a new type is added |
| `schema.imageCuts` | share image cuts each article lists; empty for one image |
| `schema.dateTimes` | true when the site writes times as well as days |
| `schema.repeatedMeta` | meta tags that may appear twice, such as a light and dark `theme-color` |
| `sitemap.layout` | `"single"` for one `sitemap.xml`, `"by-language"` for an index with one file per language, with images. A PDF is in neither, because its canonical is the page that offers it |
| `sitemap.skipImages` | endings of images left out of the sitemap |
| `style.plugins`, `style.variants`, `style.classes` | Tailwind plugins, custom variants and class names `global.css` may define |
| `style.mailFiles` | mail templates, which may style inline |

## Build and tests

| Key | Holds |
|---|---|
| `build.inputDirs` | more site folders whose change invalidates the build cache |
| `build.inputFiles` | more single site files that do the same |
| `build.rewritten` | files the build itself rewrites. They are compared by content, and a commit holding a stale one is refused |
| `build.repoFiles` | files or folders outside `website/` the build reads, relative to the repo root |
| `build.envInputs` | more environment variables that change the output |
| `tests.dirs`, `tests.repoDirs` | folders hashed into the test cache, inside the site and from the repo root |
| `staged.repoPaths` | paths outside `website/` whose staged change runs the site checks |

## Plug-ins

| Key | Shape |
|---|---|
| `pageChecks` | paths of modules whose default export is `(doc, raw) => string[]`, one message per fault. `scripts/lib/site-copy.ts` exports `patternErrors`, `decodeEntities` and `TAG` for word lists |
| `gate.external` | `[name, script, args]`: the gate runs `scripts/<script>` and reports it as `ext:<name>` |
| `staged.checks` | `[script, args]`, run by the pre-commit hook after the kit's own |
| `postbuild` | modules run after Astro, before the inline code check. The default export is `({ root, dist }) => void`; an optional `page(html) => html` rewrites every page |
| `sitemap.pageModule` | for `by-language`: exports any of `sortKey(url)`, `stripDates(html)` and `addDates(html, published, modified)` |

`seo/coverage-overrides.json` is a list of `[from, to, refs]`: every checklist id from `from` to `to` in one section is held by `refs` instead of the kit's mapping, for example `["11.16", "11.17", ["ext:verify-scripture"]]`. A ref is `rule:<id>`, `content:<id>`, `ext:<name>`, `manual:<group>` or `na:<reason>`.
