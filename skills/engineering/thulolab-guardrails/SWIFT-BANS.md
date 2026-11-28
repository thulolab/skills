# Swift bans

Every rule here is checked by ast-grep on the Swift syntax tree, so text inside strings never trips it. Each section is named by the rule id the check prints. Heading order follows the index in [SKILL.md](SKILL.md).

Samples tagged `swift` pass the checks. Samples tagged `swift-banned` fail them. `tests/run.sh` runs both kinds through the rules.

## no-dispatch-queue

Why: `DispatchQueue.main.async`, `asyncAfter`, `global().async` and `sync` sequence work by wall clock and nothing can cancel them.

```swift-banned
DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { showHint = true }
```

Replace with structured concurrency tied to the view, an animation completion, or a reducer effect.

```swift
Text("Saved")
    .task(id: saveCount) { await model.refresh() }
```

## no-timer-ui

Why: `Timer.scheduledTimer` and `Timer.publish` tick on a run loop mode, outlive the view and sequence UI by guesswork.

```swift-banned
let ticker = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in elapsed += 1 }
```

Replace with `TimelineView` for clocks, `phaseAnimator` or `keyframeAnimator` for motion.

```swift
TimelineView(.periodic(from: .now, by: 1)) { context in
    Text(context.date, format: .dateTime.minute().second())
}
```

## no-task-sleep-in-ui

Why: `Task.sleep` and `clock.sleep` inside `Features`, `Views` and `DesignSystem` guess how long an animation takes. The guess goes stale on the next tweak. Test targets are not scanned.

```swift-banned
try await Task.sleep(for: .seconds(1))
withAnimation { isVisible = false }
```

Drive the next phase from an event. A timeout is also an event, so the reducer sees it and the state-machine tests cover it.

```swift
enum HintEvent: Sendable {
    case shown
    case timeoutElapsed
    case dismissed
}

Text("Saved")
    .phaseAnimator([1.0, 0.0]) { view, opacity in view.opacity(opacity) }
```

For the machine itself call the Skill tool with `thulolab-state-machines`.

## no-observable-object

Why: `ObservableObject`, `@Published`, `@StateObject`, `@ObservedObject` and `@EnvironmentObject` invalidate every reader when any property changes.

```swift-banned
final class Store: ObservableObject {
    @Published var count = 0
}
```

Replace with `@Observable` owned by `@State`, passed with `@Bindable` or read from `@Environment`.

```swift
@MainActor
@Observable
final class CounterModel {
    private(set) var count = 0
    func increment() { count += 1 }
}

struct CounterView: View {
    @State private var model = CounterModel()
    var body: some View {
        Button("Count \(model.count)") { model.increment() }
    }
}
```

## no-navigation-view

Why: `NavigationView` and `.navigationViewStyle` are soft-deprecated.

```swift-banned
NavigationView { List(items) { Text($0.title) } }
```

```swift
NavigationStack { List(items) { Text($0.title) } }
```

Use `NavigationSplitView` for sidebar layouts.

## no-any-view

Why: `AnyView` erases structural identity, so SwiftUI cannot diff the subtree.

```swift-banned
func row(_ item: Item) -> AnyView { AnyView(Text(item.title)) }
```

Replace with `@ViewBuilder`, generics, or an enum with a `switch` in `body`.

```swift
@ViewBuilder
func row(_ item: Item) -> some View {
    switch item.kind {
    case .text: Text(item.title)
    case .divider: Divider()
    }
}
```

## no-force-unwrap

Why: a force unwrap crashes the app where an absent value could be modelled. Tests are scanned too: use `try #require(...)` there.

```swift-banned
let url = URL(string: raw)!
```

```swift
guard let url = URL(string: raw) else { return }
let name = user?.name ?? "Guest"
```

## no-try-bang

Why: `try!` crashes on any thrown error.

```swift-banned
let data = try! Data(contentsOf: fileURL)
```

```swift
do {
    let data = try Data(contentsOf: fileURL)
    model.load(data)
} catch {
    logger.error("read failed: \(error)")
}
```

## no-as-bang

Why: `as!` crashes when the cast is wrong.

```swift-banned
let card = object as! Card
```

```swift
guard let card = object as? Card else { return }
```

## no-implicitly-unwrapped

Why: `T!` is a force unwrap hidden at every use site.

```swift-banned
var title: String!
```

```swift
var title: String?
```

## no-print

Why: `print`, `debugPrint`, `dump` and `NSLog` ship noise with no level, category or privacy control.

```swift-banned
print("sync failed", error)
```

```swift
import OSLog

private let logger = Logger(subsystem: "app.thulolab", category: "sync")

func report(_ error: Error) {
    logger.error("sync failed: \(error)")
}
```

## no-uiscreen-main

Why: `UIScreen.main` is deprecated and wrong with multiple windows or a split layout.

```swift-banned
let width = UIScreen.main.bounds.width
```

Size from the container instead.

```swift
Image("hero")
    .containerRelativeFrame(.horizontal) { length, _ in length * 0.8 }
```

