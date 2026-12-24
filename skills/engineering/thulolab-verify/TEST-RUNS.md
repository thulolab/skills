# Test runs

Exact commands for steps 1 and 2. As of 2026-11-28, Xcode 27.2 (27B52). Replace `<App>` with the scheme and project name, and read `UDID` from `.logs/sim.udid`.

## Log, then read

Send every build and test run to a file and read the file. A pipe into `tail` shows nothing until the command exits.

```
mkdir -p .logs
UDID=$(cat .logs/sim.udid)
```

Each command below ends with `> .logs/<name>.log 2>&1`. Read results with `tail -n 30 .logs/<name>.log` and `grep`. The shell here may lack `rg`, so use `grep`.

## Take a turn

One build at a time on the whole machine, whichever repo it belongs to. Package tests compile too, so they wait in the same line:

```
.agents/skills/thulolab-verify/scripts/turn.sh build <label> -- xcodebuild ... > .logs/build.log 2>&1
.agents/skills/thulolab-verify/scripts/turn.sh build <label> -- swift test --package-path Packages/<Core> > .logs/package-tests.log 2>&1
```

Builds side by side slow each other down and push the Mac into swap, where the system starts killing them. Observed over 1,757 `xcodebuild` runs, July to December 2026, on a 10-core Mac with 16 GB:

| Other builds running when it started | Runs | Median time |
|---|---|---|
| none | 1,476 | 68 s |
| 1 | 232 | 92 s |
| 2 or more | 49 | 140 s |

- The kinds are `build` (anything that compiles Swift, `xcodebuild test` included) and `sim` (work on the booted simulator that compiles nothing, such as `test-without-building`). Each has one turn, and the plugin refuses a compile under `sim`. The label names your issue or branch.
- Work that needs both takes `build` first and `sim` inside it: `turn.sh build <label> -- turn.sh sim <label> -- <command>`. The other way round is refused, because two sessions could then wait for each other for good.
- The exit code is the command's own. A turn whose holder died goes to the next one waiting.
- `turn.sh list` says who holds what, `turn.sh waiting` who comes next. Do work that needs no build meanwhile.
- The owner steers with files in `~/.cache/thulolab/turns`: `ORDER` (one label a line, first goes first), `HOLD` (a label and the reason, refused until the line goes) and `PAUSED` (refuses everyone). `HOLD` and `PAUSED` also stop builds that are already waiting.
- The plugin refuses a bare build while another one runs, and prints the line to use. A build started inside a script file is not seen, so put the turn in the script: a turn inside one of the same kind runs at once, and so does a build turn that a step of a running build asks for.
- A build turn also waits for any `xcodebuild`, `swift build` or `swift test` already running, a test run under `sim` included, and prints its pid.

## Step 1: build once

```
xcodegen generate --quiet
.agents/skills/thulolab-verify/scripts/turn.sh build <label> -- xcslot xcodebuild -project <App>.xcodeproj -scheme <App> -configuration Debug -destination "id=$UDID" build-for-testing > .logs/build.log 2>&1
echo $?
grep -E "error:|\*\* TEST BUILD" .logs/build.log
```

- Build signed whenever UI tests run. An unsigned UI test runner was blocked on a fresh simulator install ("blocked to protect your Mac"). Add `CODE_SIGNING_ALLOWED=NO` only for builds that run no UI tests.
- For a build with no named simulator (`generic/platform=iOS Simulator`) add `ARCHS=arm64`. Without it every file, packages included, compiles a second time for x86_64, and `ONLY_ACTIVE_ARCH=YES` does not stop that. One observed build compiled 1,170 Swift files for x86_64 that no simulator on the machine could run. The plugin refuses the build until it is there.
- Without xcslot installed: drop `xcslot` and add `-derivedDataPath .build/dd-<slug>`, one directory per worktree so parallel agents never share the default DerivedData lock. A PR stack is one worktree and one build folder: move between its layers with `gh stack` there, instead of a fresh build per layer.
- Fresh DerivedData builds hung on "Resolve Package Graph" when several ran at once. Reuse the packages: `-clonedSourcePackagesDirPath <dd>/SourcePackages -skipPackageUpdates -disableAutomaticPackageResolution`.
- Watch targets: `-destination "generic/platform=watchOS Simulator"` with the watch scheme, build only.

