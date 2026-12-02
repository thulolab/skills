# Lessons from past teardowns

## Opal 4.25 for Wait Upon (2026-12-02)

Five decoder subagents read the decrypted IPA in parallel; the files are in `thulolab/waitupon` under `docs/research/opal/`.

- **Live prices beat the binary.** The first draft priced Opal from its `.storekit` file, a test superset. The live US listing showed yearly $99.99 and monthly $19.99. Read the listing before writing any price.
- **The owner's device use outranks the binary.** The decode marked "one toggle blocks the app and its website" INFERRED. The owner had used Opal and saw Instagram blocked in the app, in Safari, in Chrome and in notifications. Ask the owner what they saw before labelling a claim INFERRED in the final files.
- **Absence can be proven.** No binary linked NetworkExtension, so Opal does no DNS, VPN or IP blocking: everything is Screen Time. Check every binary, extensions included.
- **Check platform limits before scoping.** The owner asked for blocking on Mac, Watch and iPad. Apple's docs show `requestAuthorization(for: .individual)` on iOS and iPadOS only, and watchOS has no blocking API. Fetch the doc page; state the limit in the question.
- **Name the hidden-data problem early.** Apple's picker returns sealed tokens, not app names, so "guard the app's website too" needs a way to learn the name. The first question about it used jargon and the owner could not answer it; the rewrite used Maya and a sealed envelope.
- **Brief and glossary can disagree.** The owner's brief said guilt and repentance; the app's `CONTEXT.md` said grace. Surface the clash as a decision, and update `CONTEXT.md` once decided (here: grace with an honest count).
- **Count what a job really covered.** A keyword check was reported as "US done (115 searches)" when it was 5 phrases across 23 markets. Read the job's own counts before writing them down.
- **A server that times out is a gap, not a skip.** RespectASO timed out all session; say so in the README and finish it when it connects.
- **Research branch, then spec.** The owner said "start it" and then pulled back: the teardown ends at a plan, and the build starts from `/to-spec`.
