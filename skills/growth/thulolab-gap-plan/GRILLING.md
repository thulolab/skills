# Grilling for the plan

## The grilling rule

One fork per question, asked the moment the work meets it. Every question:

- puts the recommendation first, with its reason in one plain sentence;
- explains the choice with a named person and real numbers taken from the teardown and this repo, saying what happens to them, and two examples pulling opposite ways when the call is close;
- states the platform limit behind it, if one shapes the options;
- uses only words the owner has used. When the owner answers "I don't know what you mean", rewrite the question around an example and ask again.

Record each answer with the date in the place step 5 names. The owner makes design calls; follow the pick without relitigating it.

## Intake (step 1)

- Which teardown folder, at which version?
- Which of our apps, at which version? Default: the app in this repo.
- What decision does this feed: a launch plan, a price change, one feature, a pivot?
- Anything off limits (a rival feature already ruled out, a market we skip)?

## Mid-run (steps 3 and 4)

Ask the owner when:

- a load-bearing claim is below CONFIRMED and its device check is open;
- a platform limit changes what the owner asked for (the owner asks for a platform the API does not run on);
- the owner's brief and the app's glossary disagree (the brief uses a word `CONTEXT.md` replaces);
- the teardown and this repo disagree about a fact the plan needs.

## Decisions (step 5)

Ask each that the gap map touches, recommendation first:

- **Voice and framing**: how the rival speaks versus our glossary; which words change.
- **Price**: our ladder against the rival's live listing; what to test, in steps.
- **Offer placement**: where the paywall appears, and whether onboarding shows it.
- **Paywall vendor**: native StoreKit 2, or a remote paywall over StoreKit 2.
- **Core mechanism**: which of the rival's modes and limits we match, and what stays free.
- **Retention**: which loops and notifications we build, and their cadence.
- **Tracking**: which events we record, under the consent rules of `thulolab-apple-ecosystem`.
- **Platform scope**: which devices at launch, which later, which never, each with the API limit that decides it.

## After (step 8)

- Which open device checks should run first?
- Which P0 item goes to `/to-spec` first?
