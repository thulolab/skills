# Liquid Glass

Facts from Apple's Human Interface Guidelines on materials, plus house rules from shipping apps. Read after [SKILL.md](SKILL.md).

## Layers

- Glass is the functional layer for controls and navigation: tab bars, sidebars, toolbars, floating buttons. It floats above the content layer.
- The content layer never uses Liquid Glass. Backgrounds and text-heavy surfaces use standard materials, chosen by meaning and not by apparent color.
- Transient interactive elements such as sliders and toggles may use glass.
- Use custom glass sparingly. If the system already draws glass for a component, do not add a second layer.

## Edges and nesting

- Glass draws its own edge, so add no stroke. The one observed exception is a Live Activity button, where the system gives no glass: a flat fill with a 1 pt border at about 18 percent white.
- A shape inside a rounded container uses `ConcentricRectangle`, so the corners share a centre.
- One surface per group: a card inside a card becomes one card with spacing.
- Refraction comes from the real glass material. Painted colour fringes read as fake.
- Try the system toolbar item, segmented control, toggle and navigation push before a custom one.

## Variants

- Regular blurs and adjusts luminosity. Use it for text-heavy parts: alerts, sidebars, popovers.
- Clear is for visually rich backgrounds such as photos and video. When the media behind it is bright, add a dark dimming layer of 35 percent opacity.
- Glass looks different under Reduce Transparency and Increase Contrast. Legibility must never depend on the blur.

## One file, one fallback

Keep every glass modifier in a single design system file. Features call a named modifier and never call `glassEffect` themselves. The floor is `iosFloor` in `.thulolab/config.json`. A floor of iOS 27 needs no `#available` gate. A repo whose floor is lower gates with `#available(iOS 26, *)` and falls back to an opaque theme surface that looks acceptable alone. Never raise the deployment target for one API.

```swift
struct FloatingControlSurface: ViewModifier {
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    func body(content: Content) -> some View {
        content
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .background(.background.opacity(reduceTransparency ? 1 : 0), in: Capsule())
            .glassEffect(reduceTransparency ? .identity : .regular.interactive(), in: Capsule())
    }
}
```

Group adjacent glass so the pieces blend and share one sampling region.

```swift
struct ControlRow: View {
    var body: some View {
        GlassEffectContainer(spacing: 12) {
            HStack(spacing: 12) {
                Button("Hint", systemImage: "lightbulb") {}
                Button("Undo", systemImage: "arrow.uturn.backward") {}
            }
            .buttonStyle(.glass)
        }
    }
}
```

Both samples type-check against the iOS 27.2 SDK in Swift 6 mode.

## Tint over art

Glass over a painting or map takes a tint such as `.tint(.black.opacity(0.25))` on its circles and capsules. Text over a tinted wash needs a paper-colored wash underneath for contrast. Measure it: a wash that reads as one surface keeps the bar and the body within 5 levels out of 255.

## Sheets

- A sheet gets a real navigation title and a Done button.
- A sheet over a map or photo stays glass. A sheet over a puzzle or form is tinted.
- A tinted sheet reads as one surface when the bar's own glass is hidden and the wash runs under it: `toolbarBackgroundVisibility(.hidden, for: .navigationBar)` and `scrollEdgeEffectHidden(true, for: .top)` with the wash ignoring the safe area. Set `presentationBackground` to the theme surface.
- A fully transparent settings sheet fails the contrast check. Always look for contrast. Never trade glass for flat color to fix a contrast bug; adjust the tint.

## Tabs

- Build tabs with the `Tab` initializer. Pick `tabBarMinimizeBehavior` per screen: `.onScrollDown` for reading and feeds.
- A detached action tab (for example "Back to your stop") takes a `TabRole`. The role differs by release: `.search` was the detached role on iOS 26, and `.prominent` is the one on iOS 27, where `.search` sits inline with the other tabs. Check the role against the SDK in use.
- `sharedBackgroundVisibility(.hidden)` removes the shared glass behind one toolbar or tab item.
- Press feedback on system controls is free on iOS 26 and later. Custom buttons need their own press state of about 100 ms.

## Edge effects

`scrollEdgeEffectStyle` and `scrollEdgeEffectHidden` control the blur under bars. Hide the top effect where a tinted sheet must read as one surface and the side effect where a side bar already supplies the edge.

## Checks

- Reduce Transparency on: every glass control has an opaque surface.
- Increase Contrast on: text over glass passes the app's contrast floor.
- No glass in the content layer.
- Glass modifiers appear only in the design system file.
- Subtitles and secondary text pass the contrast floor in the dark theme too.
- No stroke on glass, and nested corners are concentric.
