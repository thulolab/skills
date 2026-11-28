# Frameworks: Apple Intelligence, system, security, health, location, tooling

As of 2026-11-28, Xcode 27.2 (27B52). Legend and check commands: [FRAMEWORKS.md](FRAMEWORKS.md).

## Apple Intelligence stack

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| Foundation Models, `SystemLanguageModel` | summarize, extract, classify, short dialog, tool calling, `@Generable` output, image understanding | 26.0 (image prompts and dynamic profiles 27.0) | none. Needs an Apple Intelligence device | yes for any LLM feature |
| Foundation Models with Private Cloud Compute | long context (32K tokens vs 4K to 8K on device), stronger reasoning | 27.0 | managed entitlement `com.apple.developer.private-cloud-compute` that you request | when on-device is not enough |
| Custom `LanguageModel` providers | a non-Apple model behind the session API | 27.0 | depends on the provider | when |
| Core AI | ship your own model on Apple silicon | 27.0 | none in the foreground. Background inference: `com.apple.developer.background-tasks.continued-processing.inference`. Needs the Metal Toolchain component in Xcode | when |
| Evaluations | measure AI feature quality, Swift Testing trait | 27.0 | none | yes for any AI feature |
| Core ML | trees, tabular, existing models | 11.0 | none | when |
| Vision, Natural Language, Speech, Sound Analysis | on-device perception | see App file | | when |
| Translation, Image Playground, Sensitive Content Analysis | system features | see App file | | when |
| MLX adapter | open models through MLX | 27.0 | packaging unverified: check | when |
| Siri Evaluations | scripted Siri tests | 27.3 beta | none | later |

AI feature rules:

- Check `SystemLanguageModel.default.availability` every time: available, device not eligible, Apple Intelligence not enabled, model not ready. Hide the feature or show a non-AI path when it is unavailable. Never fall back to a cloud model silently.
- You cannot choose the on-device model variant. Read `contextSize` and `tokenCount(for:)` at runtime. Re-test prompts after every OS update and keep prompts versioned.
- Handle guardrail violations and refusals. Guided generation throws a refusal.
- Private Cloud Compute: gate with `if #available(iOS 27.0, *)`, availability, the quota check and an on-device fallback. Without the entitlement the app crashes on the first prompt, even though `availability` reports available. Per-person daily quota applies and the network is required. Start on-device, evaluate, move to Private Cloud Compute only when quality needs it.
- Evaluate with `Evaluations` before shipping. Profile with the Foundation Models instrument.
- Never ship a feature on a claim you did not run on a supported device.

## System

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| URLSession | HTTP | 7.0 (~) | ATS defaults. Async `data(for:)` | yes |
| Network | TCP, UDP, QUIC, path monitor, discovery | 12.0 (`NWBrowser` 13.0) | `NSLocalNetworkUsageDescription`, `NSBonjourServices` for discovery | when |
| Core Bluetooth | BLE | 5.0 | `NSBluetoothAlwaysUsageDescription`. AccessorySetupKit (18.0) for pairing UX, keys ? | when |
| Core NFC | tags | 11.0 | `com.apple.developer.nfc.readersession.formats`, `NFCReaderUsageDescription` | when |
| Nearby Interaction | UWB | 14.0 | `NSNearbyInteractionUsageDescription`. Check `NISession.deviceCapabilities` | when |
| External Accessory | MFi | 3.0 | `UISupportedExternalAccessoryProtocols` ? | when |
| MetricKit | field performance and crash data | 13.0 | none | when |
| OSLog | logging, signposts | 8.0, 15.0 | none. `Logger` | yes |
| Synchronization | `Mutex`, atomics | 18.0 | none | when |
| Multipeer Connectivity | existing code only | 7.0, deprecated 27.0 | local network keys | never |
| Network Extension, SensorKit, Endpoint Security, DriverKit | specialist | various | approved entitlements | never by default |

## Security and privacy

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| Keychain Services | tokens, API keys | 2.0 | Keychain Sharing for groups. Wrap `SecItem` in a small store. Secrets never go in `UserDefaults`, code or logs | yes |
| CryptoKit | hashing, AES-GCM, signatures | 13.0 | none | yes |
| Authentication Services | passkeys, Sign in with Apple, `ASWebAuthenticationSession` | 12.0 | `com.apple.developer.applesignin`. Passkeys need Associated Domains `webcredentials:`. Whether review requires Sign in with Apple beside other social logins: check the current guidelines | yes with accounts |
| Local Authentication | Face ID and Touch ID | 8.0 | `NSFaceIDUsageDescription`. `.deviceOwnerAuthentication` gives a passcode fallback | when |
| App Tracking Transparency | IDFA | 14.0 | `NSUserTrackingUsageDescription`. No tracking, no prompt | when |
| DeviceCheck, App Attest | backend integrity | 11.0 | `com.apple.developer.devicecheck.appattest-environment` | when |
| Privacy manifest | required-reason APIs, tracking domains | ~17 | `PrivacyInfo.xcprivacy` in the bundle. Review rejects missing declarations (check the current wording) | yes |
| Xcode security settings | hardening, Enhanced Security | Xcode 27 | call `audit-xcode-security-settings` when the skill list shows it | when |

## Health and fitness

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| HealthKit | health data | 8.0 | `com.apple.developer.healthkit`, `NSHealthShareUsageDescription`, `NSHealthUpdateUsageDescription`. A denied read looks like no data | when |
| WorkoutKit | create and sync workouts | 17.0 | HealthKit | when |
| Core Motion | activity, pedometer | 4.0 | `NSMotionUsageDescription` | when |
| Journaling Suggestions | journaling prompts | 17.2 | key ? | when |

## Developer tools and testing

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| Swift Testing | unit tests | Swift 6.0 | `@Test`, `#expect`, `#require`, traits, parameterized tests | yes |
| XCUIAutomation | UI tests | Xcode 16.3 | no Swift Testing equivalent. Keep | when |
| XCTest `measure` | performance tests | | keep | when |
| Instruments, xctrace | performance, hangs, memory | Xcode | call `xctrace`. Device only: see [PERFORMANCE.md](PERFORMANCE.md) | yes |
| `#Preview` | fast iteration | Xcode 15 (~) | none | yes |
| Xcode MCP bridge | agent access to build, preview, test | Xcode 27 | `xcrun mcpbridge`, needs Xcode running | yes for agent work |
| Xcode Cloud | CI | n/a | none | when |
| Foundation Models and Core AI instruments | AI performance | Xcode 27 | none | when |

Migrating XCTest to Swift Testing: call `modernize-tests`.
