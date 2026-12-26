# Rendered article contents

## Sub-features

Read the opening, choose a section, recover from a wrong choice and reach a reusable resource.

## How to get to it (user POV)

Open a built article. Find the first useful answer and the list of destinations. Use the last link and then return to the menu.

## Driving it with view-page.mjs

Run `node --test scripts/tests/view-page.test.mjs` with Chrome installed. Check the passing four-section case and the planted late failure. For an actual site run the command in VERIFY.md step 7 from the site checkout. Compare the destination count and the numbered images at both widths against the visible outline. Keep the timestamped proof folder.

For a page with a local choice list, expect one numbered choice picture per option and width. Verify the final option as well as the first. The planted collection fixture must fail for an unlisted group, a caption without application and duplicated explanations.

## Gotchas

Missing Chrome skips browser tests. A skipped test offers no proof. The automatic clicks check the destination and its visibility. Check keyboard focus, return links, and copy results separately on the actual page.