## no-notification-center-post

Why: `NotificationCenter.default.post` and `extension Notification.Name` are untyped app events with no owner.

```swift-banned
NotificationCenter.default.post(name: .profileChanged, object: nil)
```

Send the event to the reducer, or read an `@Observable` store.

```swift
enum ProfileEvent: Sendable {
    case changed(Profile)
}

model.send(.changed(profile))
```

## no-unchecked-sendable

Why: `@unchecked Sendable` turns the data-race checker off for that type.

```swift-banned
final class Cache: @unchecked Sendable { var items: [String: Data] = [:] }
```

```swift
actor Cache {
    private var items: [String: Data] = [:]
    func store(_ data: Data, for key: String) { items[key] = data }
}
```

## no-nonisolated-unsafe

Why: `nonisolated(unsafe)` is the same escape under another name.

```swift-banned
nonisolated(unsafe) var isConfigured = false
```

```swift
@MainActor
final class Configuration {
    private(set) var isConfigured = false
}
```

## no-availability-below-floor

Why: the deployment floor is the `iosFloor` in `.thulolab/config.json` (default 27.0). A check for a lower version is always true, so the else branch is dead code. The check compares numerically and flags versions strictly below the floor: `#available(iOS 16, *)` at floor 17.0 fails, `iOS 17.0` at floor 17.0 passes.

```swift-banned
if #available(iOS 16, *) { modern() } else { legacy() }
```

Delete the branch and keep the new path.

```swift
modern()
```

Old apps keep their floor in config and walk it up as they drop versions.

## no-onchange-legacy

Why: the one-parameter `onChange` closure is deprecated.

```swift-banned
Text("x").onChange(of: query) { value in search(value) }
```

Use the zero-parameter or two-parameter form.

```swift
Text("x").onChange(of: query) { oldValue, newValue in search(newValue) }
```

## no-onappear-task

Why: a `Task` started in `onAppear` is not cancelled when the view goes away. Only a `Task` launched directly in the closure counts; a `Task` inside a callback stored by `onAppear` does not.

```swift-banned
Text("x").onAppear { Task { await load() } }
```

```swift
Text("x").task { await load() }
```

Use `.task(id:)` to restart the work when an input changes.

## no-onchange-state-sync

Why: an `onChange` whose whole body assigns one of the view's own properties holds the same fact twice. Assignments into a model object (`game.calm = calm`) are plumbing and do not trip the rule.

```swift-banned
Text("x").onChange(of: width) { _, new in isWide = new > 700 }
```

Compute it where it is read.

```swift
struct WidthView: View {
    let width: CGFloat
    private var isWide: Bool { width > 700 }
    var body: some View { Text(isWide ? "wide" : "narrow") }
}
```

## no-mutable-singleton

Why: `static let shared` and any stored `static var` are hidden global state. Tests cannot swap them and two windows share them. Actor singletons are flagged too: the ban is about injection, not thread safety. A computed `static var` is allowed. Write `static let defaultValue` for `EnvironmentKey` and `PreferenceKey`.

```swift-banned
final class Screens {
    static let shared = Screens()
}
```

Create the object once at the root and pass it down.

```swift
@MainActor
@Observable
final class Screens {
    private(set) var current = ScreenName.home
}

struct RootView: View {
    @State private var screens = Screens()
    var body: some View {
        ContentView().environment(screens)
    }
}
```

## swiftui-deprecated

As of 2026-11-28, Xcode 27.2 (27B52). Source: Apple's soft-deprecated list generated from the iOS 27.0 SDKs, shipped in the Xcode 27 `swiftui-specialist` skill (`references/soft-deprecated-apis.md`). After `xcodebuild -version` changes, re-export the skills with `xcrun agent skills export --output-dir .agents/skills --replace-existing` and diff that file against `rules/swiftui-deprecated.yml`.

| Banned | Use |
|---|---|
| `.foregroundColor` | `.foregroundStyle` |
| `.cornerRadius` | `.clipShape(.rect(cornerRadius:))` or `.background(_:in:)` |
| `.accentColor` | `.tint` or the asset catalog AccentColor |
| `.edgesIgnoringSafeArea` | `.ignoresSafeArea(_:edges:)` |
| `.navigationBarTitle` | `.navigationTitle` with `.navigationBarTitleDisplayMode` |
| `.navigationBarHidden`, `.statusBarHidden` | `.toolbarVisibility(.hidden, for:)` |
| `.navigationBarItems` | `.toolbar { ToolbarItem(placement:) }` |
| `.navigationBarLeading`, `.navigationBarTrailing` | `.topBarLeading`, `.topBarTrailing` |
| `.tabItem` | `Tab(_:systemImage:value:content:)` in `TabView` |
| `.disableAutocorrection` | `.autocorrectionDisabled` |
| `.autocapitalization` | `.textInputAutocapitalization` |
| `.colorScheme` | `.preferredColorScheme` |
| `.menuButtonStyle`, `MenuButton` | `.menuStyle`, `Menu` |
| `.actionSheet`, `ActionSheet` | `.confirmationDialog` |
| `.accessibility(label:)` and kin | `.accessibilityLabel`, `.accessibilityValue`, `.accessibilityHint` |
| `NavigationLink(destination:)` | `NavigationLink(value:)` with `.navigationDestination(for:)` |
| `.animation(_:)` with no value | `.animation(_:value:)` or `withAnimation` |
| `MagnificationGesture`, `RotationGesture` | `MagnifyGesture`, `RotateGesture` |
| `ContentSizeCategory`, `PresentationMode`, `AnimatableModifier` | `DynamicTypeSize`, `dismiss` action, `Animatable` |

