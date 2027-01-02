---
name: thulolab-seo
description: "Website SEO, site scorecards and AI answer audits (AEO). Use when prioritizing fixes, reporting search and Google AI traffic, branded queries or backlinks, checking citations and recommendations, planning web keywords, changing non-article pages, setting up SEO checks, publishing, submitting to indexes or verifying a deploy."
---

# thulolab SEO and AEO

For a site-wide question, start with the [scorecard](SCORECARD.md). For one known problem, go straight to its row below. AEO means checking what assistants answer. Search traffic, index status and recorded answers each need their own evidence.

Thresholds here are house defaults from two studio sites, dated December 2026. Lines marked observed come from one or two sites and small samples. The site repo's own config wins.

The scorecard and the site's checks need Node 22.18 or a later 22, or Node 24.2 or newer. `node --version` prints yours.

## Route

| Request | Read, then do |
|---|---|
| "How is the site doing?", a weekly report, what to fix first, linking domains, branded demand | [SCORECARD.md](SCORECARD.md) |
| Pages left Google's index, clicks collapsed, or a page is not indexed yet | [INDEX-LOSS.md](INDEX-LOSS.md) before any advice to wait |
| Allow or refuse AI crawlers, or read a Cloudflare bot setting | [Who may crawl](SEARCH.md#who-may-crawl) |
| Google Business Profile or Google reviews | Only for a business that meets customers in person, so an app alone has no place there ([eligibility](https://support.google.com/business/answer/13763036), read 2027-01-01). Where one does, ask every customer and never only the happy ones, and offer nothing for it ([policy](https://support.google.com/contributionpolicy/answer/7400114), read 2027-01-01) |
| Google rankings changed, a Google citation is missing or wrong, or preview settings need review | [SEARCH.md](SEARCH.md) |
| How much traffic came from Google AI Overviews and AI Mode? | [SCORECARD.md](SCORECARD.md#read-the-numbers). Report the subset once. |
| Does an assistant cite, name or recommend us? Is its answer accurate? | [AEO.md](AEO.md). Check recorded answers first. |
| Scorecard target missing, shared rule broken or rendered layout wrong | [Website kit](../thulolab-website/SKILL.md) |
| App Store search or listing change | [ASO](../thulolab-aso/SKILL.md) |
| Guerrilla SEO, quick wins, underperforming pages, organic experiments | [GUERRILLA.md](GUERRILLA.md) |
| Plan upcoming demand, research keywords or schedule seasonal content | [FORECAST.md](FORECAST.md), then [COVERAGE.md](COVERAGE.md) |
| "Do our pages cover our keywords?" | [COVERAGE.md](COVERAGE.md) |
| Rivals get more search traffic, or rank for phrases we do not | [COVERAGE.md](COVERAGE.md#what-rivals-get-that-we-do-not) |
| A landing page for people ready to buy, or a page that compares us with rivals | [The purchase decision](COVERAGE.md#when-the-searcher-is-ready-to-buy), then [the brief](CONTENT.md#record-the-page) |
| A paid place in a list, a sponsor or outreach | [GUERRILLA.md](GUERRILLA.md#select-one-tactic) |
| Pay for a keyword or rival lookup | [A certified quote first](COVERAGE.md#quote-a-paid-lookup) |
| Write or edit a guide, review its voice or audit internal links | [Article](../thulolab-article/SKILL.md#which-skill-leads) leads. Use [ARTICLE.md](ARTICLE.md) for search evidence. |
| Add true stories, case studies or research, or decide `nofollow` for an outside link | [SOURCES.md](SOURCES.md) |
| Find what people really ask, in forums | [FORUMS.md](FORUMS.md) |
| Change another kind of page | [CONTENT.md](CONTENT.md) and its [certified brief](CONTENT.md#record-the-page), then steps 1 to 3 below |
| Judge a finished article | [Combined review](../thulolab-article/REVIEW.md) including [independent checks](VERIFY.md) |
| Decide what a site check should enforce | [GATE.md](GATE.md), rule list in [RULES.md](RULES.md) |
| Schedule pages, deploys, IndexNow, Bing | [PUBLISHING.md](PUBLISHING.md) |
| How far is this page or article, and what comes next? | [LIFECYCLE.md](LIFECYCLE.md) |
| A deploy went out, or the monthly technical pass | [LIVE.md](LIVE.md) |
| Report to the owner, or hand over recommendations | [REPORTS.md](REPORTS.md) |
| Certify an output, or say how sure a claim is | [ASSURANCE.md](ASSURANCE.md) |
| The skill was updated, or a project holds records from before certificates | [UPGRADE.md](UPGRADE.md) |
| Something passed every check and was still wrong | [FAILURES.md](FAILURES.md) |

## Verification ladder

Every site change climbs the rungs in order. A rung is passed when its command exits 0 and you have read its output. For a page or an article, [LIFECYCLE.md](LIFECYCLE.md) records each rung and refuses one that its evidence does not carry.

1. **Staged.** The pre-commit hook runs the source rules on the staged pages and refuses a baseline that grew. While drafting, run only this rung.
2. **Settled.** Once the text is final, run the site's whole `verify` command once: quoted source text, build, page checks, checklist coverage, the gate, unit tests, then the release-day build ([GATE.md](GATE.md#the-verify-command)). Read the counts: the gate must name a page count above zero.
3. **Seen.** `scripts/view-page.mjs` on the changed pages (add `--article` for articles), then your own eyes on its pictures, dark too when the site has it. Put them in the PR.
4. **Deployed.** After the authorized release, prove a production build ran for the released commit, then `verify-live.mjs` exits 0 with every changed URL and a sentence from it ([LIVE.md](LIVE.md#right-after-a-deploy)).
5. **Submitted.** Read the index job's log and find the URLs it sent. A green job with zero URLs is a failure ([PUBLISHING.md](PUBLISHING.md#index-submission)).
6. **Indexed.** One to four weeks later, URL Inspection in Search Console and Bing's crawl date for the same URLs.
7. **Answered.** On the page's re-ask date, ask its prompts again, word for word, run `check-answers.mjs`, and write the result beside the reason the page was built ([AEO.md](AEO.md#re-ask)).

Report what `lifecycle.mjs report` prints: the highest rung, the open ones with their dates, and those out of scope with their reason. A merge alone proves neither deployment nor a visible page.

## Always in force

- Outward actions (merge, submit to a directory, post, email, change Search Console or Bing settings) wait for the owner's yes. Reading, drafting, branches and PRs do not.
- Record a manual task's date only after doing the task.
- Every claim about the app is true of the version people can download today. A page about an unreleased feature is dated after the release that makes it true.
- Facts about another app come from its listing or site, read on a dated day, and the page says when.
- A rule a script can decide belongs in the gate or in `scripts/`. A line of prose is for what only judgement can settle.
- When a mistake passes the checks, tighten the rule and add the test that catches it before fixing the page.
- Keys stay in the Keychain or CI secrets. Read one inside the command that uses it and scrub it from error text.
- Generated images and PDFs go through `thulolab-ai-marks`; store listing words belong to `thulolab-aso`.
