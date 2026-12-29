---
name: thulolab-seo
description: "SEO and AEO for an app's website: audit AI answers, close keyword gaps, write pages, enforce a checklist gate, publish, submit to indexes and verify live. Use when finding low-cost organic opportunities, planning next month’s keywords with Google Trends, writing or changing site pages, auditing ChatGPT or Claude visibility, setting up SEO checks or IndexNow, or checking a site deploy."
---

# thulolab SEO and AEO

A page earns traffic only after four things hold in order: it is **built right**, it is **indexed**, it is **retrieved** by the search an assistant runs, and it is **recommended** in the answer. Find the first one that fails and work there. More pages do not help a site whose existing pages are not retrieved.

Thresholds here are house defaults from two studio sites, dated December 2026. Lines marked observed come from one or two sites and small samples. The site repo's own config wins.

## Route

| Request | Read, then do |
|---|---|
| "How is the site doing?", a weekly report, what to fix first, linking domains, branded demand | [SCORECARD.md](SCORECARD.md) |
| Google rankings changed, AI citation is missing or wrong, or preview settings need review | [SEARCH.md](SEARCH.md) |
| "How do we show up in ChatGPT or Claude?", a monthly AI answer rerun | [AEO.md](AEO.md) |
| Guerrilla SEO, quick wins, underperforming pages, organic experiments | [GUERRILLA.md](GUERRILLA.md) |
| Plan upcoming demand, research keywords or schedule seasonal content | [FORECAST.md](FORECAST.md), then [COVERAGE.md](COVERAGE.md) |
| "Do our pages cover our keywords?" | [COVERAGE.md](COVERAGE.md) |
| Edit an article’s copy, tone or structure | [thulolab-article](../thulolab-article/SKILL.md#which-skill-leads) |
| Write, rewrite or deepen an article, review its flow or audit its internal links | [thulolab-article](../thulolab-article/SKILL.md) leads one article. It uses [ARTICLE.md](ARTICLE.md) for search and [VERIFY.md](VERIFY.md) for independent review. |
| Add true stories, case studies or research, or decide `nofollow` for an outside link | [SOURCES.md](SOURCES.md) |
| Find what people really ask, in forums | [FORUMS.md](FORUMS.md) |
| Change another kind of page | [CONTENT.md](CONTENT.md), then [VERIFY.md](VERIFY.md), then steps 1 to 3 below |
| Judge a finished article | [Combined review](../thulolab-article/REVIEW.md) including [independent checks](VERIFY.md) |
| Set up or change the checks on a site | [GATE.md](GATE.md), rule list in [RULES.md](RULES.md) |
| Schedule pages, deploys, IndexNow, Bing | [PUBLISHING.md](PUBLISHING.md) |
| A deploy went out, or the monthly technical pass | [LIVE.md](LIVE.md) |
| Something passed every check and was still wrong | [FAILURES.md](FAILURES.md) |

## Verification ladder

Every site change climbs the rungs in order. A rung is passed when its command exits 0 and you have read its output.

1. **Staged.** The pre-commit hook runs the source rules on the staged pages and refuses a baseline that grew. While drafting, run only this rung.
2. **Settled.** Once the text is final, run the site's whole `verify` command once: quoted source text, build, page checks, checklist coverage, the gate, unit tests, then the release-day build ([GATE.md](GATE.md#the-verify-command)). Read the counts: the gate must name a page count above zero.
3. **Seen.** `scripts/view-page.mjs` on the changed pages (add `--article` for articles), then your own eyes on its pictures, dark too when the site has it. Put them in the PR.
4. **Deployed.** After the authorized release, prove a production build ran for the released commit, then `verify-live.mjs` exits 0 with every changed URL and a sentence from it ([LIVE.md](LIVE.md#right-after-a-deploy)).
5. **Submitted.** Read the index job's log and find the URLs it sent. A green job with zero URLs is a failure ([PUBLISHING.md](PUBLISHING.md#index-submission)).
6. **Indexed.** One to four weeks later, URL Inspection in Search Console and Bing's crawl date for the same URLs.
7. **Answered.** On the page's re-ask date, ask its prompts again, word for word, run `check-answers.mjs`, and write the result beside the reason the page was built ([AEO.md](AEO.md#re-ask)).

Report the highest rung reached and name the rungs still waiting, with their dates. For a held page, record the release prerequisite. A merge alone proves neither deployment nor a visible page.

## Always in force

- Outward actions (merge, submit to a directory, post, email, change Search Console or Bing settings) wait for the owner's yes. Reading, drafting, branches and PRs do not.
- Record a manual task's date only after doing the task.
- Every claim about the app is true of the version people can download today. A page about an unreleased feature is dated after the release that makes it true.
- Facts about another app come from its listing or site, read on a dated day, and the page says when.
- A rule a script can decide belongs in the gate or in `scripts/`. A line of prose is for what only judgement can settle.
- When a mistake passes the checks, tighten the rule and add the test that catches it before fixing the page.
- Keys stay in the Keychain or CI secrets. Read one inside the command that uses it and scrub it from error text.
- Generated images and PDFs go through `thulolab-ai-marks`; store listing words belong to `thulolab-aso`.
