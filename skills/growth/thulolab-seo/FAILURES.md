# What slipped through

Each row passed the checks of its day. Observed on two sites, late 2026.

| What happened | Why nobody saw it | What holds it now |
|---|---|---|
| 126 thin, overlapping pages dated the same day | rules looked at one page at a time | depth, boilerplate, duplicate text, overlap and pace rules |
| 90 of 238 articles were shallow and about 50 statements were wrong | the depth rule counted words, older pages were exempt, one signed line vouched for all | a reading of each page by someone else, with evidence ([CONTENT.md](VERIFY.md)) |
| Hundreds of pages held invented people | the model text had one, and the advice asked for a worked example | a name check, and a full reading for stories without a name |
| Half of 47 new titles were wrong | they were chosen by judgement | evidence from the live results for each title |
| Headings read warmly and nobody searches for them ("It was a hard year") | the title was compared with the results page, the headings were not | `search-page.ts`: each heading matches a recorded search |
| A rewrite missed peace, hope and a new month, which the whole results page was about | nobody listed what Google shows for the search | `search-page.ts` names each question, related search and topic the article does not mention |
| A guide on fasting never spoke to someone who does not want to fast, after 18 rounds of readers | the research held what Google shows and what other pages say, and nobody had read a forum | [FORUMS.md](FORUMS.md), and `search-page.ts` refuses a record without `forums` |
| The forum step ran, and the owner saw that only the results had been looked at | `read` was a word anybody could type | a thread marked as read needs its number of posts and what was answered, and five of them |
| The page answered People also ask questions somewhere in the middle of a story, and Google named other pages | "covered" only meant that the words were on the page | `search-page.ts`: the question is a heading and its first paragraph answers it in 60 words |
| Titles promised 21 and pictures 20 on pages that showed 23 | verses were added after the title and the card were made | `check-article.mjs`: `count`. No number on a picture |
| A viewer reported faults on pages that were fine | it was given the wrong build folder and looked at "not found" | `view-page.mjs`: a missing page is named as missing |
| A table of advice was 1,854px wide in a 768px box, and every check passed | the scroll sat inside the box, so the page itself was not too wide, and readers of the text could not see it | `view-page.mjs`: a table that hides text on a wide screen is named |
| A guide began with the instructions, and fifteen rounds of readers let it pass | every simulated reader was told why they had come, so nobody missed the explanation. The owner did | the record names what, why and who, all before the second heading |
| An owner called an article sparse although it linked to six sources | each was mentioned in a sentence, with nothing on who, what happened or where it stops | `check-article.mjs`: every story and study in `evidence` has to be told, step by step |
| An owner stopped a rewrite with "no one writes it like that" | the rule above rewards more tellings, so one paragraph held a columnist, an author and seven facts, and no thought was finished | `check-article.mjs`: two people from `evidence` in one paragraph fail. VOICE.md asks for one approved section before the rest |
| The final check of an article exited 0 and had checked nothing | it was started through a linked folder and compared two spellings of its own path | `finish.mjs` compares real paths, with a test through a link |
| Judges called whichever page came first "put together", four times out of four | the word can be praise or blame, and the order decided | ARTICLE.md step 6: plain questions, both orders |
| A page helped its readers more than the approved one, and all four judges still heard a search engine | six of 18 parts had a typed question for a title | `search-page.ts`: three, or a quarter of the parts |
| Two verses stood on top of each other and readers lost the thread | each quotation was correct on its own | the `quotes` rule in `check-article.mjs` |
| Rewritten pages came out as thin as before | every step had a rule, the order of work was in nobody's hands | [ARTICLE.md](ARTICLE.md) and the comparison with an approved page |
| An owner called a page thin although every reader finished their task | nothing asked for a story that happened or a study, so the page was advice alone | [SOURCES.md](SOURCES.md) and the `evidence` rule in `check-article.mjs` |
| Merged pages were still listed on home pages | the check looked for addresses, the lists held slugs | look for both |
| An emergency paragraph at the top frightened two of two test readers | a safety rule was added without a reader | a visitor reads every new rule at work, and `check-article.mjs` looks at the opening |
| Held pages broke rules on their release day | held pages are not built today | the release-day build in verify |
| Index submissions never ran, 146 times | skipped workflows are not red | read the log for sent URLs |
| Merges did not deploy | the preview build's green tick looked like production | the `details_url` test and the catch-up Worker |
| Raw directives showed as text on pages | source was valid, output was not read | `content.markdown-leak` on built pages |
| All sitemap dates were equal | the file was valid XML | lastmod from content hashes |
| Sitemap dates wrong only on the second build | the first run fills the cache | verify twice after cache changes |
| A guide existed for a lost prompt and no engine returned it | rank and indexing were assumed | Bing crawl report before writing more |
| Assistants repeated facts from an old address | the redirect looked like a fix | state the facts on the live homepage |
| The app could not be found by its own name | five store names in six weeks | one name, `alternateName`, id-only links |
| Claude's audit answers read like coding help | it ran inside the project folder | empty folder, local settings only |
| Corrupt answer files were scored | only counts were read | open every file before scoring |
| "Never crawled" on pages Bing had crawled | throttled replies come back empty | slow calls and a second answer |
| Speed tests failed at random | they timed the wall clock on a busy machine | CPU time budgets |
| A rule was right and the hook never ran | a new worktree had no `core.hooksPath` or packages | the hook test, plus install before the first commit |
| Actions minutes ran out | a runner slept while a deploy finished | wait in a cron Worker |
| A site moved to another repo, and four articles written in the old one that week never came across. One of the best-placed pages returned 404 | the build checks the pages it has, not the pages Google still sends people to | `thulolab-pinterest`: `pinterest_read.py links` over Search Console's page list |
| 553 generated pages were indexed for weeks and nobody saw them in search | the limit was per day and only for articles | `md.pace-week`, and `site.page-groups`, which stops a group at 10 pages until the owner approves more |
| The stop on 10 new pages let 500 through in batches of 10, and 5,000 after one written yes | it counted each batch against the last list, and the approval was free text with no size | `seo/released-pages.txt` counts every page a group ever released, and an approval names a total and its evidence |
| A page hidden from search on purpose was reported as deleted | the guard read the sitemap as the list of pages online | `site.urls-stable` looks at the built page and the noindex allow-list |
| A merged article sent its readers to a page that was held for two more months, so they got a 404 | the page existed in the source, and the live check skipped redirects whose target was not built | `site.redirects`, and `verify-live.mjs --moved` |
| Pages hidden from search were still handed to assistants and feed readers | hiding changed the page and the sitemap, and nothing read `llms.txt` or the feeds against the list | `site.hidden-lists` |
| A live check said "live ok" for a changed page it had not read, a sample of nothing and a move it could not parse | each was skipped without a word. Found by planting the faults, not on a site | `verify-live.mjs` names what it could not read and fails |
| A CDN that refuses Googlebot would pass the live check | robots.txt was read only under the script's own name, and the page said a crawler's name proved the CDN's rules | `verify-live.mjs` asks under each crawler's name and still ends with `edge UNKNOWN` |
| A site that kept search and declined AI training failed on four crawlers | the check knew one policy | `verify-live.mjs --training declined`, which fails when robots.txt does not carry it out |
| A results file with the sentence "claude was never scored" passed as scored | the check looked for the engine's name in the file | `check-answers.mjs` reads one score for each answer and prints the totals |

Add a row whenever something slips, in the same PR as the rule that now catches it.
