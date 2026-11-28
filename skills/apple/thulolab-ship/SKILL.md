---
name: thulolab-ship
description: "Release path for an Apple app, from version bump to App Store Connect upload with dSYMs. Use when preparing a release, making App Store screenshots, changing the app icon, writing App Review notes, applying store copy, or answering an App Review rejection."
---

The files are the checklist. `project.yml`, the entitlements, `PrivacyInfo.xcprivacy` and `git log` say what ships; a prose release checklist is a cache that goes stale (olivet's `docs/RELEASE_CHECKLIST.md` still lists the privacy URL as missing after the pages went live). Read the files, then use [REVIEW.md](REVIEW.md), [SCREENSHOTS.md](SCREENSHOTS.md), [ICON.md](ICON.md) and [RELEASE.md](RELEASE.md) for the rules.

Store writes, uploads and submission are outward actions. Before each, list the exact items and get the user's yes (the standing rule: `thulolab-aso` RULES.md, rule 20). Submitting for review and merging stay with the user.

## Steps

1. **Read the facts.** Gather from `project.yml`: `MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`, `TARGETED_DEVICE_FAMILY`, deployment target, every target and its entitlements. Gather from git: the last tag and `git log <tag>..HEAD --oneline`. Done when a facts list names version, build, device families, targets, and each user-visible change since the last tag.
2. **Bump.** Edit the two version keys in `project.yml` only, run `xcodegen generate`, and confirm every bundle target (extensions, Watch, App Clip) reads both through `$(MARKETING_VERSION)` and `$(CURRENT_PROJECT_VERSION)`. Done when `rg -c 'CFBundleShortVersionString: \$\(MARKETING_VERSION\)' project.yml` equals the bundle-target count.
3. **Walk the review traps.** Apply every row of [REVIEW.md](REVIEW.md) to the facts list. Done when each row reads pass or not-applicable with the file and line that proves it, and the review notes are drafted.
4. **Sync privacy.** The App Privacy declaration file and `PrivacyInfo.xcprivacy` list the same data types, crash and diagnostic data included, and analytics SDKs ship disabled until consent. The consent and crash rules are in `thulolab-apple-ecosystem` (TELEMETRY.md): call the Skill tool with it for the setup. Done when a diff of the two data-type lists is empty.
5. **Check the sound ledger.** When the app has sound, run the `ledger` command of `thulolab-sound`. Done when it exits 0, or the build ships with sounds off by default (the only case where an incomplete ledger passes).
6. **Prepare assets.** Icon changes follow [ICON.md](ICON.md); screenshot sets follow [SCREENSHOTS.md](SCREENSHOTS.md). Call the Skill tool with `thulolab-ai-marks` on every generated image before upload. Done when the validators in those files pass.
7. **Apply the listing.** Copy rules and the validate, plan, approve, apply cycle are in [RELEASE.md](RELEASE.md). Call the Skill tool with `thulolab-aso` to choose the words; this step applies them. Done when the plan shows only the intended updates and a read-back matches the files.
8. **Archive, symbolicate, upload.** Commands in [RELEASE.md](RELEASE.md). Done when the symbols log reports success, the upload log has no `error:` and ends with the success line the upload prints (record its exact text from the first upload, see [RELEASE.md](RELEASE.md)), and the echoed version and build equal `project.yml`.
9. **Hand back.** Report: build uploaded, listing applied, assets placed, what is left. The user submits for review. Done when the report lists build number, listing diff, asset paths and open items, and the user has the review-submit step.

## Rejection

Quote the Resolution Center message in full, map it to its guideline in [REVIEW.md](REVIEW.md), fix the named cause, and answer in the review notes with the specifics. Change nothing unrelated in the same build.
