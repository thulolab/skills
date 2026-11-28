# Frameworks: app, services, communication, commerce

As of 2026-11-28, Xcode 27.2 (27B52). Legend and check commands: [FRAMEWORKS.md](FRAMEWORKS.md).

## UI and app frameworks

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| SwiftUI | any screen | 13.0 | none. Check each API: NavigationStack 16, `@Observable` 17, Liquid Glass 26, WebView 26, reorderable and swipe actions anywhere 27 | yes |
| Observation | app and view state | 17.0 | none | yes |
| SwiftData | local persistence | 17.0 | CloudKit sync: iCloud capability, a CloudKit container, Background Modes remote notifications. Optional or defaulted properties, no unique constraints, additive schema | yes |
| Foundation | always | 2.0 | none. `FormatStyle` over `DateFormatter` | yes |
| Symbols | animated icons | 17.0 | none. `symbolEffect` | yes |
| UIKit | interop only: `UIViewRepresentable`, camera, sheets SwiftUI lacks | 2.0 | none. Wrap, do not build screens | when |
| Accessibility | labels, Dynamic Type, contrast, AssistiveAccess | 14.0 | none | yes |
| TipKit | feature discovery tips | 17.0 | none. `Tips.configure()` at launch | when |
| WidgetKit | Home and Lock Screen widgets, controls, complications | 14.0 (Lock Screen 16, interactive 17, controls ~18) | widget extension, App Group `com.apple.security.application-groups` | when |
| ActivityKit | Live Activities for ongoing events | 16.1 | `NSSupportsLiveActivities`, optional `NSSupportsLiveActivitiesFrequentUpdates`, APNs for push updates. Limits ~8 h active and ~4 KB payload: check at use | when |
| AlarmKit | alarms and timers that ring through Silent and Focus | 26.0 | `NSAlarmKitUsageDescription`, user permission. Countdown UI also needs a Live Activity (~). The stop button cannot be removed (~) | when |
| App Intents | Siri, Spotlight, Shortcuts, widgets, Action button, controls | 16.0 | none. `supportedModes` not `openAppWhenRun`. Call `app-intents-specialist` and `app-intents-whats-new-27` | yes |
| App Intents Testing | unit-test intents and queries | 27.0 | none | when |
| PaperKit | system markup canvas with shapes and text | 26.0 | none | when |
| Visual Intelligence | surface content in camera search | 26.0 | none. `IntentValueQuery` with `SemanticContentDescriptor` | when |
| Declared Age Range | age-appropriate experiences | 26.0 | entitlement ?, legal need varies by storefront: check | when |
| Wi-Fi Aware | peer Wi-Fi to devices | 26.0 | `com.apple.developer.wifi-aware`, `WiFiAwareServices` | when |
| App Clips | instant experience | 14.0 | App Clip target, Associated Domains `com.apple.developer.associated-domains`. The Clip must match its parent's device families | when |
| Now Playing | Lock Screen controls | 27.0 | `UIBackgroundModes` audio. Relation to MediaPlayer: check at use | when |
| Music Understanding | key and tempo from audio | 27.0 | none known | when |
| StateReporting | tell the system app state | 27.0 | none. Purpose is thin: read the page first | when |
| PermissionKit, EnergyKit, Trust Insights, AppMigrationKit, RelevanceKit, Accessory Notifications, ManagedApp | kids messaging, EV charging, fintech, platform migration, watch, hardware, MDM | 26.0 to 27.0 | ? | never by default |

