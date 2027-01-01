# Stories, studies and outside links

## Sub-features

- a record names a true story and a study or figures, or says why the page needs neither,
- each stands in one part with the link to its source, and says who, what was opened and what it does not show,
- each outside link has a relation, and its `rel` on the built page fits it,
- the words of an outside link name what it leads to,
- a link may lead to one part of a page. Two parts of one page are one source.

## How to get to it (user POV)

Fill `evidence` and `outside` (reserve `links` for internal destinations) in `record.json` as in SOURCES.md, build the site, and run the record command of VERIFY.md with `--outside-links --page dist/path/index.html`.

## Driving it with verify.py

Run `verify.py sources`. The page it accepts has an `evidence.none` reason and no outside link. It refuses a record without `evidence` and a claim marked `unsure`. In the log, `article-evidence.test.mjs` drives the public command with an accepted page and planted faults, and `prove.mjs` of `thulolab-article-sources` ends with "Proved.". `check-quotes.test.mjs` covers the command that compares each quotation with its saved source.

Check `article-told.test.mjs` for the one-sentence mention, incomplete account and two names in one paragraph, names of two letters included. Each array entry needs `named`, `standing` and three distinct excerpts spanning at least 45 words in the source section. For a story use `start/turn/after`. For a study or figures use `did/found/short`, including a digit in `did`. At 1,500 words the array needs three entries, each with a link of its own. These tests call the rule directly and not through the command. A justified `evidence.none` skips this narrative check.

## Gotchas

With `--record` and no `--page`, a page with outside links is refused, because a Markdown plug-in can add marks that the text never shows.

Records written before this rule have no `evidence` and are refused until someone adds it. That is intended.

The checker sees that the fields are filled and the words stand together. A made-up story with a real address passes it. The fact reader has to open the source.
