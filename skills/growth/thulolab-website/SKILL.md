---
name: thulolab-website
description: "Website kit for studio Astro sites on Cloudflare: install it, upgrade it, change its checks, and hold every site's copy against drift. Use when reviewing a rendered guide's copy and layout, installing or upgrading the kit, changing a kit check, adding a rule only one site needs, wiring a site deploy or the shared cron, or when check-kit or install.mjs --check fails."
---

# thulolab website kit

Every studio site is Astro in `website/` of its app repo, deployed by Cloudflare Workers Builds. The code that holds it is one **kit**: `assets/kit/` and `assets/hooks/` here, copied into each site byte for byte. A site differs only through `site.config.json` and the plug-ins it names. What the gate asserts and why belongs to `thulolab-seo` (GATE.md, RULES.md); this skill owns the code and its wiring.

A site's `kit.lock.json` lists every kit file it holds with its hash, and **drift** is any difference between that copy and the kit. Everything else in `website/` is the site's own: pages, `content/`, `seo/` state, `wrangler.jsonc`, the Worker in `src/`, its tests and plug-ins.

## Review a rendered guide

House guidance from a long guide. Use it for the reading experience. For research, voice and reader rounds use `thulolab-article` when available. For search coverage and release checks use `thulolab-seo`.

1. Open the supplied URL and match a distinctive sentence to its source. A preview may be serving a different worktree. Read the site's approved example and the reasons for earlier edits before rearranging sections.
2. Read the title, lead and first paragraph together. Say what this reader came to do. Keep the sentence that answers them most plainly. Spend the next sentence on the first real complication. Cut promises about what the guide will explain when the answer takes the same space.
3. Read just the contents list. Can someone starting today and someone who got stuck find different ways in? Replace vague headings with the decision each section helps make. Keep useful context in its editorial order. Where that delays a practical answer, link straight to it in the opening. Preserve links into the page when headings move.
4. Follow the shortest route on a phone. If the page offers words to copy, read the pasted text on its own. Does it still make sense? Can the reader adapt the example and select it if copying fails? For a printable, follow the link through to the file. Keep the product invitation where the product helps.
5. Use the widths and themes in the `thulolab-seo` verification ladder. Look at the opening with the contents folded, the destination after a jump and the longest passage on desktop. Fix awkward breaks in the words first. Change shared layout only after checking another page that uses it.

Show the original friction, the revised words and the result of trying the task. Keep observations about one page separate from kit defects. For a repeatable failure, use the check or plug-in path below.

## Install on a site

1. Have a git checkout with `website/package.json` for the Astro site, and `thulolab-seo` installed beside this skill: install seeds `seo/attestations.json` and `seo/checklist/` from it when they are missing.
2. Run `node <this skill>/scripts/install.mjs website` from the repo root. With no `site.config.json` it writes the example and exits 1. Fill every key from [CONFIG.md](CONFIG.md), then run it again.
3. Act on every line it prints. It copies the kit and hooks, seeds what is missing under `seo/`, `tools/data/` and `wrangler.jsonc` (its `seeded` line lists each file), sets the package scripts, writes `kit.lock.json` and points `core.hooksPath` at `.githooks`. Site files outside the kit stay as they are.
4. On a site that already has failures, adopt the baseline (`thulolab-seo`, GATE.md, Baseline). With articles waiting for a date, write it from a build with `<envPrefix>_TODAY` set to the day `scripts/last-release.ts` prints, so their known gaps are in it too.
5. Wire the deploy and the shared cron: [DEPLOY.md](DEPLOY.md).

Done when all hold: `install.mjs --check website` prints PASS, `git config core.hooksPath` prints `.githooks`, `bun run verify` exits 0 and names page counts above zero, and `kit.lock.json` is committed with the kit files.

## Upgrade a site

Run `install.mjs website` from the newer pack, then `bun run verify`. Each `stale:` line names a kit or hook file the kit dropped; the lock keeps naming it on every run until it is gone. List them for the owner and delete them on a yes. Done when `--check` prints PASS, no `stale:` line is left and verify exits 0.

## Change a kit check

A site commit that edits a kit file fails at pre-commit (`scripts/check-kit.mjs`). The change is made here, once, for every site:

1. Edit under `assets/kit/` in thulolab/skills. Add a test in `assets/kit/tests/kit/` that plants the fault. Kit tests run against `tests/kit/site.config.json`, so they hold for any site.
2. Install from your skills worktree onto one site and run its `bun run verify`.
3. Keep message wording stable. Baselines key on the message (`kindOf` in `scripts/lib/seo/kind.ts`), so a reworded message turns every known gap into a new error on every site. Wording that must differ per site goes in `messages` in `site.config.json`.
4. Run `node --test skills/growth/thulolab-website/tests/*.test.mjs` and open the PR. After it merges, reinstall on every site in thulolab-cron's `sites.js` ([DEPLOY.md](DEPLOY.md)).

Done when the kit test fails on the old code and passes on the new, and every site in `sites.js` is reinstalled and prints PASS on `--check`.

## Add a rule only one site needs

Write a plug-in and name it in `site.config.json`:

| Need | Plug-in |
|---|---|
| A check on every built page, such as banned words or quoted text | a module in `pageChecks` |
| A checker the gate runs as `ext:<name>` | `gate.external`, then map its items in `seo/coverage-overrides.json` |
| A check on every commit | `staged.checks` |
| A checklist item held another way on this site | `seo/coverage-overrides.json` |
| A step of its own in `bun run verify` | a script in `package.json`, added to `verify` as `bun run <script>`; install puts it after the kit's steps and keeps it |
| Another hook | a file of its own in `.githooks/pre-commit.d/` or `.githooks/pre-push.d/` |
| Tests of site code | `tests/*.test.mjs`; the kit's own live in `tests/kit/` |

Shapes for each: [CONFIG.md](CONFIG.md#plug-ins). When a second site needs the same plug-in, move it into the kit.

Done when a test plants the fault and the plug-in catches it, `--check` still prints PASS, and `bun run verify` exits 0.
