# Flows: onboarding, asks and pages between steps

House defaults learned from two apps in December 2026. The machine behind a flow belongs to `thulolab-state-machines`; this page says what the person should meet.

## A refusal is planned

- Every ask (permission, purchase, rating, sign-in) has a designed next page for "no", and it leads somewhere useful.
- Ask again at a moment that explains itself, a limited number of times, then leave a quiet entry in Settings. A system prompt denied once cannot appear again, so the later ask opens the Settings page.
- Walk the refused path on a fresh install before calling the flow done.

## Pages that appear on their own

A rating ask, What's New, a widget tip or an offer all compete for the moment between two steps. One pure machine decides, from one ordered list:

- At most one automatic page per change of step.
- Caps are explicit: how many a day, and how many quiet steps between two asks. Purchase pages the person opened sit outside the caps.
- "Seen" is recorded when the page is on screen, never when it is scheduled.
- A direct launch (widget, notification, link, Siri) goes straight to its destination and shows nothing on the way.
- A page held back by a purchase or a launch is shown once later, or dropped by rule.
- Each page carries a token, so a late callback from a closed page changes nothing.
- The state survives a relaunch halfway, and a rating already asked stays recorded across installs where the platform allows it.

Test the ordering as a table over (last page, gap, day count, version, launch kind).

## Onboarding

- Teach by doing: the person performs the core action inside onboarding.
- Collect what widgets and the home screen need during onboarding, so neither starts empty.
- Keep a review page: every screen, per device and language, in one HTML file with a feedback box per image and a copy button. The owner reviews that instead of scattered screenshots.

## Matching a design

- Find the approved design file first, then match its copy, type, sizes and spacing exactly. Given numbers are used as given.
- When the owner names a reference app, look at that app before asking a design question, cite what it does, and compare again once built.
- A paywall or page edited remotely is shared: say so before changing it, because others may be using it.

## Done when

- Every ask has a walked "no" path.
- The new, free and paying person each reach the end from a fresh install.
- The changed screens hold on a small home-button iPhone, a large iPhone, an iPad when supported, and the foldable, at the largest supported text size and in the longest shipped language.
