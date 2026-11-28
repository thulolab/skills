# Check at use time

Commands that settle any fact marked CHECK in the area files. Read from [SKILL.md](SKILL.md).

- A named symbol or key: `SDK=$(xcrun --sdk iphoneos --show-sdk-path)`, then `grep -rhoE "<symbol>" "$SDK/System/Library/Frameworks/<Framework>.framework/Modules"`. Test-side frameworks (Testing, Evaluations, AppIntentsTesting, StoreKitTest) sit under `$(xcode-select -p)/Platforms/iPhoneOS.platform/Developer/Library/Frameworks`.
- An Apple page: the normal page is a script shell, so read its data file: `curl -s https://developer.apple.com/tutorials/data/documentation/<slug>.json`, for example `bundleresources/entitlements/<key>`.
- An entitlement key: add the capability in Xcode once and read the generated `.entitlements`.
- App Store Connect help pages are script shells too. Read them in a browser, and say so when you could not.
- Apple's own skills refresh with Xcode: `xcrun agent skills export --output-dir .agents/skills --replace-existing` (the setup skill runs it).
