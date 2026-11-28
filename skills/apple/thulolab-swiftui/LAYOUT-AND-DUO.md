# Layout and iPhone Duo

Size-driven layout for every device that folds, resizes or rotates. iPhone Duo is the foldable iPhone: build for it and the iPad, Split View and Stage Manager come cheap.

## Rules

- Take size from available space: `onGeometryChange`, `GeometryReader`, `ViewThatFits`, size classes.
- Never read `UIScreen.main`, `UIApplication.shared` window bounds, `interfaceOrientation` or `userInterfaceIdiom` for layout. Read the nearest consumer: the view's own size or trait collection.
- Never replace a dynamic value with a literal. Never hard-code a hinge width. Never use a hinge angle as a breakpoint.
- Prefer system navigation, toolbars, sheets and `NavigationSplitView`. They adapt to the fold on their own, move bars to a side rail and keep sheets off the fold.
- Keep tappable controls and text clear of the safe area on every edge. Backgrounds may extend. Never assume which side holds the system rail.
- A form factor gets one layout primitive and a per-screen table of what sits in each pane.
- Preserve scroll position, selection, form input and active work across a resize or a fold.

## Posture matrix

| Posture | What the app sees | Layout | Check |
|---|---|---|---|
| Closed (cover screen) | portrait, compact width, an empty side column of system controls with a side tab bar | one column | secondary content runs under the empty column, sheets start below it |
| Open, flat | landscape, regular width, wider than tall, a fold strip down the middle | two panes | the primary content keeps one size from flat to folded |
| Half open, book | book-like split at the fold | two panes, content clear of the fold | nothing sits under the hinge |
| Half open, tabletop | split above and below the fold | content clear of the fold | nothing sits under the hinge, controls stay reachable |
| Open, portrait | inner panel rotated to portrait | one or two panes by width | rotation keeps state |

Read sizes from the simulator at run time. Screenshot pixel sizes for store slots (cover 1398 by 2034 and inner 2853 by 2007 pixels, as seen in one project) belong to the screenshot spec in `thulolab-ship`; they are not layout points, so never lay out to them.

Also run: an ordinary iPhone, the lowest supported iOS, both Split View positions, keyboard up, the largest Dynamic Type size. Duo screenshots are required from April 2027 for apps built with the iOS 27.1 SDK or later, and an iOS 27.0 SDK archive keeps the narrow restricted layout on newer systems. Check both claims at https://developer.apple.com/iphone-duo/prepare/ before relying on them.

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
        GeometryReader { proxy in
            if proxy.size.width > proxy.size.height {
                HStack(spacing: 0) {
                    primary.frame(width: proxy.size.width / 2)
                    secondary.frame(width: proxy.size.width / 2)
                }
            } else {
                VStack(spacing: 0) {
                    primary
                    secondary
                }
            }
        }
    }
}
```

This sample type-checks against the iOS 27.2 SDK in Swift 6 mode. Verify every signature in the installed SDK before shipping, and keep the fallback working.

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
- Drive folds with the argent CLI: `argent run fold --udid <UDID> --posture open` and `--posture closed`, `argent run rotate --udid <UDID> --orientation Portrait`. A fold between postures can keep the old panel, so close by way of open and repeat each fold once. Pass the UDID every time.
- The inner panel is physically landscape, so rotate its screenshots with `sips -r 90`.
- Seed launch arguments make captures reproducible: reset state, fixed date, seeded route, hidden nags.

Call the Skill tool with `thulolab-verify` for the full proof flow.

## UIKit and project prerequisites

For UIKit surfaces, call the Skill tool with `app-resizability`. Report, never edit automatically:

- A launch screen key is required, or an iOS 27 upload fails with ITMS-90870 (Apple TN3208).
- iPad lists all four orientations.
- `UIRequiresFullScreen` is ignored on iOS 27 (TN3192). Do not delete it and do not add `UIRequiresFullScreenIgnoredStartingWithVersion` on your own.
