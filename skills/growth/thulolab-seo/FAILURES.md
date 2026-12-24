# What slipped through

Each row passed the checks of its day. Observed on two sites, late 2026.

| What happened | Why nobody saw it | What holds it now |
|---|---|---|
| 126 thin, overlapping pages dated the same day | rules looked at one page at a time | depth, boilerplate, duplicate text, overlap and pace rules |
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

Add a row whenever something slips, in the same PR as the rule that now catches it.
