# Test runs

Exact commands for steps 1 and 2. As of 2026-11-28, Xcode 27 (27B52). Replace `<App>` with the scheme and project name, and read `UDID` from `.logs/sim.udid`.

## Log, then read

Send every build and test run to a file and read the file. A pipe into `tail` shows nothing until the command exits.

```
mkdir -p .logs
UDID=$(cat .logs/sim.udid)
```

Each command below ends with `> .logs/<name>.log 2>&1`. Read results with `tail -n 30 .logs/<name>.log` and `grep`. The shell here may lack `rg`, so use `grep`.

## Step 1: build once

```
xcodegen generate --quiet
xcslot xcodebuild -project <App>.xcodeproj -scheme <App> -configuration Debug -destination "id=$UDID" build-for-testing > .logs/build.log 2>&1
echo $?
grep -E "error:|\*\* TEST BUILD" .logs/build.log
```

- Build signed whenever UI tests run. An unsigned UI test runner was blocked on a fresh simulator install in the olivet logs ("blocked to protect your Mac"). Add `CODE_SIGNING_ALLOWED=NO` only for builds that run no UI tests.
- Without xcslot installed: drop `xcslot` and add `-derivedDataPath .build/dd-<slug>`, one directory per worktree so parallel agents never share the default DerivedData lock.
- Fresh DerivedData builds hung on "Resolve Package Graph" when several ran at once. Reuse the packages: `-clonedSourcePackagesDirPath <dd>/SourcePackages -skipPackageUpdates -disableAutomaticPackageResolution`.
- Watch targets: `-destination "generic/platform=watchOS Simulator"` with the watch scheme, build only.

## Step 2: unit tests

Package first. Domain rules live in a Swift package so this run takes under a second in olivet:

```
xcslot run -- swift test --package-path Packages/<Core> > .logs/package-tests.log 2>&1
```

Then the app tests, reusing the step 1 build:

```
xcslot xcodebuild -project <App>.xcodeproj -scheme <App> -destination "id=$UDID" -only-testing:<App>Tests test-without-building > .logs/unit.log 2>&1
echo $?
grep -E "\*\* TEST EXECUTE|Executed [0-9]+ tests?|Test run with" .logs/unit.log
```

Counts:

- XCTest prints `Executed N tests, with F failures`.
- Swift Testing prints a `Test run with N tests` line. Check at use that the grep matches your Xcode's wording.
- Compare against the enumeration of the same filter:

```
xcodebuild -project <App>.xcodeproj -scheme <App> -destination "id=$UDID" -only-testing:<App>Tests -enumerate-tests -test-enumeration-style flat -test-enumeration-format text test-without-building > .logs/enumerate.log 2>&1
```

A typo in `-only-testing` can leave zero tests that still exit 0. Treat a count of zero as red.

## Choosing tests

- Swift Testing is the framework for new tests. Call the Skill tool with `modernize-tests` to move XCTest code over, and `write-swift` for the style.
- UI tests are XCTest (XCUITest). Keep them few and posture-agnostic: find tabs and back buttons by accessibility name, never by position.
- Select with `-only-testing:<Target>/<Suite>/<test>`. The identifier form for a Swift Testing function (with or without `()`) is check-at-use: read it from the `-enumerate-tests` output.
- Long lists go in a response file: `-only-testing @.logs/only.txt`, one identifier per line (listed in `xcodebuild -help`).
- UI tests that need the simulator to themselves run serially: add `-parallel-testing-enabled NO` when they flake.
- Test plans: `xcodebuild -showTestPlans` lists them, `-testPlan <name>` selects one. Olivet has none, so the pack states no plan layout. Check at use whether XcodeGen's scheme config supports `testPlans` for your version.
- Environment into the UI test runner: prefix with `TEST_RUNNER_` (example `TEST_RUNNER_STORE_TAKES=1`).

## Parallel halves

Two simulators can run two `-only-testing` lists from one build. Do it only when no other session holds a simulator (`xcrun simctl list devices booted` shows none besides yours) and the 2-booted cap allows. Default is serial.

## Timings, olivet, as of 2026-11-28

Use as budgets: a run far above these is a signal to look, not to retry.

| Run | Size | Time |
|---|---|---|
| Swift package tests | domain rules | under 1 s |
| App unit tests (hosted, StoreKit) | 215 tests | about 97 s |
| UI tests, one half | 6 tests | about 223 s |
| UI tests, other half | 7 tests | about 478 s |
| Posture-agnostic Duo UI tests | 3 tests | about 40 s |
| Cold build, xcslot benchmark (IceCubesApp, 1,510 Swift files) | fresh worktree | 85 s, then 3.9 s in a warm slot |

UI tests ran slow enough that the owner asked for them faster. Keep the UI set small, and cover logic in the package.

## Failures that are not your code

- StoreKit tests all fail after a simulator service was killed: shut down and reboot the simulator, then rerun.
- An audio test fails when the host audio is not available to the simulator: compare against a known-good base build before blaming the change.
- A test fails only when two runs shared one simulator: rerun on your own.
