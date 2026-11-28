# Haptics

When and how to fire haptics. A haptic confirms a state change or a decision. Follow Apple's HIG: use system patterns by their documented meaning, keep a clear cause for each, match intensity to the animation, avoid overuse, and make haptics optional.

## When to fire

Fire for:

- a confirmed action: saved, completed, purchased, solved
- a discrete selection change: a letter, a stepper, a picker detent
- a decision the user made: delete confirmed, toggle committed
- a warning the user must notice

Never-fire list: navigation, scrolling, idle taps, progress ticks, background work. If everything buzzes, nothing means anything. A sound cue pairs with its haptic as `thulolab-sound` (SESSION.md) describes.

Rules that hold across surfaces:

- A user setting turns haptics off, and the app still works without them.
- Reduce Motion collapses a staggered sequence to one success.
- A wrong answer is two soft rigid knocks (the `missed` case), firm enough to notice.
- Intensity grows with progress when the feature has progress: 0.55 plus 0.45 times the fraction done.
- Navigation nudges are softer than action feedback: soft impact at 0.35.
- Do not disturb features that use the camera, gyroscope or microphone.

## Vocabulary

One semantic enum. Names say what happened, not what it feels like.

| Case | Meaning | Feedback |
|---|---|---|
| selectionChanged | a discrete choice moved | selection |
| confirmed | an action completed | success |
| warned | the user should look | warning |
| progressed(fraction) | a step toward a goal | soft impact, intensity 0.55 + 0.45 * fraction |
| nudged | a page or step changed | soft impact, 0.35 |
| missed | a wrong try | two rigid knocks, 0.45 then 0.3, 0.09 s apart, played as a Core Haptics pattern (below), outside the `SensoryFeedback` enum |

Beyond these, authored celebrations are Core Haptics patterns, described below.

## In views: sensoryFeedback

Bind the haptic to the state transition that earns it. The state machine already knows the transition; the view only maps it. This keeps haptics out of `onAppear` tasks and out of sleeps.

```swift
enum Haptic: Sendable, Equatable {
    case selectionChanged
    case confirmed
    case warned
    case progressed(fraction: Double)
    case nudged

    var feedback: SensoryFeedback {
        switch self {
        case .selectionChanged: .selection
        case .confirmed: .success
        case .warned: .warning
        case .progressed(let fraction): .impact(flexibility: .soft, intensity: 0.55 + 0.45 * min(max(fraction, 0), 1))
        case .nudged: .impact(flexibility: .soft, intensity: 0.35)
        }
    }
}

enum PuzzlePhase: Equatable, Sendable {
    case playing(found: Int, total: Int)
    case solved
}

extension Haptic {
    static func forTransition(from old: PuzzlePhase, to new: PuzzlePhase) -> Haptic? {
        switch (old, new) {
        case (.playing, .solved): .confirmed
        case (.playing(let before, let total), .playing(let after, _)):
            after > before ? .progressed(fraction: Double(after) / Double(max(total, 1))) : nil
        case (.solved, .playing), (.solved, .solved): nil
        }
    }
}

struct PuzzleGrid: View {
    let phase: PuzzlePhase
    @AppStorage("hapticsEnabled") private var hapticsEnabled = true

    var body: some View {
        Color.clear
            .sensoryFeedback(trigger: phase) { old, new in
                hapticsEnabled ? Haptic.forTransition(from: old, to: new)?.feedback : nil
            }
    }
}
```

The sample type-checks against the iOS 27.2 SDK in Swift 6 mode. The switch is exhaustive and has no `default`.

## Outside views: UIKit generators

Model-layer code that has no view to hang a modifier on uses `UISelectionFeedbackGenerator`, `UIImpactFeedbackGenerator` and `UINotificationFeedbackGenerator` behind one `@MainActor` type. That type owns the enabled setting and maps the same enum. Call `prepare()` on each generator when the screen opens and again after each fire, so the next haptic has no startup lag.

## Authored patterns: Core Haptics

A pattern with timing, such as the miss knocks or a rising celebration, is one `CHHapticPattern` of transient events with `relativeTime`. The system schedules it. Do not time a sequence with sleeps, timers or dispatch delays: they drift and fight the animation clock. Tie a celebration to its animation by building the pattern from the animation's own duration.

```swift
@MainActor
final class PatternHaptics {
    private let engine: CHHapticEngine

    init() throws {
        engine = try CHHapticEngine()
    }

    func playMissKnocks() throws {
        let knocks = [(0.0, 0.45), (0.09, 0.3)].map { time, intensity in
            CHHapticEvent(
                eventType: .hapticTransient,
                parameters: [
                    CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(intensity)),
                    CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.8),
                ],
                relativeTime: time
            )
        }
        let pattern = try CHHapticPattern(events: knocks, parameters: [])
        try engine.start()
        try engine.makePlayer(with: pattern).start(atTime: CHHapticTimeImmediate)
    }
}
```

Check `CHHapticEngine.capabilitiesForHardware().supportsHaptics` before building the engine, and treat a missing engine as haptics off.

## Reduce Motion

When Reduce Motion is on, skip the staggered celebration and play one `confirmed`. Read the setting at fire time.

## Watch

On watchOS use `.sensoryFeedback` with the semantic set: success, start, stop, click. Overuse of click weakens it.

## Checks

- Every call site maps to a case of the enum and to a state transition.
- A settings switch turns haptics off, and the feature still works.
- No call site sits on the never-fire list above.
- Judge feel on a device. Mark any haptic claim you did not feel on hardware as unverified.
