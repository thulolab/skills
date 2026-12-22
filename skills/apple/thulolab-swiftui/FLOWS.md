# Flows: onboarding, asks and pages between steps

House defaults learned from two apps in December 2026. The machine behind a flow belongs to `thulolab-state-machines`; this page says what the person should meet.

## A refusal is planned

- Every ask (permission, purchase, rating, sign-in) has a designed next page for "no", and it leads somewhere useful.
- Ask again at a moment that explains itself, a limited number of times, then leave a quiet entry in Settings. A system prompt denied once cannot appear again, so the later ask opens the Settings page.
- "Not now" and a system "Don't Allow" are different answers with different schedules. Store each: how many times, when, and when the next ask is due. House default after "not now": two more automatic asks, days apart and tied to use, then only a button.
- Someone sent to Settings to allow what they asked for comes back to it switched on. Someone who allowed it for another reason is not signed up silently.
- Permission given for one thing (a trial reminder) is not consent to another (a daily one).
- Walk the refused path on a fresh install before calling the flow done.

## Pages that appear on their own

A rating ask, What's New, a widget tip or an offer all compete for the moment between two steps. One pure machine decides, from one ordered list:

- At most one automatic page per change of step.
- Caps are explicit: how many a day, and how many quiet steps between two asks. Purchase pages the person opened sit outside the caps.
- "Seen", its event and its cap are recorded together when the page is on screen, never when it is picked. An interrupted page is still waiting.
- A direct launch (widget, notification, link, Siri) goes straight to its destination and shows nothing on the way.
- A page held back by a purchase or a launch is shown once later, or dropped by rule.
- Each page carries a token from offer to answer, and every effect (seen, analytics, dismissal) checks it first, so a late callback from a closed page changes nothing. A timer is a late callback too: a newer link cancels one that is about to open an older destination.
- A lower page must not use up the slot of an ask that is only waiting for a lock to open. Observed in review: a free player finishing one step a day would never have been asked for a rating.
- An active purchase outranks a direct launch. Keep the latest destination in memory, open it if the person leaves without buying, drop it if they buy.
- Synced history merges by the time things happened, not by a device's own counter, and remembers the highest step already settled, so an old copy brings nothing back.
- The state survives a relaunch halfway, and a rating already asked stays recorded across installs where the platform allows it.

Test the ordering as a table over (last page, gap, day count, version, launch kind). Then test the triggers through the real app, because the table passes even when nothing asks the machine: a return from the background the next morning, a killed app between earning a page and seeing it, a link opened while a page is up, and two devices with different histories. A test that calls the decision itself proves only the decision.

## Daily notifications

- Send near the median time the person usually opens the app, once there is enough history, and spread the times until then. Odd minutes read better than :00 and :30.
- Each one gives a reason to open: a question or the next step, not a plain quote. Draw title and body from large lists and never repeat a pair the person has seen.
- Choose by what they have done and what is next. Tapping opens the promised step, not one already finished.
- Before building, simulate the schedule in a script over many invented people (when they play, how often they stop) and read who gets too many and who gets none. The numbers are guesses about people, so use them to compare schedules, not to forecast.
- Show the owner the final text of every notification, in a page that looks like a phone, before it ships.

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
