# How far has one page come?

One folder follows one page or article, in the site's repo: `seo/lifecycle/<page>/`. `lifecycle.mjs` keeps the record of each rung there, works out the highest one and certifies it. Never write a rung by hand, and never name one that `report` does not show as `done`.

## Start

```sh
node "$SKILL/scripts/lifecycle.mjs" start --page seo/lifecycle/basil --by "<name>" \
  --url https://example.com/basil/ --source content/basil.md \
  --prompt "How often do I water basil?" --skip "indexed=no Search Console access"
```

- **`--source`**: every file that holds the words of this page, the article first. A change in any of them takes every rung down, so leave none out.
- **`--prompt`**: what to ask the assistants again, word for word. When the page needs no such check, say why with `--skip "answered=<reason>"`. One of the two is required.
- **`--skip`**: only `submitted`, `indexed` and `answered`, when nobody on this project can reach the provider. It is shown as out of scope with its reason and is never counted as done. Being slow or busy is no reason: leave that rung open.

## When to move a rung

Run each step from the site folder with the same `--page`. It prints the whole ladder and exits 0 only when its own rung is done.

| Rung | Move it when | Step | What it rests on |
|---|---|---|---|
| staged | the draft is in the index, before the commit | `staged`, or `staged --base <ref>` after it | the site's staged check, simulated here |
| settled | the text is final and committed | `settled` | `bun run verify`, and the [certified build](PUBLISHING.md#certify-a-build). Uncommitted changes are refused |
| seen | settled is done | `look`, open the pictures, then `seen --by "<who looked>"` | the pictures of that build, and a JUDGED look |
| deployed | the production build of that commit has ended | `deployed --deployment <build url> --commit <full sha> --on <moment it ended>` | `verify-live.mjs`, which compares the live page with the built one. A merge or a preview is no deployment |
| submitted | the index job has run after the deployment | `submitted` | this address in `seo/indexnow.json`, accepted, with nothing waiting |
| indexed | 7 days or more later | `indexed --readings seo/index/<month> --canonical <url Google names> --crawled <last crawl>` | the certified [index comparison](INDEX-LOSS.md), and a crawl after the deployment |
| answered | 14 to 28 days later | `answered --audit <answers-date folder>` | the certified answer audit with every prompt of the page |

- **An article** also needs `reviewed --article <work folder>` after `finish.mjs` certified its verdict. The verdict must be on the exact text of the first source.
- **A page with a release date** gets `planned --schedule seo/schedules/<folder>`. Until the build releases it, it stops at settled.
- **Options for `verify-live.mjs`**, such as the crawler policy or `--moved`, go after `--`.
- **The crawl and the canonical** come from URL Inspection: `lastCrawlTime` and `googleCanonical`.

## What the owner allowed

A release and a submission each need the owner's yes to this exact text, given before it happened:

```sh
node "$SKILL/scripts/lifecycle.mjs" yes --page seo/lifecycle/basil --act release --by "<owner>"
```

Record it only after the owner said it in this project, with `--on` when it was earlier. Never record one for them. A changed text needs a new yes. The step records a yes and does nothing outside.

## Report

```sh
node "$SKILL/scripts/lifecycle.mjs" report --page seo/lifecycle/basil --need deployed
node "$SKILL/scripts/certify.mjs" check --kind lifecycle --bundle seo/lifecycle/basil
```

`report` also names the day of the reading that supports the highest rung. Running it again does not move that day, and neither does a submission or an index reading that did not pass. For `answered` it is the day of the oldest answer to a prompt of this page. For newer evidence, run the step of that rung again: `deployed` opens the live page, `indexed` takes a new index reading.

Give the owner the highest rung and that day, each open one with its reason and its day, and each one out of scope with its reason. `--need` fails when that rung is not done. Commit the folder and `seo/lifecycle/builds/`.

| It says | Do |
|---|---|
| the text is not the one this was done for | run the step again for this text |
| the host does not serve this text | wait for the right build, or find out why it did not ship. Never settle the older text to match it |
| this belongs to another build | run the step again for the build in `settled` |
| it happened before this text was live, or too soon after | send again with `indexnow.ts --released-today --again`, or wait for the next crawl or the re-ask day. A second change on one day keeps the same date in the sitemap, so the job skips it without `--again` |
| recorded, but an earlier rung is open | close the earlier one. The later record stays |
| `FAIL SEO-LIF-...`, `no valid certificate, so nothing may rest on it` | the folder it names changed. Repair and certify that one first |

The certificate covers this page on the days written down. It does not say that the page is live or indexed today, that nobody put an older build back in between, that a shared layout stayed the same, or that the page will rank. Cited answers are counted apart: an assistant that answered has not yet cited you. An answer whose links nobody could read is `unread`, never a missing link. Capture it again with its sources.
