# thulolab/skills

The studio's public skill pack. `PLAN.md` is the agreed design; read it before adding or moving a skill.

- **Layout**: `skills/<bucket>/<name>/SKILL.md`, buckets `engineering`, `apple`, `growth`. Reference sits beside it in UPPERCASE `.md` files; code in `scripts/`, `rules/`, `assets/`, `tests/`. Work that is not ready lives in an `in-progress` bucket and is left out of the router.
- **Names**: every skill is `thulolab-<topic>`, the folder name equals `name:`.
- **Upstream**: Matt Pocock's skills, pstack and Apple's Xcode skills are dependencies called by name. Write only our delta.
- **Router**: a new or renamed skill gets a line in `skills/engineering/thulolab/SKILL.md` and in `README.md`.
- **Enforce first**: a rule a script can decide becomes a check with a clear error and a test that plants the fault: a command goes in `hooks/`, code in the guardrails, a finished piece of work in the skill's `scripts/`. The page then names the command to run. Prose is for judgement. Before a hook rule lands, replay it over real past commands and read every hit.
- **Check**: `node scripts/check-skills.mjs` must pass before a commit. It enforces the 20,000 byte limit, zero comments in code, no em or en dashes, strict frontmatter, resolvable links, a script named by some page, and a router and README that match the skills. Skill scripts are tested by `node --test scripts/tests/*.test.mjs`.
- **Promote**: move the folder from `in-progress` to its bucket, add its router line and README row, run `node scripts/check-skills.mjs` and all test suites (`node --test scripts/tests/*.test.mjs`, `node --test skills/growth/thulolab-website/tests/*.test.mjs`, `sh skills/engineering/thulolab-guardrails/tests/run.sh`, `sh hooks/tests/run.sh`), then add it to the next `CHANGELOG.md` section.
- **Release**: each release adds a section to `CHANGELOG.md` (no changesets) and gets a `vX.Y.Z` tag.
- **Codex**: every skill has `agents/openai.yaml` with `interface.display_name` and `interface.short_description`. A user-invoked skill (`disable-model-invocation: true`) also sets `policy.allow_implicit_invocation: false` there.
- **Subagents**: every skill that dispatches a subagent says to start it with a fresh context window, because some harnesses (Codex) fork the parent conversation by default.
- **Writing**: follow Matt Pocock's `writing-for-agents` skill.
- **Installed copies**: edit skills here, never in `~/.agents/skills`, where an update overwrites them. Before updating an installed copy, diff it against the repo and bring over anything only it holds.
- **App-neutral**: a skill speaks about the app in the working directory. Write a fact learned in one app as the rule it taught, mark its source as house default or observed, and put placeholders (`<app>`, `<rival>`) where a name would go.
- **Git tools**: the owner's dotfiles hold the originals of `git-pr`, `git-stack` and `gwrm`; `thulolab-setup/assets/bin` holds the ports. When the originals change, re-port, update `thulolab-verify/GIT-TOOLS.md`, and run `sh scripts/check-git-tools-drift.sh --stamp > skills/engineering/thulolab-setup/assets/bin/SOURCE.txt`.