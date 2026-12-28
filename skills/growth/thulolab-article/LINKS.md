# Internal links that help the reader continue

## Map what exists

Use the project's fresh static HTML output. Set ARTICLE to the absolute directory containing this skill, BUILD to the directory served at the domain root, URL to one full canonical URL and WORK to the evidence directory outside the build. Use Python 3.9 or later. From the project root run

```sh
mkdir -p "$WORK"
python3 "$ARTICLE/scripts/links.py" "$BUILD" "$URL" > "$WORK/links-before.json"
cat "$WORK/links-before.json"
```

Exit 1 lists findings. Exit 2 means the check could not run. A new article has no before report. For an existing page preserve the original. Read incoming pages, the shortest route from home, editorial links and separate navigation, translation and related links. List existing fragment IDs from the page itself and check inbound anchors from search reports, documentation, public posts and backlinks where available. A static build sees only links inside that build.

## Choose destinations before writing anchor text

For each decision in the outline, ask what extra help earns a trip away. Find the best existing answer in the right language. Open it and try the task. Prefer a precise section when the answer is buried. Give the minimum needed to finish the current task here. A reader should be able to return without losing the thread.

| Reader's situation | Placement | Test |
|---|---|---|
| Needs a prerequisite before attempting a step | At the first decision that depends on it | Can they tell whether the detour applies to them? |
| Might hit one difficult exception | In the sentence that names the exception | Does the target actually solve that exception? |
| Wants the source behind a claim | On the specific claim or source name | Can they verify it without another search? |
| Has finished and wants a different outcome | At the end or in related reading | Does the next page add something new? |

Write labels that still name the destination when read alone. “Choose a pot with drainage holes” promises a decision. “More tips” could lead anywhere. Cut a distracting link even if the target ranks well. Avoid linking the first few words away before giving any value. Avoid repeating the same destination to fill a quota. Combine closely related choices. For a useful inbound opportunity on another article, record source, placement, proposed wording and reason. Stay within the selected article unless the owner authorized the other edit.

## Check the new build

```sh
python3 "$ARTICLE/scripts/links.py" "$BUILD" "$URL" > "$WORK/links-after.json"
cat "$WORK/links-after.json"
```

Compare reports by source and target. Investigate every lost inbound link, renamed destination, old bookmark, new detour and change in home depth. Preserve linked IDs or use the site's supported anchor migration. Test a direct visit to the old address. Never silently move a link to the top if its label promises a particular answer.

House defaults are four distinct contextual internal pages and three clicks from home. Follow documented site policy where different. Use `--min-links` and `--max-depth` on the standalone audit, and `--home /path/` for a different start. Use the same limits in the final command. If a small site lacks relevant destinations, report the mismatch and useful possibilities. Never pad, change a threshold just to pass, or create extra pages in this run.

The checker reads article content, falling back to main if there is no article. Navigation, header, footer, aside, downloads, language alternatives and in-page jumps earn no body credit. It checks visible HTML links, declared languages and canonicals, noindex, duplicate destinations, some generic English and Spanish labels, ambiguous fragments both ways, and reachability. Inspect CSS visibility, labels in other languages, redirects, browser behavior and actual relevance separately. A site with several article elements needs an isolated article export. For client rendering, export rendered HTML at the real relative paths or report the static proof as unavailable.

## Prove each link helps

For every body row, record its exact target as the key under `record.links`, copy label and destination revision from the report, and write the specific reader need in `need`. The report's top-level revision goes in `record.revision`. A changed page requires another look. Keep a note of any deliberate omission.

At mobile and desktop widths open the article from an incoming page, activate every contextual link, verify the expected answer is visible or easily found, and use Back. Record the action, destination heading and whether the reader resumes at the right passage. Follow shortcuts with keyboard and pointer. Open every promised download. Check the contents list, localized alternative and next reading. A working URL with the wrong answer fails this review. Use the site's browser harness and [the studio view command](../thulolab-seo/VERIFY.md) where supported.

Keep the static and browser results distinct. Missing content, broken fragments, a mismatched language, an excluded page or a missing route sends you back to the specific link. Fix the cause, rebuild and rerun. Use [the final check](REVIEW.md#finish) only after inspecting the report.
