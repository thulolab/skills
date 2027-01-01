# What the proofs take on trust

| Name in the registry | Taken on trust | Guarded by |
|---|---|---|
| csv-adapter, json-adapter | `scripts/assurance/<area>.py` reads each file into the record the proof talks about | tests with broken numbers, repeated fields, NaN, missing cells and long decimals |
| page-identity | `addresses.py` gives two addresses one name only when they lead to one page: without fragment, scheme, standard port, closing slash, `index.html`, dot steps and needless escapes. Another query, letter case in the path or subdomain is another page, and no script knows better | tests with ten spellings of one page and eight addresses that stay apart, in `opportunities.py` and the checker |
| split-impressions | Search Console counts a search that showed two addresses of one page once for each, and no export says how often that happened. The sum of impressions can be too high for that reason | none. The certificate names it under what is not claimed, and GUERRILLA.md tells the reader |
| interned-names | the adapter gives two names one number only when they are the same name. People are compared by `person` in `reading.py`, without case, extra spaces and the way an accent is stored | tests with a reviewer who checks himself and one person in two roles |
| terms-are-the-owners | the buyer prompts, limits and hosts in `answer-audit.json` are the ones in the owner's config | `check-answers.mjs --certify` copies them, and a domain outside them is refused |
| readers-are-people | each name in a record is one person with a fresh mind who wrote that reading | none, so every mark stays JUDGED |
| readings-kept | nobody deletes a reading or moves it out of `readings/` before the certificate | none. A reading that is gone leaves no trace. Every file that is still there has to be in a panel, whatever its name |
| lists-are-the-sites | the `release.json`, `published-urls.txt` or `released-pages.txt` that `listed` names is the one the site's own commands wrote | its bytes are an input of the certificate. A list written by hand passes |
| calendar-ordinals | Python counts calendar days correctly. The day of a certificate is a local day and moments are in UTC, so a `lifecycle` record may be up to the end of the next UTC day, and `SEO-AEO-011` and `SEO-ART-010` let an answer or a search be one day ahead, and no more. The kit takes the earlier of the local and the UTC day, `certificateDay` in `release.ts`, for the day of a certificate and of each line, group and yes in the page record. Another machine west of the writer can refuse a new line until its own midnight | tests with a short, repeated and broken period, with answers and searches one and two days ahead, and `seo-certificate-day.test.mjs` with a fixed clock in Los Angeles, Auckland and UTC |
| source-envelopes | the gate, the exports and the earlier run say what happened | each source's digest, checked before the run is scored |
| retired-list | `seo/retired-urls.json` holds only addresses somebody meant to take out of search | the page is named in the report as removed, never dropped in silence |
| float-rounding | a number in the report may be off by 0.000000001 from the exact fraction | stated in the rule, and a planted point more is refused |
| report-bytes | `scorecard_parts.py` writes a report as the same bytes as `stable` in the scorecard, and two reports never share a SHA-256 digest | one value of every kind is compared with the script, 180 random reports have to agree, and a wrong byte refuses a sound report, never the reverse |
| dafny-verifier | Dafny 4.11.0 and its Z3 accept only true statements | pinned archive with a checksum |
| dafny-python-translation | the generated Python does what the proved source says | planted faults in the real script, random exports |
| python-runtime | Python 3.9 or newer runs it as written | installed-copy test on each Python found |
| programs-on-the-path | the `node`, `python3` and `git` found on the PATH, and the standard library of that Python, are the real ones. Somebody who can put another program first on the PATH can print any verdict | none. Every file in `scripts/assurance` has to be in a manifest, so a module added there cannot stand in for one of Python |
| tlc-explores-all | TLC visits every state within the bounds | pinned jar with a checksum, state count pinned in the registry |
| history-left-to-read | the `history.json` that a rebuild replaces still lists the runs it knew. When it is gone, unreadable or had a name taken out by hand, nobody can know which run vanished before, and its place can be given again, nor whether a run that still opens was rewritten | the rebuild keeps the highest place and every name it can read, and prints when it could read none |
| run-store-correspondence | `runs.mjs` orders and prunes as the proved rule does | every list of up to 4 runs, named with and without milliseconds, and the 128 file names that `runs.mjs` and `history.py` have to read alike, compared by `prove-seo.mjs correspondence` |
| one-writer-lock | one run, refresh, settlement or upgrade at a time writes for a site | the `lock` area. `budget` without `--settle` writes only its statement and takes no site lock |
| provider-bill-inside-the-hold | a provider never bills more than the limit sent with the ask | not guaranteed: claude checks it while it works. A larger bill stops all paid asks, and the owner accepts the risk with `acceptOverrun` |
| spending-copy | nobody deletes the ledgers together with `spending/ledgers.json`, and an ask made after the last statement stays in its ledger | tests delete a ledger, the folder, an ask and a hold. What no copy holds, nobody can miss |
| budget-correspondence | `budget.mjs` admits and adds up as the proved rule does | 96,644 ledgers of up to 3 asks, and 51,200 pairs of an earlier and a later ask, compared by `prove-seo.mjs correspondence` |
| sqlite-exclusive | `BEGIN EXCLUSIVE` admits one connection, and the system frees it when the process dies | eight competing processes, a paused one and a killed one in `seo-lock-recovery.test.mjs` |
| local-state-folder | the state folder is on a local disk used by one machine | stated in SCORECARD.md, not checked |
| atomic-rename, fsync-durable | a rename on a local disk happens whole or not at all, and synced data survives | the file and its folder are synced before the run counts as stored |
| trends-zero | a 0, `<1` or empty cell in a Trends export means too few searches to count | FORECAST.md says so, and tests hold it |
| nested-certificate | `certify.mjs` checks the certificate of a list, an earlier audit or any source of a report before the checker reads it | tests with a missing, stale, edited and borrowed certificate. A list's rules are checked again inside the proved checker |
| same-day-readings | the count and the inspected pages of one reading were taken in one sitting, so a state read from a page also holds in the count | INDEX-LOSS.md says so. A count below what the pages show is `UNKNOWN` |
| removal-list | pages listed as removed were taken out on purpose, and either that list or the list of new pages is whole | each entry needs a date and a reason. Pages missing from both lists are seen only when the number of eligible pages moved |
| lookup-approval | the owner really gave the yes that `approval` holds, the bill in `charged` is the real one, also where it says nothing was paid, and one yes is not used again in a record outside the site's `seo` folder, or in one that was deleted, because nobody can see those | none. COVERAGE.md says never to write an approval for them. A yes copied inside that folder is found by its content, and the name in it as `person` reads it |
| lookup-runs-outside | the paid lookup runs in another tool, inside the limits of the quote | the row count and the bill of each source are compared with the quote afterwards |
| build-matched | `coverage.py` reads the build and finds each phrase as a reader would | it reads the folder it is given, and nobody checks that this is the live build. Tests with accents, other scripts, hidden, moved and unreadable pages. A page whose title, h1 or description says the phrase has to be considered |
| judged-facts | fit, served, missing, needs, the groups and the value of a promise are a person's judgement | the record names who judged and when |
| declared-comparison | a page that compares us with others says so in `compares` | none. CONTENT.md asks for it, and the reviewer reads the page |
| report-statements | `report_offers.py` takes each value from the right field of a certified output, and the sentence around it says what the field means | every kind is drafted from a real certified output in the tests. The proof refuses a figure, a promise or a result in the sentence itself |
| reading-day | `report_days.py` takes the day a source was read from the right field, and that day is true. It is typed, or the last day of an export, and for searches the end of the newest Search Console period behind each group | tests hold the day of every kind and of every part of a scorecard, and issue five kinds again months later. An article verdict, a release plan and a page on no rung hold no day, so no open advice may rest on them alone |
| editorial-reader | `reader` is another person, who read the typed words for a claim that the word list does not know | none. Typed words stay JUDGED or UNKNOWN |
| sha256 | two different files never share a digest | none |
| kit-correspondence | `page-groups.ts` agrees with the proved checker beyond the cases compared | every case of a small world, 32 planted faults. `check --certify` lets the shipped checker judge the files of the site again |
| baseline-correspondence | `baseline.ts` agrees with the proved rule beyond the cases compared | 37,824 cases of a small world, 23 planted faults |
| baseline-adapter | `baseline-files.ts` reads both files and the git reference into the record the proof talks about | tests with a missing reference, a lost, emptied, older and hand-edited file |
| baseline-run | the run in `baseline-change.json` is what the checker saw that day, `before.json` is the file that git held, and the day is true | the kit writes all three in the command that changes the baseline. Tests edit the run, the name, the day and the file. None for `before.json`: a fault typed in just before a prune is certified, and `--baseline-vs` refuses it |
| fault-identity | one message with its numbers taken out is one fault, and two faults never share it | tests with two pictures, a repeat and a changed number. All dashes on a page share one message, and `check-schema.ts` compares how many faults the baseline names and not which |
| schedule-correspondence | `release-plan.ts` plans and judges as the proved rule does beyond the cases compared | 11,596 plans compared by `prove-seo.mjs schedule`, 14 planted faults. The shipped checker judges each real plan again |
| public-pages-correspondence | `public-pages.ts` finds what the proved rule finds beyond the cases compared | 4,888 releases that reach all 22 rules, 38 planted faults. The shipped checker judges each certified release again |
| public-pages-reader | `public-pages-read.ts` reads the built HTML, sitemaps, feeds, redirects, headers and robots file as they are | 28 faults planted in the files of a built site. `--check` reads the build a second time and compares |
| ladder-recorder | `lifecycle.mjs` writes down the command, its exit code, the text and the build as they were | a journey from draft to submission with a failed verify, an older page on the host and a changed text |
| outside-observations | the host, Google and the index job showed what was written down, and the deployment ended at that moment | `verify-live.mjs` reads the page itself. The deployment, the crawl and the canonical are typed |
| owner-release-yes | the owner really said the yes that `authorised` holds | none. LIFECYCLE.md says never to write one for them |
| no-older-build | nobody puts an older build live between the deployment and a later submission or crawl | none. The mutant `an-older-build-goes-live-again` shows that the claim fails without it |
| page-sources | `page.json` names every file that holds the words of the page | none. A shared layout is not followed |
| release-correspondence | `release.ts` and `release-pace.ts` decide as the proved rule does beyond the cases compared | every site of up to two articles in a small world, 3,520 sets of recorded days, 19 planted faults. The shipped checker judges each certified list again |
| reviewed-text | the person named in a review read the text with that digest. `migrate` takes their word for an older review | the digest covers the title, the description and the body. Another line of the front matter, such as `lede`, can change without a new review |
| article-adapter | the front matter, `alternates`, the review file and the limits are read as they are | kit tests with queued, undated, impossible, unreviewed and live but queued articles. The certificate of a plan holds no recorded day, so only the planner refuses a live article in the queue. `seo/release/articles.json` is written by the same reader and is not compared with the files again |
| one-person-recovers | one person runs `--recover` at a time, and nobody saves an article in the instant between the check and the write | none |
| build-adapter | `page-groups-record.ts` reads pages, translations, articles and redirects from the build as they are | tests on built sites |
| state-adapter | the JSON and the list of released pages are read into the record the proof talks about | tests with lost, broken and older files |
| owner-approval | the name and day of a new group, and the name, date and numbers in an approval, are true | none. The digest of the evidence file is compared, and its content is not read |
| recorded-days | the day in a new line of `seo/released-pages.txt` is the one `--write-urls` wrote, from the clock of that machine, and the page went live about then | a day in an earlier commit cannot change, and one that has not come is refused. An older day typed into a new line is not seen, and an article that moves in with `migrate` keeps its typed day |
| git-history | nobody rewrites the record files or a baseline together with the commit that held them | `--baseline-vs` in the commit hook, which the kit installs, and on each PR, which is the site's own CI job |
| live-list | the list given to `page-groups.ts migrate --live` holds only addresses that were live. Each one raises a frozen limit | none. Only the first adoption reads it, and `started.from` names the file |
| published-list | nobody takes a line out of `seo/published-urls.txt` | none. With the line gone, a lost address is not reported |
| upgrade-record | nobody edits `upgrade.json` by hand, and a site keeps it in git | a changed legacy file fails its digest, and a record that git knows and the folder lacks is refused |
| upgrade-writer | nobody edits a record in the instant between the last check and the write | the scorecard lock, and digests read again before the first write |

A certificate also takes the export itself on trust. It shows who issued it nowhere.

## What the drift check does not see

- A file that covered code reaches through a second import, by starting a process, or under a computed name. Only direct imports are compared.
- A writer of a protected file that builds its name or its write call at run time.
- Whether the named reviewer read the changes, or whether the reason is true.
- A covered function whose meaning changed elsewhere: it finds that a function is gone, not that another one does its work now.
