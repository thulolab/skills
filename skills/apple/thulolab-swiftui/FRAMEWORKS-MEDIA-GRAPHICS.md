# Frameworks: graphics, games, media

As of 2026-11-28, Xcode 27.2 (27B52). Legend and check commands: [FRAMEWORKS.md](FRAMEWORKS.md).

## Graphics and games

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| SwiftUI `Canvas` | custom 2D drawing | 15.0 (~) | none. First choice before Core Graphics | yes |
| Core Graphics | PDF, bitmap contexts, low-level 2D | 2.0 | none | when |
| Core Animation | layer effects, `CAMetalLayer` | 2.0 | SwiftUI animation first. Custom Core Animation above 60 fps may need `CADisableMinimumFrameDurationOnPhone`: see [PERFORMANCE.md](PERFORMANCE.md) | when |
| Core Image | filters and pipelines | 5.0 | reuse one `CIContext` | when |
| Image I/O | decode, encode, thumbnails | 4.0 | none. The thumbnail path for lists | yes |
| PDFKit | view and annotate PDFs | 11.0 | none | when |
| PencilKit | freehand drawing | 13.0 | none. PaperKit when shapes and text markup are needed | when |
| Metal, MetalKit, MetalFX, MPS | custom GPU work | 8.0, 9.0, 16.0, 9.0 | none. `ShaderLibrary` (~17) for simple SwiftUI shaders. Apple's game-porting skills for porting | when |
| Model I/O | 3D asset import | 9.0 | none | when |
| RealityKit | 3D and AR, `RealityView` | 13.0 (`RealityView` ~18) | camera key for AR | when |
| ARKit | AR, LiDAR, face tracking | 11.0 | `NSCameraUsageDescription` | when |
| RoomPlan | room scans with LiDAR | 16.0 | camera key | when |
| SpriteKit | 2D games, `SpriteView` | 7.0 | none | when |
| SceneKit | existing code only | 8.0, deprecated 26.0 | none | never |
| GameKit | Game Center | 3.0 | `com.apple.developer.game-center` | when |
| GameSave | iCloud save games | 26.0 | iCloud | when |
| Game Controller | gamepads | 7.0 | none | when |
| ReplayKit | record and broadcast | 9.0 | broadcast extension | when |
| Image Playground | image generation UI | 18.1 | none. Check `supportsImagePlayground` (~). `imagePlaygroundSheet`, never `ImageCreator` | when |
| GameplayKit, OpenGL ES, GLKit | legacy | | | never |

For explicit state machines in games and UI, use the studio pattern from `thulolab-state-machines`, not GameplayKit.

## Media

| Framework | Reach for it when | Min iOS | Keys and capabilities | Default |
|---|---|---|---|---|
| AVFoundation | playback, capture, editing, audio engine | 2.2 | `NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, `UIBackgroundModes` audio for background playback | yes when media |
| AVFAudio | `AVAudioEngine`, `AVAudioSession`, speech synthesis | 14.5 in JSON | microphone key if recording | when |
| AVKit | system player UI, picture in picture | 8.0 | PiP needs the background audio mode (~) | when |
| PhotosUI `PhotosPicker` | choose photos | 16.0 (~) | none: no permission and no key (confirm on Apple's page before telling a user so) | yes |
| PhotoKit | full library access | 8.0 | `NSPhotoLibraryUsageDescription`. Save-only: `NSPhotoLibraryAddUsageDescription` | when |
| Core Audio, Audio Toolbox, Core MIDI | low-level audio, MIDI, Audio Units | 2.0 to 4.2 | none. `AVAudioEngine` first | when |
| Core Haptics | authored haptic patterns | 13.0 | none. `.sensoryFeedback` for simple cases: see [HAPTICS.md](HAPTICS.md) | when |
| MediaPlayer | `MPNowPlayingInfoCenter`, remote commands | 2.0 | audio background mode | when |
| MusicKit | Apple Music | 15.0 | `NSAppleMusicUsageDescription`, MusicKit service on the App ID. Full songs need a subscription | when |
| ShazamKit | audio recognition | 15.0 | microphone key, ShazamKit on the App ID (~) | when |
| Sound Analysis | on-device sound classifier | 13.0 | microphone key | when |
| Video Toolbox | hardware encode and decode | 6.0 | none. Blocking decode must not run on the cooperative pool | when |
| Cinematic, Core Media, Core Video | video pipeline | 17.0 for Cinematic | none | when |
| Group Activities | SharePlay | 15.0 | capability, key ? | when |
| ScreenCaptureKit | capture content | 27.0 on iOS | sources available on iPhone: check at use | when |
| PHASE | spatial game audio | 15.0 | none | when |

## Audio session rules

- Effects use the ambient category with mix-with-others, so the silent switch silences them.
- Spoken or media playback uses the playback category with the spoken-audio mode, then goes back to ambient with mix-with-others when it ends.
- Do not start an audio session until you are ready to play. Starting one silences other sources, such as a car radio.
- Let people choose when playback starts. Resume after an interruption only when it is resumable.
- Adjust levels for the content, never the overall volume. Allow rerouting.

## Retired or niche media

Assets Library, iTunes Library, Media Library, Screen Saver, HLS tooling, MediaExtension, Apple News and Music Feed APIs: never for an iPhone app unless the task names them. LockedCameraCapture (~18) is the exception for a camera app on the Lock Screen.
