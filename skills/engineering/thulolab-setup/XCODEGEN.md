# XcodeGen

`project.yml` is the only definition of targets. After any edit run `xcodegen generate`. Never edit the `.xcodeproj`.

## New app

`assets/project.yml` sets iOS 27, Swift 6, `SWIFT_STRICT_CONCURRENCY: complete`, an app target, a unit test target and a scheme. The app target carries the `thulolab-check` pre-build script phase. Replace `Studio` and the bundle id with the interview answers, then generate:

```bash
sed -e 's/Studio/MyApp/g' -e 's/com\.thulolab\.studio/com.thulolab.myapp/g' "$SKILL_DIR/assets/project.yml" > project.yml
mkdir -p MyApp MyAppTests
sed 's/Studio/MyApp/g' "$SKILL_DIR/assets/StudioApp.swift" > MyApp/MyAppApp.swift
sed 's/Studio/MyApp/g' "$SKILL_DIR/assets/StudioTests.swift" > MyAppTests/MyAppTests.swift
xcodegen generate
```

For iPad set `TARGETED_DEVICE_FAMILY` to `"1,2"`. Add `CFBundleLocalizations` to the app `info` properties for each shipped locale. Targets from the interview come from `thulolab-apple-ecosystem`, TARGETS.md.

## Existing app

Add the phase to each application target, keep the app's own scripts, and keep `ENABLE_USER_SCRIPT_SANDBOXING` as it is:

```yaml
    preBuildScripts:
      - name: thulolab-check
        basedOnDependencyAnalysis: false
        script: |
          sh "${SRCROOT}/.thulolab/bin/thulolab-check" --build
```

One phase on the app target checks the whole repo, since `--build` reads `$SRCROOT`. Extension targets need none.

## What was verified

On Xcode 27.2 (27B52), a one-target app built with this phase: a clean tree gave `BUILD SUCCEEDED`; a planted comment gave `BUILD FAILED` and the build output carried `/path/Studio/Extra.swift:1: error: [no-comments] ...`. That held with `ENABLE_USER_SCRIPT_SANDBOXING` set to `YES` and to `NO`. A different app may differ, so the Done line below is the proof.

## Done

```bash
xcodegen generate
xcodebuild -project MyApp.xcodeproj -scheme MyApp -destination 'generic/platform=iOS Simulator' ARCHS=arm64 CODE_SIGNING_ALLOWED=NO build
```

Build once clean and expect success. Add a file whose first line is a comment, build again, and expect a `file:line: error: [no-comments]` row and a failed build. Remove the fixture with the owner's yes, as with any deletion. For a ratchet repo the phase passes while counts stay at the baseline.