Not ruled, because syntax cannot tell the legal call from the deprecated one: the `.background(View)`, `.overlay(View)` and `.mask(View)` overloads. Write the trailing-closure form.

```swift-banned
Text("Hi").foregroundColor(.red).cornerRadius(8)
```

```swift
Text("Hi").foregroundStyle(.red).clipShape(.rect(cornerRadius: 8))
```

When adding a feature to a view that already uses a deprecated call, leave that call alone and offer the migration as its own change. The checker runs under the ratchet for that reason (see [SKILL.md](SKILL.md)).

## no-geometry-reader

Severity: warning, a reviewer standard. Why: `GeometryReader` is greedy, affects layout and is usually there only to read a size. Replacements: `Layout` for custom arrangement, `containerRelativeFrame` for a fraction of the container, `onGeometryChange` for a size that feeds state, `visualEffect` for an effect that reads geometry.

```swift
Text("x")
    .containerRelativeFrame(.horizontal) { length, _ in length / 2 }
```

```swift
Text("x")
    .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
```

Reviewers accept `GeometryReader` only to resolve an anchor from `overlayPreferenceValue` or `anchorPreference`.

## no-bool-state-phase

Severity: warning, a reviewer standard. Why: a second Bool `@State` in one view often encodes a phase (idle, pressed, committed), and the flags can disagree. Independent presentation flags for a sheet or alert are a weaker case; prefer `.sheet(item:)` with an enum.

Scan result: 9 hits in olivet (2 phase soup, 7 independent flags) and a 33 hit sample of 65 in puzy (29 phase soup, 4 independent flags, judged from the flag names).

```swift-banned
struct Board: View {
    @State private var isIdle = true
    @State private var isCommitted = false
    var body: some View { Text("x") }
}
```

Replace the flags with one enum whose cases carry their data, a `reduce` with no `default:`, and an `@Observable @MainActor` owner that runs the effects.

```swift
enum BoardState: Equatable, Sendable {
    case idle
    case pressed(at: Int)
    case committed(score: Int)
}

enum BoardEvent: Sendable {
    case press(Int)
    case commit(Int)
    case reset
}

enum BoardEffect: Equatable, Sendable {
    case playSound
}

func reduce(_ state: BoardState, _ event: BoardEvent) -> (BoardState, [BoardEffect]) {
    switch (state, event) {
    case (.idle, .press(let at)):
        return (.pressed(at: at), [.playSound])
    case (.pressed, .commit(let score)):
        return (.committed(score: score), [])
    case (.pressed, .reset), (.committed, .reset):
        return (.idle, [])
    case (.idle, .commit), (.idle, .reset), (.pressed, .press), (.committed, .press), (.committed, .commit):
        return (state, [])
    }
}
```

Call the Skill tool with `thulolab-state-machines` to find the machine in an old view and prove it.

## Scan record

A heuristic rule becomes an error only when a scan of olivet and puzy shows zero false positives, opened hit by hit. Rules 34 to 36 stay warnings.

| Rule | olivet hits | puzy hits | Verdict |
|---|---|---|---|
| no-geometry-reader | 16 (16 replaceable) | 15 (8 replaceable, 7 resolve an `Anchor`) | warning: 7 false positives |
| no-bool-state-phase | 9 (2 phase, 7 independent flags) | 65, sample of 33 (29 phase, 4 independent, judged from flag names) | warning: 11 false positives |
| no-bool-use-state | not scanned | not scanned | warning: no TypeScript corpus yet |

Promoted to error after the scan: `no-onchange-state-sync` (only 3 hits, all true), `no-onappear-task` (only 1 hit, true) and `no-mutable-singleton` (65 hits, all true: stored `static var`, `static let shared` on classes and two actors). The first two are small samples and were reshaped on the same corpus, so treat them as provisional. Before tightening, `no-onappear-task` and `no-onchange-state-sync` reported 3 and 25 hits with 2 and 22 false positives: the first matched a `Task` inside a stored callback, and the second matched assignments into model objects. Scanned as of 2026-11-28 on the olivet and puzy working trees; re-run the scan before promoting or demoting a rule.

Reviewer shape not caught by any rule: an `onChange` that copies an environment or geometry value into a model object (`game.calm = calm`). The error rule passes it (22 hits in puzy). Ask whether the model can take the value as an argument or read it at the point of use instead.
