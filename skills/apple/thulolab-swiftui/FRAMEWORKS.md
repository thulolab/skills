# Apple frameworks catalog: how to pick

As of 2026-11-28, Xcode 27.2 (27B52). Recommendations are the studio's; facts come from Apple's documentation JSON and pages unless marked.

## Files

- [FRAMEWORKS-APP.md](FRAMEWORKS-APP.md): UI and app frameworks, app services, communication, commerce.
- [FRAMEWORKS-MEDIA-GRAPHICS.md](FRAMEWORKS-MEDIA-GRAPHICS.md): graphics, games, media.
- [FRAMEWORKS-AI-SYSTEM.md](FRAMEWORKS-AI-SYSTEM.md): Apple Intelligence stack, system, security, health, location, developer tools.

## How to use it

1. Read `iosFloor` from `.thulolab/config.json` (27.0 for a new repo) as the minimum iOS. Raise it only on the owner's say.
2. Find the capability in the files above. Take the modern pick and avoid the legacy one.
3. Check the symbol in the installed SDK.
4. Gate any API above the floor with `#available` and keep a hand-written fallback that looks acceptable. Never raise the floor for one API.
5. Add the keys and capabilities in the table and write the usage-description string in plain words.

## Legend

- Min iOS as a plain number: read from Apple's documentation JSON, `metadata.platforms[].introducedAt`. A `~` before the number, or `(~)` after a note, means not re-read on an Apple page: check at use.
- Keys with a trailing `?` are unverified. Check at use.
- Default: **yes** use unless there is a reason not to. **when** use when the feature needs it. **never** do not reach for it in new code.

Check commands at use time:

```bash
curl -s https://developer.apple.com/tutorials/data/documentation/<framework-slug>.json
curl -sI https://developer.apple.com/documentation/bundleresources/information-property-list/<key>
curl -sI https://developer.apple.com/documentation/bundleresources/entitlements/<key>
```

The first returns availability and deprecation. The other two answer 404 when no page exists for that key; a 404 means check the spelling and then treat the key as unverified. Anything marked 27.3 beta tracks a beta: do not rely on it until it ships.

## Modern versus legacy

| Topic | Pick | Avoid |
|---|---|---|
| UI state | Observation `@Observable` with `@State`, `@Bindable`, `@Environment` (iOS 17) | `ObservableObject`, `@Published`, `@StateObject`, `@EnvironmentObject`. No Apple deprecation marker, so legacy and not deprecated. Blocked by `no-observable-object`: use `@Observable` |
| Async | async/await, `AsyncSequence`, actors | Combine pipelines in new code |
| Persistence | SwiftData (iOS 17) | Core Data in new code |
| Sync | SwiftData with CloudKit, or `CKSyncEngine` (~17) | hand-rolled `CKDatabase` operations |
| Tests | Swift Testing: `@Test`, `#expect` | XCTest for unit tests. Keep XCTest and XCUIAutomation for UI and performance tests |
| Web in SwiftUI | `WebView` with `WebPage` (WebKit, iOS 26) | `UIViewRepresentable` around `WKWebView` when the floor is 26 or higher |
| Browser auth | `ASWebAuthenticationSession` for OAuth, `SFSafariViewController` for read-only pages | a custom login web view |
| Nearby devices | Network framework, or Wi-Fi Aware (iOS 26) | Multipeer Connectivity |
| Purchases | StoreKit 2 with `SubscriptionStoreView` (17) | `SKPaymentQueue`, local receipt parsing |
| Speech to text | `SpeechAnalyzer` and `SpeechTranscriber` (26) | `SFSpeechRecognizer` in new code |
| On-device LLM | Foundation Models `SystemLanguageModel` (26) | a hand-rolled model runner |
| Own model | Core AI (27) | Core ML for new neural work. Core ML stays right for trees and tabular |
| Image generation | `imagePlaygroundSheet` (18.1) | `ImageCreator` |
| Alarms | AlarmKit (26) | local notifications posing as alarms |
| Background work | BGTaskScheduler (13), `BGContinuedProcessingTask` (~26) for user-started jobs | silent-push hacks |
| Navigation | `NavigationStack`, `NavigationSplitView` | `NavigationView` |
| Colors and shapes | `foregroundStyle`, `clipShape(.rect(cornerRadius:))` | `foregroundColor`, `cornerRadius` |
| 3D | RealityKit | SceneKit |
| Haptics | `.sensoryFeedback` (17); Core Haptics for authored patterns | hand-wrapped generators in views |
| Logging | `Logger` (os) | `print`, `NSLog` |
| Secrets | Keychain, passkeys | `UserDefaults` |
| Permissions | system pickers: `PhotosPicker`, `CNContactPickerViewController`, `EKEventEditViewController` | broad access requested at first launch |

Ask for a permission when it unlocks an action the user just chose, never at first launch.

## Deprecations seen in Apple's JSON

- Multipeer Connectivity `MCSession` and `MCPeerID`: deprecated 27.0 (per symbol, not on the framework page).
- Image Playground `ImageCreator`: deprecated 27.0.
- SwiftUI `NavigationView`, `foregroundColor(_:)`, `cornerRadius(_:antialiased:)`: deprecated 27.3. `onChange(of:perform:)`: deprecated 17.0.
- App Intents `openAppWhenRun`: deprecated 26.0; use `supportedModes`.
- SceneKit: deprecated 26.0.
- StoreKit 1 `SKPaymentQueue`: deprecated 18.0. Local receipt validation: deprecated.
- OpenGL ES, TVMLKit: deprecated.

Apple's `swiftui-specialist` also lists soft-deprecated SwiftUI APIs. Never introduce one in new code.

## Studio defaults

Reach for these on every app unless there is a reason not to: SwiftUI, Observation, SwiftData, Foundation (format styles, async `URLSession`), App Intents, Core Transferable, Keychain, CryptoKit, `Logger`, Swift Testing, Instruments through xctrace, `#Preview`, Swift Package Manager, privacy manifest, `ITSAppUsesNonExemptEncryption` set to NO when only HTTPS and standard crypto are used.

## Official agent skills

Apple ships agent skills inside Xcode 27, and they supersede model memory on their topics: `swiftui-specialist`, `swiftui-whats-new-27`, `app-intents-specialist`, `app-intents-whats-new-27`, `building-document-based-swiftui-applications`, `app-resizability`, `modernize-tests`, `xctrace`, `device-interaction`, `audit-xcode-security-settings`, and plugin-only accessibility and translation skills. Call them by name. Never copy their text.

Apple's published skill repositories, found by code search: coreai-models (Core AI export and the Swift runtime), foundation-models-utilities (the language-model protocol and a chat-completions adapter), game-porting-toolkit (Metal 4 porting). Code search found no official swiftlang skills; that search can lag.
