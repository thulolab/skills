# {{APP}}

Navigation only. Rules live in the skills, and the checks enforce them.

- Words: read CONTEXT.md before naming anything.
- A check failed or you are writing code: call the Skill tool with `thulolab-guardrails`. The checks run from `.githooks`, the Xcode build phase and CI, so fix the code.
- Flows with phases, purchases, sync or consent: `thulolab-state-machines`.
- Views, layout, motion, haptics, accessibility: `thulolab-swiftui` over Apple's `swiftui-specialist`.
- Targets, App Group, Siri, widgets, Watch, sync, Keychain, analytics, AI: `thulolab-apple-ecosystem`.
- Done, tests and e2e: `thulolab-verify`.
- Recording a trace, or free disk under 30 GB: `thulolab-verify` (STORAGE.md). Delete your own build folders, traces and scratch files before you finish.
- Store review, screenshots, release: `thulolab-ship`. Sound: `thulolab-sound`. Growth: `thulolab-aso`. Article copy and review: `thulolab-article`. Search, site checks and AI answers: `thulolab-seo`. Rendered layout, site kit and deploy wiring: `thulolab-website`. Generated media: `thulolab-ai-marks`.
- Which skill fits a situation: `thulolab`.
- Project definition: `project.yml`. Run `xcodegen generate` after editing it, and never edit the `.xcodeproj`.
- Git: branch off the default branch, stage explicit paths, rebase and never merge.
- Install state: `.thulolab/VERSION`. Run `thulolab-setup` again after an Xcode or pack update.
