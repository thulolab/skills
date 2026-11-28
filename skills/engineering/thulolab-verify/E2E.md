# E2E with argent

Our delta over `argent-qa-e2e` and `argent-create-e2e`. Call those skills by name for authoring; this file holds where files live, how runs are gated, and what went wrong before. As of 2026-11-28, argent 0.35.0.

## Layout

```
.argent/e2e/
  suite.config.yaml
  qa-<area>-<behavior>.yaml
  smoke/smoke-<area>.yaml
  shots-<screen>.yaml
  duo-<screen>-postures.yaml
  __baselines__/<test>/<shot>__ios-<w>x<h>.png
```

- `qa-*` tests are acceptance gates, one behaviour each. `smoke/` is the fast pre-push subset. `shots-*` flows capture store assets and never gate. `duo-*` flows follow [DUO.md](DUO.md).
- The filename minus `.yaml` holds letters, numbers, `_` and `-` only.
- A directory runs in no guaranteed order unless it holds a `suite.config.yaml` with a `tests:` list. A failed test skips the rest unless `continueOnFailure: true`. A file the list does not name does not run.
- Check at use that `argent e2e list` finds tests under `smoke/`.

## Commit and ignore

Commit: the YAML, `suite.config.yaml`, and reviewed baselines. Ignore:

```
.argent/recordings/
.logs/
.build/
```

