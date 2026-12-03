# Layout and iPhone Duo

Size-driven layout for every device that folds, resizes or rotates. iPhone Duo is the foldable iPhone: build for it and the iPad, Split View and Stage Manager come cheap.

## Rules

- Take size from available space with `onGeometryChange`, `ViewThatFits`, `containerRelativeFrame`, a custom `Layout`, or size classes. A container that must place children by its own size becomes a `Layout`, never a `GeometryReader` (`thulolab-guardrails`, SWIFT-BANS.md, no-geometry-reader).
- Never read `UIScreen.main`, `UIApplication.shared` window bounds, `interfaceOrientation` or `userInterfaceIdiom` for layout. Read the nearest consumer: the view's own size or trait collection.
- Never replace a dynamic value with a literal. Never hard-code a hinge width. Never use a hinge angle as a breakpoint.
- Prefer system navigation, toolbars, sheets and `NavigationSplitView`. They adapt to the fold on their own, move bars to a side rail and keep sheets off the fold.
- Keep tappable controls and text clear of the safe area on every edge. Backgrounds may extend. Never assume which side holds the system rail.
- Measure the safe-area inset once at the container that stays mounted through a transition, and pass it down. A view inserted mid-transition reads a zero inset for its first frames, then the real one, and its padding jumps (Wait Upon's onboarding button jumped until the stage passed its measured bottom inset to every step).
- A form factor gets one layout primitive and a per-screen table of what sits in each pane.
- Preserve scroll position, selection, form input and active work across a resize or a fold.

## What each posture asks of the layout

The postures to run and how to reach them are in the verify skill's DUO.md (closed-portrait, half-open, open-landscape, open-portrait). This table says what the layout owes each one.

| Posture | What the app sees | Layout | Check |
|---|---|---|---|
| closed-portrait | cover screen, portrait, compact width, an empty side column of system controls with a side tab bar | one column | secondary content runs under the empty column, sheets start below it |
| half-open | the inner panel split at the fold, as a book (side by side) or a tabletop (above and below) | two panes, content clear of the fold | nothing sits under the hinge, controls stay reachable |
| open-landscape | landscape, regular width, wider than tall, a fold strip down the middle | two panes | the primary content keeps one size from flat to folded |
| open-portrait | inner panel rotated to portrait | one or two panes by width | rotation keeps state |

The simulator reaches one half-open posture, so book and tabletop share a snapshot. Judge the second split by reading the layout against the fold clearance rules below.

Read sizes from the simulator at run time. Screenshot pixel sizes for store slots belong to the screenshot spec in `thulolab-ship` (SCREENSHOTS.md); they are not layout points, so lay out to the live size and never to them.

Also run: an ordinary iPhone, the lowest supported iOS, both Split View positions, keyboard up, the largest Dynamic Type size. Screenshot requirements are in `thulolab-ship` (SCREENSHOTS.md). An archive built with the iOS 27.0 SDK keeps the narrow layout on newer systems.

## The pane primitive

Wide means size class `.regular`. Compact always shows one column. On iOS 27.1 and later use `ArrangementView`. Below that, split evenly when width exceeds height.

```swift
struct TwoPane<Primary: View, Secondary: View>: View {
    @Environment(\.horizontalSizeClass) private var sizeClass
    private let primary: Primary
    private let secondary: Secondary

    init(@ViewBuilder primary: () -> Primary, @ViewBuilder secondary: () -> Secondary) {
        self.primary = primary()
        self.secondary = secondary()
    }

    var body: some View {
        if sizeClass == .regular {
            WidePanes(primary: primary, secondary: secondary)
        } else {
            ScrollView {
                VStack(spacing: 0) {
                    primary
                    secondary
                }
            }
        }
    }
}

struct WidePanes<Primary: View, Secondary: View>: View {
    let primary: Primary
    let secondary: Secondary

    var body: some View {
        if #available(iOS 27.1, *) {
            ArrangementView {
                primary
            } secondary: {
                secondary
            }
            .arrangementViewStyle(.split.axes(.horizontal))
        } else {
            EvenSplitPanes(primary: primary, secondary: secondary)
        }
    }
}

struct EvenSplitPanes<Primary: View, Secondary: View>: View {
    let primary: Primary
    let secondary: Secondary

    var body: some View {
        EvenSplitLayout {
            primary
            secondary
        }
    }
}

struct EvenSplitLayout: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions()
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let sideBySide = bounds.width > bounds.height
        let share = CGFloat(max(subviews.count, 1))
        let slot = sideBySide
            ? CGSize(width: bounds.width / share, height: bounds.height)
            : CGSize(width: bounds.width, height: bounds.height / share)
        for (index, subview) in subviews.enumerated() {
            let step = CGFloat(index)
            let origin = sideBySide
                ? CGPoint(x: bounds.minX + slot.width * step, y: bounds.minY)
                : CGPoint(x: bounds.minX, y: bounds.minY + slot.height * step)
            subview.place(at: origin, anchor: .topLeading, proposal: ProposedViewSize(slot))
        }
    }
}
```

The sample type-checks with `swiftc -typecheck -swift-version 6 -target arm64-apple-ios27.0` against the iPhoneOS SDK (`xcrun --sdk iphoneos --show-sdk-path`), as of 2026-11-28, Xcode 27.2 (27B52). Verify every signature in the installed SDK before shipping, and keep the fallback working.

## Fold clearance

- In a secondary pane, find the fold with the proxy's reserved regions: `proxy.reservedRegions(kind: .division, options: .includeInactive, layoutDirectionBehavior: .fixed)`. Active and inactive regions differ; include inactive ones so the layout does not jump when the fold moves.
- Read `@Environment(\.splitArrangementAxis)` inside `body`. Only the secondary pane is told its axis; the primary reads nil even while split.
- Put the arithmetic in a pure value type with unit tests fed by measured Duo values. Give the fold an 8 point margin on each side. The primary pane may reach over the flat split point, because the arrangement splits mid-width, short of the fold.
- Name a coordinate space on the container and measure edges with `onGeometryChange`.

## Per-screen pane table

Write the table in the PR for each screen.

| Screen kind | Primary pane | Secondary pane |
|---|---|---|
| Reading or detail | the main media or page | the text or details |
| Game board | the board | status, counts, supporting text |
| Settings | the most used group | the remaining groups |
| Paywall | what it unlocks | plans and the buy button, scrolling on its own |
| Sheet with media | one half | the other half |

A paywall fits one screen without scrolling in every posture.

## Tests

- Find tabs by accessibility name and back buttons by OS version. A bar down the side is not reported as a tab bar, and tests that count bars by position fail on Duo.
- Scroll each form on its own when two panes show forms side by side.
- Drive folds, rotation and the inner-panel capture as the verify skill's DUO.md says.
- Seed launch arguments make captures reproducible: reset state, fixed date, seeded route, hidden nags.

Call the Skill tool with `thulolab-verify` for the full proof flow.

## UIKit and project prerequisites

For UIKit surfaces, call the Skill tool with `app-resizability` when the skill list shows it. Report, never edit automatically:

- A launch screen key is required, or an iOS 27 upload fails with ITMS-90870 (Apple TN3208).
- iPad lists all four orientations.
- `UIRequiresFullScreen` is ignored on iOS 27 (TN3192). Do not delete it and do not add `UIRequiresFullScreenIgnoredStartingWithVersion` on your own.
