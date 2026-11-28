# thulolab/skills

The studio's private skill pack. `PLAN.md` is the agreed design; read it before adding or moving a skill.

- **Layout**: `skills/<bucket>/<name>/SKILL.md`, buckets `engineering`, `apple`, `growth`. Reference sits beside it in UPPERCASE `.md` files; code in `scripts/`, `rules/`, `assets/`, `tests/`.
- **Names**: every skill is `thulolab-<topic>`, the folder name equals `name:`.
- **Upstream**: Matt Pocock's skills, pstack and Apple's Xcode skills are dependencies called by name. Write only our delta.
- **Router**: a new or renamed skill gets a line in `skills/engineering/thulolab/SKILL.md` and in `README.md`.
- **Check**: `node scripts/check-skills.mjs` must pass before a commit. It enforces the 20,000 byte limit, zero comments in code, no em or en dashes, strict frontmatter, resolvable links and router coverage.
- **Writing**: follow Matt Pocock's `writing-for-agents` skill.
