# Release: listing, archive, symbols, upload

As of 2026-11-28, Xcode 27.2 (27B52). Steps 7 and 8 of [SKILL.md](SKILL.md). Placeholders in angle brackets come from `project.yml`, never from this page.

## asc profile

Run `asc auth status` and use the profile name it prints, with its exact case. Olivet's own notes disagree on the casing of its two profiles, and a wrong case fails. Releases use the team key; analytics reports use a separate admin key.

## Store files

Keep the listing as files and apply it with `asc`:

| Path | Holds |
| --- | --- |
| `store/metadata/app-info/<locale>.json` | name, subtitle, privacy URL |
| `store/metadata/version/<version>/<locale>.json` | description, keywords, promotional text, URLs, what is new |
| `store/privacy.json` | App Privacy declaration, in step with `PrivacyInfo.xcprivacy` |
| `store/age-rating.json` | age rating answers |
| `store/review/review-notes.txt` | notes for App Review |
| `store/held/` | written copy not yet applied, outside the `--dir` so no plan can touch it |
| `store/screenshots/<set>/final/<lang>/<slot>/` | final images per [SCREENSHOTS.md](SCREENSHOTS.md) |

Draft in `marketing/drafts/<version>/`; promote to `store/` after the user approves.

## Store copy rules

- Limits: name 30, subtitle 30, keyword field 100, promotional text 170 characters. `asc metadata validate` counts them.
- Choose words from data with `thulolab-aso`. The brand is not a search term unless data shows people search it. No word repeats across name, subtitle and keywords. Leave spare characters empty over an untested word.
- No competitor or trademarked names, no popular app names, no pricing or "free" in the name or subtitle (2.3.7).
- Lead with the differentiator the data supports, in the first line of the description. Lead price talk with the billed price.
- Claim only what the app does today: no feature it lacks, no language it does not ship. Ship a store locale only when the app ships that language.
- Name analytics vendors in the privacy policy, never in the description.
- Plain words, short sentences, no em or en dashes, no stock AI phrasing (delve, tapestry, journey, elevate, seamless). No claim the app cannot support (health, memory, medical).
- Seasonal words go in the keyword field and In-App Events, never in a name.
- Promotional text carries no review and no indexing weight, so it can change any day.
- Keep `en-US`, `en-GB`, `en-AU` and `en-CA` keyword fields separate. Check English phrases in stores that read the English listing, and foreign listings that add keyword space in other stores.
- A human, or a second model read when the user says so, checks every non-English line; flagged lines stay out.

## Apply the listing

```
asc --profile <profile> metadata validate --dir store/metadata
asc --profile <profile> metadata plan --app <app-id> --version <version> --platform IOS --dir store/metadata
asc --profile <profile> metadata approve --review-dir .asc/metadata/review --all
asc --profile <profile> metadata apply --app <app-id> --version <version> --platform IOS --dir store/metadata --review-dir .asc/metadata/review --confirm
```

Plan is read-only. Read it: it must show only the intended updates ("five keywords updates, 0 adds, 0 deletes"). Stop if it shows more. After apply, read the listing back from App Store Connect and compare. Get the user's yes before `approve` and `apply`.

One-time setup commands, each with the user's yes: `asc app-setup categories set`, `asc app-setup pricing set`, `asc pricing availability create`, `asc versions update --copyright "<year> <studio>" --release-type AFTER_APPROVAL`, `asc age-rating edit`, and `asc review details-create --version-id <version-id> --contact-first-name <first> --contact-last-name <last> --contact-email <email> --contact-phone "<phone>" --demo-account-required false --notes "$(cat store/review/review-notes.txt)"`. Type the phone number into the command; never store it in the repo.

## Archive

```
mkdir -p build/release
xcodebuild -project <App>.xcodeproj -scheme <Scheme> -configuration Release -destination generic/platform=iOS -archivePath build/release/<App>.xcarchive DEVELOPMENT_TEAM=<team-id> -allowProvisioningUpdates archive > build/release/archive.log 2>&1
grep -E "error:" build/release/archive.log | head
```

Run `xcodegen generate` first. Redirect to a log and read the log; a pipe into `tail` shows nothing until the end. Release builds run their gate scripts (required keys not placeholders, content verification), so a failure here names a gate.

The Duo screenshot requirement is in [SCREENSHOTS.md](SCREENSHOTS.md). To read the SDK the archive links:

```
/usr/libexec/PlistBuddy -c 'Print :DTSDKName' build/release/<App>.xcarchive/Products/Applications/<App>.app/Info.plist
```

## Symbols

Crashlytics needs its own dSYM upload besides Apple's. The Release post-build `Crashlytics/run` phase is the first layer; the archive upload below is the second. Call the Skill tool with `thulolab-apple-ecosystem` for the phase setup.

```
sym=$(ls -d "$HOME"/Library/Developer/Xcode/DerivedData/<App>-*/SourcePackages/checkouts/firebase-ios-sdk/Crashlytics/upload-symbols | head -1)
"$sym" -gsp <App>/Resources/GoogleService-Info.plist -p ios build/release/<App>.xcarchive/dSYMs > build/release/symbols.log 2>&1
grep "Successfully uploaded" build/release/symbols.log
```

An empty `sym` fails the release loudly; build once in Xcode to fetch packages. The log must say symbols were uploaded and must cover extensions and frameworks.

## Export and upload

`Config/ExportOptions-upload.plist`:

```
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>method</key><string>app-store-connect</string>
	<key>destination</key><string>upload</string>
	<key>teamID</key><string><team-id></string>
	<key>signingStyle</key><string>automatic</string>
	<key>uploadSymbols</key><true/>
</dict>
</plist>
```

```
xcodebuild -exportArchive -archivePath build/release/<App>.xcarchive -exportPath build/release/export -exportOptionsPlist Config/ExportOptions-upload.plist -allowProvisioningUpdates > build/release/upload.log 2>&1
grep -E "error:" build/release/upload.log | head
grep -m1 MARKETING_VERSION project.yml
grep -m1 CURRENT_PROJECT_VERSION project.yml
```

Wrap archive, symbols, export and the version echo in one `make release-upload` target that exits on the first failure and prints one line per step. Olivet's Makefile is the precedent.

Done when:

- `symbols.log` reports a successful upload.
- `upload.log` has no `error:` lines and ends with the success line the tool prints. Check at use: read the tail of the first upload log and record that line in the project's release notes.
- The version and build echoed from `project.yml` match the build that appears in App Store Connect.

Then get the user's yes before choosing the build for the version and submitting. The user submits.
