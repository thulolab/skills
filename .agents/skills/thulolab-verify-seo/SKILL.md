---
name: thulolab-verify-seo
description: "Verify the thulolab-seo and thulolab-website commands as a user runs them. Use when changing article checks, the site gate, schedules, the scorecard, certificates, owner reports, upgrades, live checks or the website kit. Drives good paths and planted faults locally."
---

# Verify the SEO skills

Each journey installs a copy of the skills in a private folder, does what a user does, and plants faults that have to be refused. Nothing leaves this machine and nothing is paid.

## Launch

Run from this worktree's root with Node 22.18 or newer, Python 3.9 or newer and Git. The site journeys also need:

- **bun** on the path.
- **The packages of a studio site.** A `*/website/node_modules` with Astro beside the main checkout is found by itself. Otherwise set `SITE_MODULES` to one. Nothing is downloaded.
- **Chrome**, for two journeys. Set `CHROME` when it is not in the default macOS folder.

Each command exits on its own.

## Doctor

```sh
.agents/skills/thulolab-verify-seo/verify.py doctor
node scripts/check-skills.mjs
```

The first checks the tools, every public command, the packages and the browser, that a request to an outside host is refused, and that the real `claude` is out of reach. It runs again by itself before each journey. Run it by hand after a failure, before you blame the product.

## Drive

Read [the feature map](features/README.md), then run the journeys you touched, or all of them:

```sh
.agents/skills/thulolab-verify-seo/verify.py --list
.agents/skills/thulolab-verify-seo/verify.py gate publishing
.agents/skills/thulolab-verify-seo/verify.py
```

A journey passes only with a good path and a refused fault, and a refusal counts only with its exit code and its own words. Keep the working tree stable while it runs.

| Exit | Line | Means |
|---|---|---|
| 0 | `passed` | every step did what it should |
| 1 | `FAILED` | a step did something else, a request tried to leave, or something was left behind |
| 3 | `UNREACHABLE` | a named prerequisite is missing. The journey did not run |
| 4 | `TIMED OUT` | no result. Run it again with `VERIFY_TIMEOUT` set to more seconds |

## Evidence

The first line names the proof folder, `.scratch/seo-proof-*`, which Git ignores. Each journey has its `run.log` there with every command, its output and its exit code, `network.log` with each address asked for, and the files it made: certificates, reports and pictures. They are copied before the temporary folder goes, also after a failure. Read the log of a failed step, and open the pictures.

The readers, prices, search results and hosts are invented. A pass says the commands work. It cannot establish factual accuracy, independent reviewers, a live site or approval to publish.

## Cleanup

The verifier removes its temporary folder, stops each command with everything it started, and fails when a process still names that folder. Leave the proof folder in place.

## Helpers

- `verify.py` runs the journeys. Their steps are in `scripts/`: `article.py`, `research.py`, `website.py`, `release.py`, `scorecard.py` and `proof.py`.
- `scripts/bench.py` holds `good`, `refused`, `planted` and `keep`. `scripts/project.py` builds the site from `assets/site`.
- `scripts/web.py` is the local server, and `scripts/net-guard.mjs` refuses every other host in Node. Git may only use local files, and Chrome resolves only 127.0.0.1. A Python script or another program is not watched, so check its source before you drive it. `scripts/played-claude.mjs` stands in for the paid assistant.
- `scripts/doctor.py` holds the checks above.

A new journey goes in one of those scripts, gets a page with the same name and a line in the map. `node --test scripts/tests/seo-verification-harness.test.mjs` checks that the three agree.