## Step 2: unit tests

Package first. Domain rules live in a Swift package so this run takes under a second:

```
.agents/skills/thulolab-verify/scripts/turn.sh build <label> -- xcslot run -- swift test --package-path Packages/<Core> > .logs/package-tests.log 2>&1
```

Then the app tests, reusing the step 1 build:

```
.agents/skills/thulolab-verify/scripts/turn.sh sim <label> -- xcslot xcodebuild -project <App>.xcodeproj -scheme <App> -destination "id=$UDID" -only-testing:<App>Tests test-without-building > .logs/unit.log 2>&1
echo $?
grep -E "\*\* TEST EXECUTE|Executed [0-9]+ tests?|Test run with" .logs/unit.log
```

Counts:

- XCTest prints `Executed N tests, with F failures`.
- Swift Testing prints a `Test run with N tests` line. Check at use that the grep matches your Xcode's wording.
- Compare against the enumeration of the same filter:

```
.agents/skills/thulolab-verify/scripts/turn.sh sim <label> -- xcodebuild -project <App>.xcodeproj -scheme <App> -destination "id=$UDID" -only-testing:<App>Tests -enumerate-tests -test-enumeration-style flat -test-enumeration-format text test-without-building > .logs/enumerate.log 2>&1
```

A typo in `-only-testing` can leave zero tests that still exit 0. Treat a count of zero as red.

## Choosing tests

- Swift Testing is the framework for new tests. Call the Skill tool with `modernize-tests` to move XCTest code over, and `write-swift` (if installed) for the style.
- UI tests are XCTest (XCUITest). Keep them few and posture-agnostic: find tabs and back buttons by accessibility name, never by position.
- Select with `-only-testing:<Target>/<Suite>/<test>`. The identifier form for a Swift Testing function (with or without `()`) is check-at-use: read it from the `-enumerate-tests` output.
- Long lists go in a response file: `-only-testing @.logs/only.txt`, one identifier per line (listed in `xcodebuild -help`).
- UI tests that need the simulator to themselves run serially: add `-parallel-testing-enabled NO` when they flake.
- Test plans: `xcodebuild -showTestPlans` lists them, `-testPlan <name>` selects one. The pack states no plan layout. Check at use whether XcodeGen's scheme config supports `testPlans` for your version.
- Environment into the UI test runner: prefix with `TEST_RUNNER_` (example `TEST_RUNNER_STORE_TAKES=1`).

## One simulator at a time

One simulator is booted on the machine ([SIMULATORS.md](SIMULATORS.md)). Run `-only-testing` lists one after the other. Package tests and builds for other targets need no simulator, so do them while argent work holds it, one at a time ([Take a turn](#take-a-turn)). During an `xcodebuild` test run they wait. Lint needs neither.

## Timings, as of 2026-11-28

Observed on one app. Use as budgets: a run far above these is a signal to look, not to retry.

| Run | Size | Time |
|---|---|---|
| Swift package tests | domain rules | under 1 s |
| App unit tests (hosted, StoreKit) | 215 tests | about 97 s |
| UI tests, one half | 6 tests | about 223 s |
| UI tests, other half | 7 tests | about 478 s |
| Posture-agnostic Duo UI tests | 3 tests | about 40 s |
| Cold build, xcslot benchmark (an open-source app, 1,510 Swift files) | fresh worktree | 85 s, then 3.9 s in a warm slot |

UI tests are the slow part. Keep the UI set small, and cover logic in the package.

## Failures that are not your code

- StoreKit tests all fail after a simulator service was killed: shut down and reboot the simulator, then rerun.
- An audio test fails when the host audio is not available to the simulator: compare against a known-good base build before blaming the change.
- A test fails only when two runs shared one simulator, or simctl times out: check for a second booted simulator or another xcodebuild, clear it, rerun once.
- A StoreKit test hangs or returns unknown errors on a loaded machine: skip it by name, say so in the report, and cover the case in Sandbox on a device.
