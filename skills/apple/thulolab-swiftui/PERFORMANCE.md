# Performance

Budgets, measurement and the traps that cost frames. Read after [SKILL.md](SKILL.md). Apple's `swiftui-specialist` already covers invalidation, identity and environment cost; this file adds the budget, the device rule and the decode rule.

## Budget

- 120 Hz on ProMotion: 8.33 ms per frame. 60 Hz: 16.67 ms. These are arithmetic.
- The system picks the refresh rate. It lowers it in Low Power Mode and when the device runs hot, and an app cannot force a rate. Custom animation code adapts to whatever rate it is given.
- SwiftUI template lanes: a Long View Body Update is orange above 500 microseconds and red above 1000 microseconds. Ship with no red on the main scrolling surface.
- Do expensive work off the main actor and cache the result. Compute outside `body`. Reduce update frequency before you optimize a single update.

## 120 Hz key

Verified against Apple's key page and its ProMotion article on 2026-11-28:

- `CADisableMinimumFrameDurationOnPhone` is a Boolean Info.plist key, default NO. With YES, Core Animation honors preferred-rate hints above 60 Hz on iPhone. With NO it does not.
- The key serves `CADisplayLink` and `CAAnimation` timing hints (`preferredFrameRateRange`). The system frame-paces UIKit, SpriteKit and SwiftUI animation by itself.
- iPad Pro needs no key.

House rule: add the key only when the app sets custom frame-rate hints on a `CADisplayLink` or `CAAnimation`, and record that reason in the PR body. Prove it with a device Animation Hitches trace before and after. Re-read the article at use time, because Apple revises it: https://developer.apple.com/documentation/quartzcore/optimizing-iphone-and-ipad-apps-to-support-promotion-displays

## Scrolling

- Prefer `List` or `LazyVStack` in a `ScrollView`. Apple's profiling guide shows a 1,000-row plain stack loading all rows and the lazy stack loading only the visible few.
- Whether `List` recycles row views is not confirmed on an Apple page. Make no claim about it. Confirm with the View Body counts in the SwiftUI template.
- Heavy gesture surfaces, such as a letter grid dragged by a finger, can live in UIKit layers. A moving finger then touches two shape-layer paths and no SwiftUI body runs. Wrap them with `UIViewRepresentable` and keep the drag logic in a pure, unit-tested tracker.

### Views another process draws

A `DeviceActivityReport` and other hosted extension views get a scene update whenever they move on screen, so each one inside a scroll view costs time on every frame (observed in a device trace; Apple documents no way to turn it off).

- Keep large ones out of the scrolling page: behind a tap, or outside the scroll view. Count them first, since a small strip counts too.
- Hold the filter in `@State` and change it on purpose. A computed filter that contains `Date()` is new on every pass and can reload the report.
- Clamp inside the transform closure of `onScrollGeometryChange`, not in its action, so the action stays quiet while the value does not change.

## Image decode

- Rows and tiles use ImageIO thumbnails decoded straight to display size, once, then cached. Never decode a full-size image to show a small one.
- Never run a blocking decoder on Swift's cooperative thread pool. HEIC decode waits inside VideoToolbox. Sixteen images laid out at once took every cooperative thread and no decode returned, so the cells stayed blank. A two-pane layout lays out twice and doubles that load.
- Decode on a queue of your own, bounded to four at a time.

```swift
final class ImageDecoder: Sendable {
    private let queue: OperationQueue

    init(width: Int = 4) {
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = width
        queue.qualityOfService = .userInitiated
        self.queue = queue
    }

    func thumbnail(at url: URL, maxPixel: Int) async -> CGImage? {
        await withCheckedContinuation { continuation in
            queue.addOperation {
                continuation.resume(returning: Self.decode(url, maxPixel: maxPixel))
            }
        }
    }

    private static func decode(_ url: URL, maxPixel: Int) -> CGImage? {
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: maxPixel,
        ]
        return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    }
}
```

The sample type-checks against the iOS 27.2 SDK in Swift 6 mode (needs `import ImageIO`). Keep one `CIContext` for the app when Core Image is involved.

## Reaching 120 for looping motion

Observed in December 2026 on one ProMotion iPhone with iOS 27.2, using the Instruments Display instrument. Measure again on your phone before relying on it.

- `TimelineView` and SwiftUI springs updated 59 to 60 times a second, whatever interval was asked for. A view redrawn from a plain `CADisplayLink` updated at 119, so looping motion runs from one shared display-link view. That is a rate hint, so the key above applies.
- `CAMetalDisplayLink` held everything else on screen to 59 updates a second. A plain display link brought the rest back to 118 to 120.
- Moving glow and particles from SwiftUI drawing to a Metal shader or Core Animation took one home screen from 30 to 120 frames a second at slightly less CPU.
- Report updates per second, late frames out of the total, and CPU, for the screen at rest and during its busiest motion.

## Blur on moving content

Content that moves every frame (a marquee, a drifting field, a looping loader) animates opacity, offset and scale. A live `.blur` on it renders offscreen each frame and was observed to freeze the simulator, where fades ran smooth. Blur belongs to one-shot reveals that settle, such as a word clearing as it arrives.

## Measure on a device

Apple's guide says: never profile with the iOS simulator; always use real devices. A fast Mac says little about an old phone. A trace from the simulator is not evidence.

Call the Skill tool with `xctrace` for the command surface. The house delta:

1. Find the phone by name: `xcrun xctrace list devices`. `--device` takes the name or the UDID.
2. Pick the template from `xcrun xctrace list templates`. Verified on 2026-11-28 in Xcode 27.2 (27B52): SwiftUI (body updates), Animation Hitches (frame drops), Time Profiler (hot code), Swift Concurrency (pool starvation).
3. Record while you scroll the main surface by hand: `.agents/skills/thulolab-verify/scripts/record-trace.sh --template 'SwiftUI' --device '<device name>' --attach '<app name>' --time-limit 20s --output .logs/scroll.trace`. It is `xctrace record` plus the cleanup of the raw file each recording leaves behind (`thulolab-verify`, STORAGE.md).
4. Write the numbers into the PR body or a tracked doc. Log directories are git-ignored, so numbers left only in a log are lost.

Test on the oldest supported phone, not only the newest. Add MetricKit for field data once the app is live.

## Checks

- When scrolling, drawing or launch changed: a device trace of that surface, no red Long View Body Update.
- Row images are thumbnails from a bounded queue.
- No sort, filter or map inside any `ForEach` argument.
- The 120 Hz key is present only with a recorded reason.
- Continuously moving content carries no live blur.
