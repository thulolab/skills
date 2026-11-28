# CarPlay

Verified from Apple's CarPlay pages and Olivet, as of 2026-11-28, Xcode 27 (27B52). CHECK marks a fact to read at use time. Offer CarPlay only when the app fits an eligible category. Apple's CarPlay preparation page says CarPlay does not support games or apps that might distract a driver.

## Every CarPlay app must

1. **Pick the category first.** Apple names these app types: audio, video (parked, on supported cars), messaging, VoIP calling, navigation, EV charging, fueling, parking, public safety, quick food ordering and voice-based conversational driving tasks. Each type needs its own entitlement. A game, a puzzle or a reader with no audio has no category. Expose only audio or reading content, or skip CarPlay.
2. **Request the entitlement before writing code.** Use the form at developer.apple.com/contact/carplay (sign-in required): organization, app type, terms. Apple adds the entitlement to the team. Olivet's audio entitlement came through in November 2026.
3. **Add the CarPlay capability** to the App ID, then to the target in Signing and Capabilities. Only `com.apple.developer.carplay-audio` (audio) is confirmed. CHECK the key for any other category by adding the capability in Xcode and reading the generated `.entitlements`, or on Apple's entitlements page for the key.
4. **Use a manually specified provisioning profile.** Apple's text: adding CarPlay requires a manual profile, and with automatic signing "iOS doesn't install the app in CarPlay". Olivet's `project.yml` shows `CODE_SIGN_STYLE: Automatic` on the app target, so how its release builds were signed for CarPlay is unknown. Ask the owner which profile ships, then set it for the configurations that must run in a car.
5. **Declare a CarPlay scene** next to the phone scene (Olivet's manifest, below), with multiple scenes on, and `UIBackgroundModes` `audio` for audio apps.
6. **Work from a cold start and a locked phone.** CarPlay's guidance: the app must function when the iPhone is inaccessible, never lock people out because the phone wants input, and remove phone interactions while CarPlay is active. Build the app model without a window (Olivet built it only when a window opened and showed "Open Olivet on your iPhone to begin your walk" when the app was not running).
7. **Start the audio session only when you are ready to play.** Starting a session silences the car radio. Let people choose when to start, show Now Playing when audio is ready, and resume after an interruption only when the content is resumable.
8. **Leave CarPlay out of the App Clip.**

```swift
import CarPlay
import UIKit

final class CarPlaySceneDelegate: UIResponder, CPTemplateApplicationSceneDelegate {
    private var interfaceController: CPInterfaceController?

    func templateApplicationScene(
        _ templateApplicationScene: CPTemplateApplicationScene,
        didConnect interfaceController: CPInterfaceController
    ) {
        self.interfaceController = interfaceController
        let today = CPListItem(text: "Today", detailText: nil)
        let section = CPListSection(items: [today])
        let root = CPListTemplate(title: "Studio", sections: [section])
        interfaceController.setRootTemplate(root, animated: false, completion: nil)
    }

    func templateApplicationScene(
        _ templateApplicationScene: CPTemplateApplicationScene,
        didDisconnectInterfaceController interfaceController: CPInterfaceController
    ) {
        self.interfaceController = nil
    }
}
```

Info properties on the app target:

```yaml
UIBackgroundModes:
  - audio
UIApplicationSceneManifest:
  UIApplicationSupportsMultipleScenes: true
  UISceneConfigurations:
    UIWindowSceneSessionRoleApplication:
      - UISceneConfigurationName: Default Configuration
        UISceneDelegateClassName: $(PRODUCT_MODULE_NAME).SceneDelegate
    CPTemplateApplicationSceneSessionRoleApplication:
      - UISceneConfigurationName: CarPlay
        UISceneDelegateClassName: $(PRODUCT_MODULE_NAME).CarPlaySceneDelegate
```

Entitlement on the app target:

```yaml
com.apple.developer.carplay-audio: true
```

Done when the app appears in the CarPlay Simulator and in a real car or aftermarket head unit, starts audio from a cold launch with the phone locked, and Now Playing shows.

## Test with the CarPlay Simulator

In iOS 27 and later, CarPlay development needs an iPhone connected to the Mac and the CarPlay Simulator app. Build and run on the iPhone, open Device Hub, select the iPhone, then Device, CarPlay Simulator. If the menu item is missing, Xcode links the CarPlay Simulator download (CHECK whether it is named Additional Tools for Xcode). If the app is missing from the simulator, the capability, the entitlements file, the profile or the scene is missing. Apple also recommends testing in a vehicle. A wireless CarPlay head unit leaves the cable free for debugging.

## Audio sessions

Effects use `.ambient` with `.mixWithOthers`, which respects the silent switch. Spoken and media playback use `.playback` with `.spokenAudio`, then switch back to ambient when reading ends. Call the Skill tool with `thulolab-sound` for the sound standard.

```swift
import AVFoundation

enum AudioRole {
    case effects
    case spokenContent
}

struct AudioSessionSwitcher {
    func activate(_ role: AudioRole) throws {
        let session = AVAudioSession.sharedInstance()
        switch role {
        case .effects:
            try session.setCategory(.ambient, options: [.mixWithOthers])
        case .spokenContent:
            try session.setCategory(.playback, mode: .spokenAudio)
        }
    }
}
```

## Widgets in the car

A small widget or a Live Activity appears in CarPlay with no change. Read each once at CarPlay sizes (800x480, 960x540, 1280x720, 1920x720 are the layout sizes Apple lists).

## Rules from Olivet

- Plan the model build before the scene: the cold-start gap was found late and is open in its audit.
- A build log is not a test. Olivet had only a CarPlay build log, so state "verified in the simulator" or "verified in a car" in the PR and nothing stronger.