- A blanket `.argent/` ignore (olivet's) leaves the tests unversioned. Replace it with the lines above.
- Keep videos out of repos: `argent config set recordings.directory ~/Movies/argent` (global). Olivet's recordings reached 181 MB.
- Project config is `.mcp.json` with `{"command":"argent","args":["mcp"]}`. The generated per-runtime rule copies stay uncommitted: this skill carries the rules once. Machine setup is `argent init -y` once, and `argent doctor` at the start of a session.

## Baselines

- Commit baselines so they can gate anything, in a separate commit after the owner reviewed them. Argent's rule is "inspect every baseline and require user review, do not commit it yourself", and the owner's rule is "commit verified work". Both hold: stage the YAML and code, list the baseline PNG paths in the report with a contact sheet, wait for a yes, then commit the PNGs alone.
- Store them through LFS. Check at use: `command -v git-lfs` first, because olivet's LFS hooks hard-fail without it. Then `git lfs track ".argent/e2e/__baselines__/**/*.png"` and, after staging, `git lfs ls-files` must list the PNGs. No research ran this pattern.
- A baseline is valid for the panel size that made it (`__ios-<w>x<h>`). A Duo needs one set per posture.
- Seed once from a known-good state with `--update-baselines`, show the PNGs, then diff without the flag. Olivet's 13 capture flows only ever ran with `--update-baselines`, so nothing was ever asserted. A diff run without the flag is the first real result.
- Large baselines: commit only the smoke and `qa-*` baselines, regenerate capture-only ones on demand.

## Deterministic launch

`launch:` restarts the process and keeps data, so the app reads launch args. Olivet's block, with placeholders:

```yaml
- launch:
    native: <bundle-id>
    ios:
      app: <bundle-id>
      args: ["-resetState", "-uiTesting", "-fixedDate", "2026-11-03T15:00:00Z", "-AppleLanguages", "(en)", "-AppleLocale", "en_US", "-seedRoute", "<screen>:<id>"]
```

Contract each app implements in Debug and UITest builds, so a test passes twice with no manual reset:

- `-resetState`
- `-uiTesting`: no transient overlays, ads or nags
- `-fixedDate <ISO>`
- `-seedRoute <screen>:<id>`
- `-seedPreferences k=v,...`
- language and locale args

Olivet implements these. Puzy was not checked: verify per app.

Accessibility identifiers: give every screen a root `<screen>-screen` identifier and every tappable its own. SwiftUI identifiers showed up in `describe` but not in the runner tree that YAML selectors use, so olivet fell back to point taps that drift whenever layout moves. Prove each id in a scratch fragment with `assert: { visible: { id: <id> } }` before relying on it. When one is missing, fix the app: the exact SwiftUI modifier that helps (for example `.accessibilityElement(children: .contain)`) is unverified, so test it in the first app. Point taps are a last resort, listed in the report.

## Headless run

```
argent e2e run .argent/e2e/smoke --device "$UDID" --platform ios --output .logs/e2e-artifacts --json > .logs/e2e-smoke.json 2> .logs/e2e-smoke.err
echo $?
```

- No LLM runs. `--output` writes failed baseline, current and diff images plus `step-<n>-screen.png`.
- Exit codes backed by `argent e2e run --help` and `argent run --help`: the exit reflects the result, and a directory run where no test ran exits 2. Treat any non-zero as red. The exact failure code is check-at-use.
- `argent run <tool>` exits 1 when a tool fails or a test does not pass.
- The e2e tool-server starts by itself: `argent server status|start|stop|logs`.
- Equivalent MCP call: `e2e-execute` with `project_root`, `name`, `device`, `platform`.

## Smoke suite for pre-push

- `scripts/e2e-smoke.sh <udid>` recycles this simulator's services, then runs `.argent/e2e/smoke` twice. Copy it into the app repo.
- Keep it iPhone-only and a few minutes long. The full Duo umbrella took 47m45s for 698 steps in the olivet log, and cannot be a hook. Run the Duo matrix on demand and before release.
- Make it an opt-in script. Wire it as a hook only when it stays short, and never in a way that weakens the main, dev and master push block.
- CI: unverified. Argent Cloud and `ios-remote` exist, and a macOS runner needs Xcode, a booted simulator, argent, and the same simulator model that made the baselines. Over a link, runs reject `script:` steps and relative paths.

## Pitfalls

| Symptom | Cause | Do |
|---|---|---|
| Fold lands on the old panel, "hinge swept" warning | Known quirk, seen about 30 times in olivet logs | Fold open, then half-open. Fold closed twice. Gate by identity afterward |
| `ViewInspector RPC timed out`, empty tree | Environment, not proof the screen is empty | Read `cause`: `unreadable` is environment, `unmet` is a verdict. Wait, retry, `native-full-hierarchy` with maxDepth 1, scoped recycle once |
| Same error with stale helpers | Leftover Safari or iMessage processes | `xcrun simctl terminate <udid> com.apple.mobilesafari` and `com.apple.iMessageAppsViewService`, then rerun. Documented exception to the no-simctl rule |
| Blank app 5 to 20 s after launch | Debug launch path | First gate gets a long timeout (60000 ms used in olivet). Fix the launch path. Wait 6 s after the final fold closed |
| Taps drift | Coordinates | Selectors only. Two failed taps: rediscover |
| Test never asserts | Every run used `--update-baselines` | First run is a diff run. Two diff passes |
| Scroll position kept across folds | State survives | Relaunch or `scroll-to` a top id |
| Two sessions on one simulator | Shared device | One simulator per worktree ([SIMULATORS.md](SIMULATORS.md)) |
| Everything fails after a killed server | Service died with it | Reboot the simulator, rerun, do not blame tests |
| Stale UDID | Simulator deleted | Resolve by name each session |
| `launch-app` leaves no runner tree | Uninstrumented foreground process | Use `restart-app` |
| Recording left running, files in repo | Not stopped | Stop at the end, check the NOTE line, keep the directory outside the repo |
| Passing step with a warning | A selector-less gesture was sent blind, or `idle` warned | Resolve it. A warning on a pass resets the two-pass streak |
| `rg` not found in the agent shell | Not on the sh PATH | Use `grep` in the audit commands |
| Argent update mid-session | Server stopped acknowledging commands | `argent doctor` at the start. After `argent update`, recycle scoped services |
| Test run on a physical iPhone differs | Hardware, not simulator | Simulator only unless the owner names the phone |

A failed `launch:` is `errored` and is a verdict about the app: report it, do not rerun.

## Recording and profiling

- Start recording before the first launch: recording is not retroactive. Pick `argent-qa-e2e` or `argent-create-e2e` before the first launch when a saved test may be needed.
- Videos go through `argent-screen-recording`. On a foldable, start on the panel you need: the video keeps the starting size.
- Profiling is not part of this skill's seven steps. Call the Skill tool with `argent-native-profiler` when a change is about speed.
