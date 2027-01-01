---
name: thulolab-website
description: "Studio Astro sites on Cloudflare. Use when testing rendered layout or interactions, installing or upgrading the website kit, restoring missing scorecard targets, changing shared or site-specific checks, fixing kit drift or wiring deployments and cron."
---

# thulolab website kit

Every studio site is Astro in `website/` of its app repo, deployed by Cloudflare Workers Builds. The code that holds it is one **kit**: `assets/kit/` and `assets/hooks/` here, copied into each site byte for byte. A site differs only through `site.config.json` and the plug-ins it names. What the gate asserts and why belongs to `thulolab-seo` (GATE.md, RULES.md); this skill owns the code and its wiring.

A site's `kit.lock.json` lists every kit file it holds with its hash, and **drift** is any difference between that copy and the kit. Everything else in `website/` is the site's own: pages, `content/`, `seo/` state, `wrangler.jsonc`, the Worker in `src/`, its tests and plug-ins.

## Review a rendered guide

Match a distinctive sentence at the supplied URL to the editable source. A preview can be serving another worktree. For wording, headings and reading order use [thulolab-article](../thulolab-article/SKILL.md#which-skill-leads). For widths, themes and release checks follow [thulolab-seo](../thulolab-seo/SKILL.md#verification-ladder).

1. On a phone, start with the contents folded. Follow the shortest route promised in the opening. Check where the jump lands, whether the destination makes sense on its own and how to get back. Try the same route by keyboard.
2. Paste any copyable example into an empty note. Check what a reader gets without the surrounding page and try selecting it if copying fails. Follow a printable through to the actual file.
3. Inspect the longest passage on desktop and compare another page before changing a shared template. Show the original friction and the result of trying the revised route. Keep page-specific issues separate from kit defects. For a repeatable failure, use the check or plug-in path below.

## Install on a site

1. Use Node 22.18 or a later 22, or Node 24.2 or newer, here and wherever the site builds. `node --version` prints yours. Install, the package scripts and the hooks refuse an older one. A `.ts` script started by hand on it ends with `ERR_UNKNOWN_FILE_EXTENSION`, which means the same.
2. Have a git checkout with `website/package.json` for the Astro site, and `thulolab-seo` installed beside this skill: install seeds `seo/attestations.json` and `seo/checklist/` from it when they are missing.
3. Run `node <this skill>/scripts/install.mjs website` from the repo root. With no `site.config.json` it writes the example and exits 1. Fill every key from [CONFIG.md](CONFIG.md), then run it again.
4. Act on every line it prints. It copies the kit and hooks, seeds what is missing under `seo/`, `tools/data/` and `wrangler.jsonc` (its `seeded` line lists each file), sets the package scripts, writes `kit.lock.json` and points `core.hooksPath` at `.githooks`. Site files outside the kit stay as they are.
5. On a site that already has failures, adopt the baseline once, with the name of the person who accepts the known gaps (`thulolab-seo`, GATE.md, Baseline). With articles waiting for a date, write it from a build with `<envPrefix>_TODAY` set to the day `scripts/last-release.ts` prints, so their known gaps are in it too.
6. Wire the deploy and the shared cron: [DEPLOY.md](DEPLOY.md).

Done when all hold: `install.mjs --check website` prints PASS, `git config core.hooksPath` prints `.githooks`, `bun run verify` exits 0 and names page counts above zero, and `kit.lock.json` is committed with the kit files.

## Upgrade a site

Run `install.mjs website` from the newer pack. When it says the site has no count of its released pages, build, run `node scripts/page-groups.ts migrate --dry-run`, read the folders of each group, run it again without `--dry-run` and commit both files (`thulolab-seo`, PUBLISHING.md). When the gate says `seo/baseline.json` holds the older form, or `seo/content-baseline.json` holds a count, ask who accepts the known gaps and rewrite it once (`thulolab-seo`, GATE.md, Baseline). The commit hook refuses the counts until then. Commit, build and run `node scripts/public-pages.ts`: fix every fault it names, since no baseline covers them (`thulolab-seo`, PUBLISHING.md, Certify a build). Then run `bun run verify`. Each `stale:` line names a kit or hook file the kit dropped; the lock keeps naming it on every run until it is gone. List them for the owner and delete them on a yes. Done when `--check` prints PASS, no `stale:` line is left and verify exits 0.

## Site scorecard

Use this skill when the site lacks a target, the kit has drifted or a check tested the wrong pages. For report setup, interpretation and priority use [SEO scorecard](../thulolab-seo/SCORECARD.md). When many URLs fail, confirm they share a source before editing a template. Rebuild, verify the site and check the affected URLs again.

Install also wires the scorecard of `thulolab-seo` (its SCORECARD.md): `scorecard.mk`, one `include` line in the site's `Makefile`, `seo/scorecard.config.json` and two `.gitignore` lines. Targets the site already has stay. When one has the same name as a scorecard target, install names it and stops, so rename the site's own.

`scripts/scorecard.mjs` in the site finds the installed `thulolab-seo` through `THULOLAB_SEO_DIR`, then the site's, the repo's and the home skill folders. The gate counts for it which pages each check tested, in `check-seo.ts --json`. A new page rule names its unit, category and `applies` in `scripts/lib/seo/units.ts`, and a test fails until it does.

To roll a site back, run `install.mjs website` from the older pack, then remove the `include` line and the files it lists as `stale:` on the owner's yes.

## Change a kit check

A site commit that edits a kit file fails at pre-commit (`scripts/check-kit.mjs`). The change is made here, once, for every site:

1. Edit under `assets/kit/` in thulolab/skills. Add a test in `assets/kit/tests/kit/` that plants the fault. Kit tests run against `tests/kit/site.config.json`, so they hold for any site.
2. Install from your skills worktree onto one site and run its `bun run verify`.
3. Keep message wording stable. Baselines key on the message with its numbers taken out (`faultOf` in `scripts/lib/baseline.ts`), so a reworded message turns every known gap into a new error on every site. When a rule starts to judge differently, raise its `version` in `scripts/lib/seo/units.ts`: its known gaps then count again until a person adopts them. Wording that must differ per site goes in `messages` in `site.config.json`.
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
