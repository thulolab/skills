---
name: thulolab-teardown
description: "Take a rival app apart and map it against ours: decode, content map, gap map, grilled decisions, polish plan. Research only."
disable-model-invocation: true
---

# Rival teardown

A teardown turns one rival app into four files the owner decides from: a content map (what the rival does), a gap map (what we lack, with a verdict), a polish plan (what to build, tied to the studio skills) and a one-on-one comparison. It builds nothing. The next step after a teardown is a spec (`/to-spec`), never code.

Accuracy is the product. Every claim carries an evidence label, and a decision may rest only on a claim the owner has seen confirmed. **Grill** whenever a step meets a fork the owner owns, a claim a decision would rest on, or a word that clashes with the app's glossary: before, during and after, as often as the work needs. Every question goes through the Grilling rule in [GRILLING.md](GRILLING.md).

## The line

Research only. Read the rival's binary, listing and site to learn what it does; write every screen, string, asset and price of our app from scratch. Quote nothing longer than a short phrase, ship none of its assets, and say so at the top of the README. Read [LESSONS.md](LESSONS.md) once before step 1: it holds what the first teardown (Opal, 2026-12-02) got wrong.

## Steps

### 1. Intake

Grill the intake questions in GRILLING.md: the rival, our app, the decision this feeds, the sources the owner holds, the output folder (default `docs/research/<rival>/` on a `cc/` or `research/` branch).

Done when the README stub names the rival with its App Store id, our app and version, the decision, each source with its path or URL, and the research-only line.

### 2. Scout, then ask

Run a small web search (five to ten queries, no scraping at depth) for sources the owner did not list: the rival's website and pricing page, help center, web checkout or quiz funnel, changelog, press and funding, job posts that name the stack, review and Reddit complaint themes, SDK trackers. Then present each find as a proposed research item with what it would answer, its cost (queries, credits, time) and a recommendation.

Run none of them until the owner picks. Done when the owner's pick list is recorded in the README.

### 3. Know our own app first

Dispatch one subagent with a fresh context window (the inventory brief in [DECODE.md](DECODE.md)) to list what our app does today, read from its code, glossary and docs. Run it in parallel with step 4.

Done when the inventory names every target, guard or feature, price, onboarding step, retention loop and SDK, each with a file path.

### 4. Decode

Unpack the IPA into its own empty folder and read it statically, never run it (recipe in DECODE.md). Dispatch the four decoder subagents in parallel, each with a fresh context window and its brief from DECODE.md: enforcement, money, funnel and retention, stack. Read the live App Store listing yourself for prices and the in-app purchase list. Run the owner's picks from step 2 alongside.

Done when each report answers every question in its brief, every claim carries CONFIRMED, INFERRED or UNKNOWN with its evidence path, and live listing prices sit beside any price found in the binary.

### 5. Test the load-bearing claims

List every claim a likely decision would rest on. For each INFERRED one, in order: check it against the platform's own documentation (fetch the Apple page, read availability and limits); ask the owner what they saw using the rival on a device; or mark it as a device test with the exact steps. Grill here: the owner's own use is evidence the binary cannot give.

Done when every load-bearing claim is CONFIRMED (with its source: doc, owner device, binary), demoted, or listed as a device test, and every platform limit that shapes scope (which OS, which device, which API) is written down.

### 6. Write the content map and gap map

Templates in [OUTPUTS.md](OUTPUTS.md). The gap map gives each row a verdict: **Close** (build our own version), **Reframe** (meet the same need in our voice) or **Skip** (with the reason). It ends with the one-on-one comparison.

Done when every content map section from OUTPUTS.md is filled or marked not found, and every gap row has a verdict and a reason.

### 7. Grill the decisions

Walk the decision questions in GRILLING.md (voice and framing, price, offer placement, paywall vendor, strictness, platform scope) plus any fork steps 5 and 6 raised. Record each answer where the app keeps decisions: glossary terms in `CONTEXT.md`, setup decisions under its decisions heading, scope in the plan.

Done when every decision has the owner's answer with a date, and every glossary clash is settled in `CONTEXT.md` before any copy is written.

### 8. Write the plan

P0 (before 1.0), P1 (first month), P2 (later). Each item cites its gap row, the rival evidence, build notes and the thulolab skill that governs the build. End with a do-not-copy list (dark patterns, invented social proof, trackers, anything that clashes with the glossary).

Done when every Close and Reframe verdict maps to a plan item or a stated deferral, and every item names its skill.

### 9. Store words (if the owner wants it)

Hand the rival to `thulolab-aso`: add it as a rival in Wow Keywords and RespectASO across the app's tracked markets, and run the keyword check. The ASO skill's own gates apply.

Done when the rival is tracked and the README links the first read, or the owner said skip.

### 10. Hand back

Commit the folder on the research branch, push, and summarise: the answers in five lines, the open device tests, the decisions taken and the ones still open. Offer `/to-spec` for the first P0 item.

Done when the branch is pushed and the README's five-line answer matches the files.
