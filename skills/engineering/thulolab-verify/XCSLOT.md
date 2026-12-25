# xcslot

Reuses build data across git worktrees. As of 2026-11-28. Source: github.com/ertembiyik/xcslot (MIT), README and docs/installation.md. Not installed on the machine that wrote this skill, so every command here is check-at-use. `thulolab-setup` installs it and writes `.xcslot.json` for XcodeGen apps.

## Why

Xcode reuses build data only at the same path with the same file timestamps, so each fresh worktree builds from scratch. xcslot keeps a few slots (fixed-path folders, each with an APFS-clone checkout and its own DerivedData), mirrors your worktree into a free slot rewriting only files whose content differs, and builds there. Benchmark in the README: 85 s for a fresh worktree down to 3.9 s on IceCubesApp.

## Install

```
brew install ertembiyik/tap/xcslot
xcslot doctor
xcslot commands --json
```

- `xcslot doctor` checks the setup. `xcslot commands --json` lists every command and is the source of truth over this file.
- The Claude plugin adds a skill and a hook that rewrites a bare `xcodebuild` into `xcslot xcodebuild`. A hook on every xcodebuild is a global behaviour change: install it only after the owner says yes. Without the plugin, one line in `AGENTS.md` does the job: build and test through `xcslot xcodebuild <the usual arguments>`.
- Disable the hook for one run with `XCSLOT_HOOK=0`.

## Use

All arguments pass through, the output and exit code stay the same, and paths are rewritten to your worktree:

```
.agents/skills/thulolab-verify/scripts/turn.sh build <label> -- xcslot xcodebuild -project <App>.xcodeproj -scheme <App> -destination "id=$UDID" build-for-testing > .logs/build.log 2>&1
.agents/skills/thulolab-verify/scripts/turn.sh build <label> -- xcslot run -- swift test --package-path Packages/<Core> > .logs/package-tests.log 2>&1
xcslot status
```

- Stderr carries two lines: the slot number with the synced file count, then the exit code with timing, the products path (valid until the next build in that slot) and the log path. Keep them in the build log.
- `--products-to <dir>` keeps the built app with dSYMs. Run `xcslot xcodebuild --products-to .build/products ... build` before `reinstall-app`, which needs the `.app` path.
- `xcslot status` shows who holds which slot.

## Limits

- A new slot's first build is cold: three slots mean up to three cold builds per repo.
- A slot is warm for the tree it last built. Another worktree taking the slot between your build and your test run makes the test run rebuild or fail. Run steps 1 and 2 back to back and read `xcslot status` when a test run reports a missing build.
- Inputs outside the repo (a sibling `../Shared` folder) are not mirrored.
- Xcode's own window does not use slots. It changes no build settings and adds no compilation cache.
- It does not help in CI on fresh machines or same-path self-hosted runners.
- Xcode 27.3 beta's built-in agent hook refused the first xcodebuild in a session and suggested its BuildProject tool: rerun through xcslot.

## Check at use

Three seams the research never ran. Settle each once per app and note the result in the verify report:

1. XcodeGen: Tuist projects are handled automatically. For XcodeGen, `docs/configuration.md` documents a `prepare` step in `.xcslot.json` that runs `xcodegen generate` in the slot (setup writes it). Confirm the first build in a new slot finds the generated `.xcodeproj`.
2. Whether `test-without-building` finds the `.xctestrun` in the slot after `build-for-testing`, or needs `--products-to`.
3. Whether `-only-testing` and `-enumerate-tests` pass through unchanged. Compare one run against plain xcodebuild.

Fallback when any of the three fails: plain xcodebuild with `-derivedDataPath .build/dd-<slug>` ([TEST-RUNS.md](TEST-RUNS.md)). The loss is a cold first build, nothing else.
