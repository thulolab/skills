# Stories, studies and outside links

## Sub-features

- a record names a true story and a study or figures, or says why the page needs neither,
- each stands in one part with the link to its source, and says who, what was opened and what it does not show,
- each outside link has a relation, and its `rel` on the built page fits it,
- the words of an outside link name what it leads to.

## How to get to it (user POV)

Fill `evidence` and `links` in `record.json` as in SOURCES.md, build the site, and run the record command of VERIFY.md with `--outside-links --page dist/path/index.html`.

## Driving it with verify.py

Run the helper. In the log, `article-evidence.test.mjs` drives the public command with an accepted page and planted faults, and `prove.mjs` of `thulolab-article-sources` ends with "Proved.".

## Gotchas

Without `--page` a page with outside links is refused, because a Markdown plug-in can add marks that the text never shows.

Records written before this rule have no `evidence` and stop verifying until someone adds it. That is intended.

The checker sees that the fields are filled and the words stand together. A made-up story with a real address passes it. The fact reader has to open the source.