## App services

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| User Notifications | local and remote | 10.0 | push capability gives `aps-environment`. Critical alerts need an approved `com.apple.developer.usernotifications.critical-alerts`. Ask after value is shown, not at launch | yes |
| Background Tasks | scheduled refresh and processing | 13.0 | `BGTaskSchedulerPermittedIdentifiers`, `UIBackgroundModes` | when |
| Background Assets | big assets before launch | 16.0 | extension, Apple-hosted packs. Size limits: check at use | when |
| CloudKit | iCloud sync and public DB | 8.0 | `com.apple.developer.icloud-container-identifiers`, `icloud-services` | when |
| Core Location | location, geofences | 2.0 | `NSLocationWhenInUseUsageDescription` first. Always: `NSLocationAlwaysAndWhenInUseUsageDescription`. `CLMonitor` (~17): check | when |
| Core Location UI | `LocationButton` one-time access | 15.0 | none | when |
| MapKit | maps, search, routing | 3.0, SwiftUI `Map` 14.0 | location keys if showing the user | when |
| WeatherKit | weather | 16.0 | `com.apple.developer.weatherkit`. Apple Weather mark and legal link are required (~) | when |
| Core Motion | pedometer, sensors | 4.0 | `NSMotionUsageDescription` | when |
| EventKit | calendar and reminders | 4.0 | `NSCalendarsFullAccessUsageDescription`, `NSCalendarsWriteOnlyAccessUsageDescription`, `NSRemindersFullAccessUsageDescription`. `EKEventEditViewController` adds events with no permission | when |
| Contacts | contacts and picker | 9.0 | `NSContactsUsageDescription`. `CNContactPickerViewController` needs no permission | when |
| Core Spotlight | index content | 9.0 | none. `IndexedEntity` through App Intents on 26 and later | when |
| Core Transferable | drag, drop, share | 16.0 | UTType exports for custom types | yes |
| Swift Charts | charts | 16.0 (`SectorMark` ~17) | none | when |
| Translation | in-app translation | 17.4 | none | when |
| Natural Language | language ID, tokens, embeddings | 12.0 | none. Writing and summarizing: Foundation Models | when |
| Speech | speech to text | 10.0, SpeechAnalyzer 26.0 | `NSSpeechRecognitionUsageDescription`, `NSMicrophoneUsageDescription` | when |
| Vision | OCR, barcodes, pose | 11.0 (Swift-native requests ~18) | camera or photo keys | when |
| VisionKit | document scanner, DataScanner, Live Text | 13.0 | `NSCameraUsageDescription`. DataScanner needs A12 or later | when |
| Sensitive Content Analysis | detect nudity in UGC | 17.0 | entitlement ? | when |
| Shared with You | links shared in Messages | 16.0 | capability ? | when |
| Device Activity, Family Controls, Managed Settings | Screen Time | 15.0 | `com.apple.developer.family-controls` with Apple approval before App Store | when |
| CarPlay | in-car UI | 12.0 | managed entitlement per category, for example `com.apple.developer.carplay-audio` | when |
| Quick Look, Thumbnailing | file preview | 4.0, 13.0 | extension targets | when |
| Wallet | passes and orders | 6.0, 16.0 | `com.apple.developer.pass-type-identifiers` | when |
| Watch Connectivity | iPhone to Watch messaging | 9.0 | none | when |
| Safari Services | `SFSafariViewController`, content blockers | 7.0 | none | yes |
| MessageUI, Messages | compose sheets, iMessage and sticker extensions | 3.0, 10.0 | extension target | when |
| DataDetection | dates, links, phones in text | 15.0 | none | when |
| HomeKit, Matter | smart home | 8.0, 16.0 | `com.apple.developer.homekit`, `NSHomeKitUsageDescription` | when |
| CallKit, LiveCommunicationKit, PushKit | calling | 10.0, 17.4, 8.0 | VoIP background mode. Whether CallKit is soft-deprecated: check | when |
| SiriKit intents | legacy domain intents | 10.0 | `com.apple.developer.siri` | never in new code |
| ResearchKit, CareKit | studies, care plans | open source | HealthKit | when |
| FinanceKit, IdentityDocumentServices, ProximityReader, ClassKit, SensorKit | regulated or niche | various | approved entitlements | never by default |
| Combine, Core Data, Address Book, Accounts, Social, iAd, ClockKit, Core Telephony, GameplayKit | legacy | | | never |

## Commerce

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| StoreKit 2 | subscriptions and purchases | 15.0 (`SubscriptionStoreView` 17.0) | read `Transaction.currentEntitlements` at every launch and after every purchase. Restore always visible. A StoreKit configuration file in the scheme and the test bundle | yes when monetizing |
| StoreKit Test | automate IAP tests | 14.0 | none | when |
| RevenueCat, Superwall | paywall experiments over StoreKit | n/a | not Apple. Call the Skill tool with `superwall-framework` (if installed) for building surfaces and `superwall` (if installed) for account and CLI tasks | when |
| App Store Server API and Notifications | server-side entitlements | n/a | replaces local receipt validation | when |
| PassKit Apple Pay | physical goods and services, not digital goods | 6.0 (`PayWithApplePayButton` ~16) | `com.apple.developer.in-app-payments`, merchant ID | when |
| AdAttributionKit, AdServices | ad attribution | 17.4, 14.3 | AdServices token needs no prompt | when |
