---
name: thulolab-teardown
description: "Take a rival app apart from its decrypted IPA and plan against it: REA decode, content map, gap map, grilled decisions, polish plan. Research only."
disable-model-invocation: true
---

# Rival teardown

A teardown turns one rival app into the files the owner decides from: a content map (what the rival does), a gap map (what we lack, each row with a verdict and ending in a one-on-one comparison) and a polish plan (what to build, each item tied to a studio skill). It ends at the plan; the build starts later from `/to-spec`.

Accuracy is the product. Every name, number and example in the questions and the files comes from this run: the rival's IPA and listing, the repo in the working directory, and the owner's answers. Every claim carries an **evidence label** (CONFIRMED, INFERRED, UNKNOWN, defined in [DECODE.md](DECODE.md)). A **load-bearing** claim is one a decision would rest on, and it must reach CONFIRMED before the owner decides on it.

**Grill** the owner whenever the work meets a fork they own, a load-bearing claim they may have seen for themselves, a platform limit that changes what they asked for, or a word that clashes with the app's glossary. That happens before, during and after the research, as often as the work needs. Every question follows the grilling rule in [GRILLING.md](GRILLING.md).

**The line**: research only. Learn what the rival does from its binary, listing and site, then write every screen, string, asset and price of our app from scratch. Quote at most a short phrase, describe its art and its decompiled logic in words, and put this line at the top of the README.

**The source** is a decrypted IPA of the rival, read statically with REA (`reverse-engineer-anything`) on Ghidra. A teardown without one stops at intake.

## Steps

### 1. Intake

Grill the intake questions in GRILLING.md, then run the Decrypted gate in [DECODE.md](DECODE.md) on the IPA the owner gives.

Then write the **core mechanism** questions into the README stub: what this rival is bought for, turned into the questions brief 01 of DECODE.md must answer.

Done when every executable in the IPA reads `cryptid 0` and a README stub in the output folder (default `docs/research/<rival>/` on a `research/` branch) names the rival with its App Store id, our app and version, the decision this feeds, each source with its path or URL, the core mechanism questions, and the line.

### 2. Scout, then ask

Run a small web search, five to ten queries, for sources the owner did not list: the rival's website and pricing page, help center, web checkout or quiz funnel, changelog, press and funding, job posts that name the stack, review and Reddit complaint themes, SDK trackers. Offer each find to the owner as a research item with what it would answer, its cost (queries, credits, time) and a recommendation. Run only the items the owner picks.

Done when the owner's picks are recorded in the README.

### 3. Decode

Pass the REA and Ghidra gates in DECODE.md, asking the owner to install whichever is missing. Then read the IPA with REA as DECODE.md describes and dispatch its five subagents in the order it gives, each started with a fresh context window and given its brief: core mechanism, money, funnel and retention, stack, and the inventory of our own app. Meanwhile read the live App Store listing yourself for prices and the in-app purchase list, and run the owner's picks from step 2.

Done when each report answers every question in its brief, every claim carries an evidence label with its path and REA Evidence ID, the REA session is exported to `/tmp` and closed, and the live listing prices, with the date read, sit beside any price found in the binary. The binary's `.storekit` file is a test superset of the prices the live listing sells.

### 4. Test the load-bearing claims

List every load-bearing claim. Bring each INFERRED one to CONFIRMED by the cheapest route that works:

1. The platform's own documentation: fetch the page and read availability and limits.
2. The owner's own use of the rival: ask what they saw on their device.
3. A device test: write the exact steps and leave it open.

The owner's device use is evidence the binary cannot give: ask what they saw, surface by surface, before a claim stays INFERRED.

Done when every load-bearing claim is CONFIRMED with its source, demoted, or listed as a device test, and every platform limit that shapes scope is written down as the API, the platforms it runs on, what that rules out, and its doc link.

### 5. Write the content map and gap map

Use the templates in [OUTPUTS.md](OUTPUTS.md). Each gap row gets a verdict: **Close** (build our own version), **Reframe** (meet the same need in our voice) or **Skip** (with the reason).

Done when every content map section is filled or marked not found, every gap row has a verdict and a reason, and the one-on-one comparison closes the gap map.

### 6. Grill the decisions

Walk the decision questions in GRILLING.md, plus every fork steps 4 and 5 raised. Record each answer where the app keeps decisions: glossary terms in `CONTEXT.md`, setup decisions under its decisions heading, scope in the plan.

Done when every decision carries the owner's answer and the date, and every glossary clash is settled in `CONTEXT.md`.

### 7. Write the plan

Sort the work into P0 (before 1.0), P1 (first month) and P2 (later). Each item cites its gap row, the rival evidence, build notes and the thulolab skill that governs the build. End with a do-not-copy list: dark patterns, invented social proof, trackers, and anything that clashes with the glossary.

Done when every Close and Reframe verdict maps to a plan item or a stated deferral, and every item names its skill.

### 8. Store words

Offer the ASO hand-off. If the owner takes it, give the rival to `thulolab-aso`: track it as a rival in Wow Keywords and RespectASO across the app's tracked markets, then run the keyword check under that skill's gates. Write job counts as the job reports them (phrases × markets), and record any server that failed to connect as an open gap.

Done when the rival is tracked and the README links the first read, the owner said skip, or the gap is recorded.

### 9. Hand back

Rewrite the README's five-line answer so it matches the files, and add each miss from this run as a dated line under Misses, naming the step it would change. Commit the folder on the research branch and push. Summarise for the owner: the five lines, the open device tests, the decisions taken and the ones still open. Then offer `/to-spec` for the first P0 item.

Done when the README carries the Misses lines and the branch is pushed.
