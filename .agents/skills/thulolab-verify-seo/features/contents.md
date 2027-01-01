# Rendered article contents

## Sub-features

Read the opening, choose a section, recover from a wrong choice and reach a reusable resource.

## How to get to it (user POV)

Open a built article. Find the first useful answer and the list of destinations. Use the last link and then return to the menu.

## Driving it with verify.py

Run `verify.py contents`. It needs Chrome and the site packages. It opens the home page and an article of the built site at both widths, keeps the pictures, and plants a page wider than the screen with a dead link and a page that is not in the build. The played article has no contents list, so the taps on one are covered by the fixtures of the browser tests. Then it runs the browser tests and requires `skipped 0`.

To run the tests alone, use `node --test scripts/tests/view-page.test.mjs` with Chrome installed. Set `CHROME` when it is not in the default macOS folder. Require `skipped 0` and check the passing four-section case and the planted late failure. For an actual site run the command in VERIFY.md step 7 from the site checkout. Compare the destination count and the numbered images at both widths against the visible outline. Keep the timestamped proof folder.

Two visible navigation lists inside the article, each with at least three fragment links, must fail. Check the test "a second list of places".

The checker clicks a folded summary and can retry. Confirm a single tap by hand. One that stays shut must fail. Check the test "a folded contents list".

## Gotchas

The article fixtures use 390 px. Check the real page at both widths. Inspect the wide table test for clipped text. Without Chrome the tests skip and still exit 0. A skipped test offers no proof. The automatic clicks check the destination and its visibility. They come from a script, so a link that Tab cannot reach still passes, and so does a menu that needs two taps. Check keyboard focus, return links, direct links to a section and copy results separately on the actual page: Tab to the menu, open it with Enter, follow the last link, then Tab on. The next stop must be inside that section.
