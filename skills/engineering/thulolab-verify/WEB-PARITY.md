# A website that plays the app's game

When an app's website shows a playable copy of the game, a check holds the copy to the Swift, so a change in the app fails the website until the website follows. Observed working on one app.

## Two kinds of thing, two mechanisms

- **Values** (colours, insets, line widths, letter scale, animation times). A script reads each one out of the Swift with a regex and writes a JSON file plus the site's colour tokens. The page draws from that JSON, so running the script carries a changed value to the website. A value the script can no longer find is an error: check that every parsed number is finite.
- **Rules** (the gesture, matching, hints, pitch). Port them by hand as pure functions, with the Swift tests' cases as the website's tests. The script pins the sha256 of each Swift file a port follows. A changed file fails the check, and the message names the fix: port the change, then run the script to pin the new file.

Run the check in the site's tests and in the repo's commit hook, so it fires on a Swift-only commit too.

## Drawing

- Draw the board as SVG in the app's own points (the board's side on a real phone is the viewBox) and let it scale. Every proportion then holds at any width. Numbers go in as SVG attributes, which a strict Content-Security-Policy allows where it blocks inline styles.
- Render every layer with its classes on the server. The browser script moves layers and toggles `hidden`.
- Match the screen around the board at one point to one CSS pixel, in the app's type and colours.
- On a phone, drop the drawn device: the real phone is the frame.

## Before matching "everything"

- Read what the app does at each moment before adding it to the site. Observed: an owner asked for the app's confetti, and the app had none. Match the app and say so.
- Apple's device bezels are licensed for interface mock-ups, and the licence leaves out website content. Draw the phone in CSS. Re-read the licence at use time.
- Take every label from the app's string catalog in each language.
- Sounds follow `thulolab-sound` (WEB.md).

## What the check cannot prove

It proves the numbers and rule files are current. It does not compare pixels. After any change, look at the page beside an app screenshot in light and dark, at a phone width and a desktop width.
