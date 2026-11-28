# Targets

As of 2026-11-28, Xcode 27.2 (27B52). Snippets generate cleanly with XcodeGen 2.48.0, and the extension, clip and Background Assets keys follow Olivet's working `project.yml`. Nothing here was built or run on a device. Replace `Studio` and `com.thulolab.studio` with the app. Facts marked CHECK are not backed by a fetched Apple page: read the named source at use time before stating them.

## Every app must

1. Keep `project.yml` the only definition of targets, entitlements and Info keys. Never hand-edit the `.xcodeproj`. Verify every claim about the app against `project.yml`, never against prose checklists (Olivet's checklists said "no crash reporter" and "iOS 16" long after both were false).
2. Put one App Group `group.com.thulolab.<app>` in the entitlements of the app, every extension, the Watch app and the watch widgets. The App Clip is the one target that stays out: a clip cannot share a group.
3. Repeat `CFBundleShortVersionString: $(MARKETING_VERSION)`, `CFBundleVersion: $(CURRENT_PROJECT_VERSION)` and `CFBundleLocalizations` in the Info properties of every target.
4. Set `SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD`, `SUPPORTS_XR_DESIGNED_FOR_IPHONE_IPAD` and `TARGETED_DEVICE_FAMILY` once under `settings.base` so extensions and the clip agree with the app.
5. Set `ITSAppUsesNonExemptEncryption: false` when the app uses only HTTPS and standard crypto.
6. Give every target its own String Catalog (`Localizable.xcstrings`), plus `InfoPlist.xcstrings` and `AppShortcuts.xcstrings` in the app, with `LOCALIZATION_PREFERS_STRING_CATALOGS: YES` and `SWIFT_EMIT_LOC_STRINGS: YES`.
7. Add a Release pre-build script that fails on a missing or placeholder vendor key (snippet below). A Release without the Superwall key once sold through the fallback page while Superwall saw nothing.
8. Follow the system language. An in-app language override forces widgets, intents, notifications and the watch payload to carry the chosen language by hand. Keep an override only when the content itself is language-bound.
9. Design adaptive layout (size class and width, never idiom) from day one. Olivet's iPhone Duo work paid for its iPad pass. Call the Skill tool with `thulolab-swiftui` for the layout rules.

Done when `xcodegen generate` succeeds and `xcodebuild -scheme <each> build` passes for every scheme.

## Shared code layout

- `Packages/<App>Core`: UI-free, holds the state machines (call the Skill tool with `thulolab-state-machines`), runs under `swift test --package-path Packages/<App>Core` on the Mac. Linked by the app, the clip and the tests only.
- `<App>/Shared/`: plain source files listed under `sources` of the widget, reminder, messages, watch and watch widget targets. Extensions that must stay small compile these files instead of linking the package. A file in `Shared/` imports nothing from the package.
- Types that cross to extensions (`WidgetSnapshot`, `WatchToday`, `AppDestination`, intents used by controls) live in `Shared/`.

```swift
// swift-tools-version: 6.2
import PackageDescription

let package = Package(
    name: "StudioCore",
    platforms: [.iOS("27.0"), .watchOS("27.0")],
    products: [
        .library(name: "StudioCore", targets: ["StudioCore"]),
    ],
    targets: [
        .target(name: "StudioCore"),
        .testTarget(name: "StudioCoreTests", dependencies: ["StudioCore"]),
    ]
)
```

## project.yml: base and app

```yaml
name: Studio
options:
  deploymentTarget:
    iOS: "27.0"
    watchOS: "27.0"
settings:
  base:
    SWIFT_VERSION: "6.0"
    MARKETING_VERSION: "1.0.0"
    CURRENT_PROJECT_VERSION: "1"
    TARGETED_DEVICE_FAMILY: "1,2"
    SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD: NO
    SUPPORTS_XR_DESIGNED_FOR_IPHONE_IPAD: NO
    LOCALIZATION_PREFERS_STRING_CATALOGS: YES
    SWIFT_EMIT_LOC_STRINGS: YES
packages:
  StudioCore:
    path: Packages/StudioCore
targets:
  Studio:
    type: application
    platform: iOS
    sources:
      - path: Studio
        excludes:
          - Shared/**
      - path: Studio/Shared
    dependencies:
      - package: StudioCore
      - target: StudioWidget
      - target: StudioReminder
      - target: StudioMessages
      - target: StudioAssets
      - target: StudioClip
        embed: true
        codeSign: true
      - target: StudioWatch
    entitlements:
      path: Studio/Studio.entitlements
      properties:
        com.apple.security.application-groups:
          - group.com.thulolab.studio
        com.apple.developer.associated-domains:
          - applinks:studio.thulolab.com
          - appclips:studio.thulolab.com
    info:
      path: Studio/Info.plist
      properties:
        CFBundleShortVersionString: $(MARKETING_VERSION)
        CFBundleVersion: $(CURRENT_PROJECT_VERSION)
        ITSAppUsesNonExemptEncryption: false
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.thulolab.studio
        ASSETCATALOG_COMPILER_APPICON_NAME: AppIcon
```

The app lists every extension it ships under `dependencies`, the clip with `embed: true` and `codeSign: true`, and the Watch app. Delete the targets the app does not ship, along with their dependency lines. The `associated-domains` entitlement carries `applinks` for universal links and `appclips` for the clip, so drop whichever the app does not use.

Set `TARGETED_DEVICE_FAMILY` to `"1"` when the app skips iPad. With iPad on, the 13-inch iPad screenshot set becomes mandatory and `UISupportedInterfaceOrientations~ipad` belongs in the app Info properties.

Release key gate, attached under the app target. The Crashlytics build script is in [TELEMETRY.md](TELEMETRY.md):

```yaml
    preBuildScripts:
      - name: Require release keys
        basedOnDependencyAnalysis: false
        script: |
          if [ "${CONFIGURATION}" = "Release" ]; then
            case "${SUPERWALL_API_KEY:-}" in
              ""|pk_your_public_key) echo "error: SUPERWALL_API_KEY is empty or a placeholder" >&2; exit 1 ;;
            esac
          fi
```

## Extensions

### Widget and watch widgets

```yaml
  StudioWidget:
    type: app-extension
    platform: iOS
    sources:
      - StudioWidget
      - Studio/Shared
    entitlements:
      path: StudioWidget/StudioWidget.entitlements
      properties:
        com.apple.security.application-groups:
          - group.com.thulolab.studio
    info:
      path: StudioWidget/Info.plist
      properties:
        CFBundleDisplayName: Studio
        CFBundleShortVersionString: $(MARKETING_VERSION)
        CFBundleVersion: $(CURRENT_PROJECT_VERSION)
        NSExtension:
          NSExtensionPointIdentifier: com.apple.widgetkit-extension
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.thulolab.studio.widget
```

The watch widget target is in the Watch snippet in [WATCH.md](WATCH.md). Widget contents are in [INTENTS-WIDGETS.md](INTENTS-WIDGETS.md).

### Notification content extension

```yaml
  StudioReminder:
    type: app-extension
    platform: iOS
    sources:
      - StudioReminder
      - Studio/Shared
    dependencies:
      - sdk: UserNotifications.framework
      - sdk: UserNotificationsUI.framework
    entitlements:
      path: StudioReminder/StudioReminder.entitlements
      properties:
        com.apple.security.application-groups:
          - group.com.thulolab.studio
    info:
      path: StudioReminder/Info.plist
      properties:
        CFBundleDisplayName: Studio Reminder
        CFBundleShortVersionString: $(MARKETING_VERSION)
        CFBundleVersion: $(CURRENT_PROJECT_VERSION)
        NSExtension:
          NSExtensionPointIdentifier: com.apple.usernotifications.content-extension
          NSExtensionPrincipalClass: $(PRODUCT_MODULE_NAME).ReminderViewController
          NSExtensionAttributes:
            UNNotificationExtensionCategory: studio.daily-reminder
            UNNotificationExtensionInitialContentSizeRatio: 1.0
            UNNotificationExtensionDefaultContentHidden: true
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.thulolab.studio.reminder
```

- Link `UserNotifications` and `UserNotificationsUI` explicitly (the `dependencies` lines). Without them the extension traps on launch.
- Write the tap handler in the completion-handler form on the main queue. The async form finishes off the main thread and UIKit aborts.
- Ask for notification permission after the person asks for a reminder, never at launch.
- The extension reads the shared snapshot so the long-press view is current however old the schedule is.

### Messages

```yaml
  StudioMessages:
    type: app-extension.messages
    platform: iOS
    sources:
      - StudioMessages
      - Studio/Shared
    entitlements:
      path: StudioMessages/StudioMessages.entitlements
      properties:
        com.apple.security.application-groups:
          - group.com.thulolab.studio
    info:
      path: StudioMessages/Info.plist
      properties:
        CFBundleDisplayName: Studio
        CFBundleShortVersionString: $(MARKETING_VERSION)
        CFBundleVersion: $(CURRENT_PROJECT_VERSION)
        NSExtension:
          NSExtensionPointIdentifier: com.apple.message-payload-provider
          NSExtensionPrincipalClass: $(PRODUCT_MODULE_NAME).MessagesViewController
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.thulolab.studio.messages
        ASSETCATALOG_COMPILER_APPICON_NAME: iMessage App Icon
```

- Render the iMessage icon set from the app icon's own layers.
- Build stickers at runtime from app art when that is cheaper than shipping files. The sticker file size limit is CHECK: read App Store Connect help for sticker size, in a browser, because the page is a script shell.
- A card is an `MSMessage` carrying a universal link that reads without the app.
- Screenshots use the `IMESSAGE_APP_IPHONE_69` slot (call the Skill tool with `thulolab-ship`).

Done when each extension builds under its own scheme and a device run shows its surface (the widget in the gallery, the notification expanded, the Messages card).

### Background Assets

```yaml
  StudioAssets:
    type: extensionkit-extension
    platform: iOS
    sources:
      - StudioAssets
    dependencies:
      - sdk: BackgroundAssets.framework
      - sdk: libAppleArchive.tbd
    entitlements:
      path: StudioAssets/StudioAssets.entitlements
      properties:
        com.apple.security.application-groups:
          - group.com.thulolab.studio
    info:
      path: StudioAssets/Info.plist
      properties:
        CFBundleShortVersionString: $(MARKETING_VERSION)
        CFBundleVersion: $(CURRENT_PROJECT_VERSION)
        CFBundlePackageType: $(PRODUCT_BUNDLE_PACKAGE_TYPE)
        EXAppExtensionAttributes:
          EXExtensionPointIdentifier: com.apple.background-asset-downloader-extension
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.thulolab.studio.assets
```

Info keys Olivet set on the host app: `BAManifestURL`, `BAInitialDownloadRestrictions` with `BADownloadAllowance`, `BAEssentialDownloadAllowance` and `BADownloadDomainAllowList`, plus `BAMaxInstallSize` and `BAEssentialMaxInstallSize`. Olivet's values were 150000000 total and 40000000 essential for a narration pack. Size yours from the real pack. CHECK the current limits in App Store Connect help under "Apple-hosted asset pack size limits".

- Check a SHA-256 against the manifest, then unpack into the App Group (Olivet linked `libAppleArchive`).
- Guideline 4.2.3(ii): when the app needs a download to work at first launch, disclose the size and prompt first. Keep a fallback so the app works without the pack.
- Olivet's extension uses the point id in the snippet. CHECK it against the template Xcode generates when you add the target.

Done when the extension builds, a first launch without the pack uses the fallback, and a first launch with the pack passes the SHA-256 check.

## App Clip

```yaml
  StudioClip:
    type: application.on-demand-install-capable
    platform: iOS
    sources:
      - path: Studio
        excludes:
          - Info.plist
          - Studio.entitlements
          - Features/Intents/**
          - Features/CarPlay/**
          - Features/Watch/**
    entitlements:
      path: StudioClip/StudioClip.entitlements
      properties:
        com.apple.developer.parent-application-identifiers:
          - $(AppIdentifierPrefix)com.thulolab.studio
        com.apple.developer.associated-domains:
          - appclips:studio.thulolab.com
    info:
      path: StudioClip/Info.plist
      properties:
        CFBundleShortVersionString: $(MARKETING_VERSION)
        CFBundleVersion: $(CURRENT_PROJECT_VERSION)
        UIApplicationSceneManifest:
          UIApplicationSupportsMultipleScenes: false
        NSAppClip:
          NSAppClipRequestEphemeralUserNotification: false
          NSAppClipRequestLocationConfirmation: false
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.thulolab.studio.Clip
        SWIFT_ACTIVE_COMPILATION_CONDITIONS: $(inherited) APP_CLIP
```

1. Match the parent's device families. The clip must run on every device the parent runs on (Olivet fixed this in a commit named for it).
2. Keep the clip out of the App Group, Firebase, Superwall, intents, CarPlay and the watch bridge. It sells nothing: a locked item shows Apple's Get overlay.
3. Treat the `excludes` list as a hard list. A new file under `Studio/` compiles into the clip unless it is excluded or compiles out under `APP_CLIP`. Add a CI check that prints the clip's source list and fails on any file not named in the review.
4. Serve one apple-app-site-association file that carries both `applinks` and `appclips` for the domain.
5. CHECK the size limit (Olivet cited 100 MB for iOS 17 and later, about 22 MB for its release clip) in App Store Connect help, and test the experience through TestFlight and App Store Connect's "Test an App Clip experience".
6. Give the clip a no-op telemetry type (`#if APP_CLIP`) so nothing is collected.

Done when the clip builds, its printed source list names only reviewed files, and the TestFlight App Clip experience launches.

## Ads and extensions

Display ads belong in the main binary only. Guideline text lists extensions, App Clips, widgets, notifications, keyboards and watchOS apps as places they must not appear.

## Lessons

- A target that mirrors state reads a snapshot the app writes to the App Group only when something shown changed, then reloads timelines. Keep one writer.
- New files in a shared folder reach every target that lists it. Review the target list when a file moves into `Shared/`.