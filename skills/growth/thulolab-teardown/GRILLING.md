# Grilling during a teardown

## The grilling rule

One fork per question, asked the moment the work meets it. Every question:

- puts the recommendation first, with its reason in one plain sentence;
- explains the choice with a named person and real numbers from this run's findings, saying what happens to them, and two examples pulling opposite ways when the call is close;
- states the platform limit behind it, if one shapes the options;
- uses only words the owner has used. When the owner answers "I don't know what you mean", rewrite the question around an example and ask again.

Record each answer with the date in the place step 6 names. The owner makes design calls; follow the pick without relitigating it.

## Intake (step 1)

- Which rival, by App Store link? Which of our apps, at which version?
- What decision does this feed: a launch plan, a price change, one feature, a pivot?
- Where is the decrypted IPA, at the version the live listing sells? It is required: the teardown stops here without it.
- What is the rival bought for, in your words? This becomes the core mechanism questions.
- What other sources do you hold: your own use of the app, screenshots, a web funnel login?
- Where should the files go, and on which branch?
- Anything off limits (a rival feature you already ruled out, a market you skip)?

## Scout (step 2)

For each proposed research item: what it answers, what it costs, recommendation. Ask once, as a multi-select.

## Mid-run (steps 3 and 4)

Ask the owner when:

- a load-bearing claim is INFERRED and the owner may have used the rival (ask what they saw on their device, one surface at a time);
- a platform limit changes what the owner asked for (the owner asks for a platform the API does not run on);
- the owner's brief and the app's glossary disagree (the brief uses a word `CONTEXT.md` replaces);
- a source turns out weaker than assumed (the `.storekit` prices are a test superset, not the live list);
- a preflight gate fails: an encrypted binary, or REA or Ghidra missing. Ask to install, recommendation first.

## Decisions (step 6)

Ask each that the gap map touches, recommendation first:

- **Voice and framing**: how the rival speaks versus our glossary; which words change.
- **Price**: our ladder against the rival's live listing; what to test, in steps.
- **Offer placement**: where the paywall appears, and whether onboarding shows it.
- **Paywall vendor**: native StoreKit 2, or a remote paywall over StoreKit 2.
- **Core mechanism**: which of the rival's modes and limits we match, and what stays free.
- **Platform scope**: which devices at launch, which later, which never, each with the API limit that decides it.
- **Linking and data**: any choice where the platform hides data the feature needs.

## After (step 9)

- Which open device tests should run first?
- Which P0 item goes to `/to-spec` first?
