# Tell the owner what happened

A report for the owner is built from certified records and never typed. `owner-report.mjs` reads each number, date, price and address from the record that holds it, writes the page and certifies it. An edit by hand is refused. Advice that is not in such a report is `UNKNOWN` until somebody can show its evidence, so say that when you give it in a chat.

## Write one

Keep each report in `seo/reports/<date>/`.

1. **Certify the sources first** ([ASSURANCE.md](ASSURANCE.md#certify-an-output)). A scorecard lives outside the site's repo, so copy its `reports/<run id>/` folder, and `spending/` when you report costs, into the report's folder. They hold private search data: keep them out of a public repo.
2. **List what a source can say.** Each entry of `facts` has `say` and `about`, its class, the day it was `read`, the decisions it `backs` and the date it is `due`.
   ```sh
   node "$SKILL/scripts/owner-report.mjs" facts --source seo/opportunities/2027-01
   ```
3. **Write `owner-report.json`** in the report's folder. An id is one capital letter and one to three digits.
   ```json
   {
     "version": 1,
     "writer": "Ana",
     "reader": "Bo",
     "sources": [{ "id": "S1", "folder": "../../opportunities/2027-01" }],
     "facts": [{ "id": "F1", "source": "S1", "say": "rule", "about": "https://example.com/basil/" }],
     "recommendations": [{
       "id": "A1", "about": "https://example.com/basil/", "decision": "test a new title",
       "action": "write a title that names the plant", "measure": "clicks on the same searches", "reason": "",
       "evidence": ["F1"], "judgement": null, "status": "recommended"
     }],
     "judgements": [{ "id": "J1", "text": "The guide answers what people ask support." }],
     "unknowns": [{ "id": "U1", "text": "Nobody counts sales from the guide.", "blocks": "any claim about sales.", "next": "Ask the store for its referrals." }]
   }
   ```
4. **Have another person read the typed words** for a claim in disguise, such as "the best month so far". Put their name in `reader`. The word list stops numbers, dates, addresses, prices, promises and results. It cannot stop every wording.
5. **Write and read it.**
   ```sh
   node "$SKILL/scripts/owner-report.mjs" write --bundle seo/reports/2027-01 --site example.com
   node "$SKILL/scripts/owner-report.mjs" explain --bundle seo/reports/2027-01 A1
   ```
   `explain` shows where each claim comes from. Leave the id out for all of them.

Done when `write` exits 0. Send `owner-report.md` as it is.

## The rules it enforces

- Facts, judgements and unknowns stand in their own sections, each with its class. Every gap a source names is printed without being asked.
- A share is shown with its whole, and a change with the number before it.
- A recommendation names its page or search, a decision, an action, a measure and evidence about that same subject. `CERTIFIED` beside it means that a checked rule made the decision. Any other decision names one of the `judgements`.
- The review day is never typed. It is the earliest date the evidence holds, or 28 days after the report (house default).
- Open advice rests on facts read at most 35 days ago (house default), counted from the oldest day their source was read and never from its certificate. In a scorecard each fact counts from its own part: a score from the build check, a wrong fact from the oldest answer, search figures from the last day they cover. Issue an old certificate again and the reading stays old: read it again. In a keyword record each group counts from the end of its newest Search Console period with a number, not from the day of the export. An export of 2023 made yesterday is a reading of 2023. An article verdict, a release plan and a page that reached no rung hold no reading day. Show their facts, and rest the advice on a source that was read. A rejected recommendation has a `reason`, and no action or measure. `done` needs the page's [lifecycle](LIFECYCLE.md) fact, and that page is deployed.
- All sources are of one site. Spending also needs the scorecard of that site among the sources.

The report names each source by its id, kind, reading day and certificate, never by its folder or run name.

Words that somebody typed into a source, such as the name of a search or the reason for a skipped rung, are repeated as they stand.

When `write` refuses, follow the rule it names. Never move a number into an opinion to get past it.

## Reports from before

```sh
node "$SKILL/scripts/owner-report.mjs" list --root marketing/
```

It marks each report `CERTIFIED`, `REFUSED` or `LEGACY`, and passes over a folder with a certificate of another kind (`certify.mjs check-all` checks those). A legacy page is free prose that nothing checked. Keep it and read it, and take no number from it into a new report: go back to the source. It exits 1 only when a certified report no longer holds.
